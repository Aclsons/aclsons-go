package services

import "database/sql"

// Feature keys — one per toggleable admin-panel module. These match the
// resource groups main.go actually wraps in RequirePermission; there's no
// finer backend granularity than this (e.g. hero/faq/testimonials share one
// "cms" feature because they already share one route group and role check).
const (
	FeatureDashboard  = "dashboard"
	FeatureProducts   = "products"
	FeatureCategories = "categories"
	FeatureOrders     = "orders"
	FeatureCustomers  = "customers"
	FeatureContact    = "contact"
	FeatureCMS        = "cms"
)

// AllFeatures is the fixed, ordered feature list — used to build a default
// UserPermissions and to render a stable toggle order in the admin UI.
var AllFeatures = []string{
	FeatureDashboard, FeatureProducts, FeatureCategories, FeatureOrders,
	FeatureCustomers, FeatureContact, FeatureCMS,
}

// UserPermissions is a feature -> allowed map. Always dense (every key in
// AllFeatures present) so callers never need a fallback lookup.
type UserPermissions map[string]bool

// roleCeiling is the maximum feature set a role can ever have — a per-user
// permission row can narrow within this set but never widen past it, so an
// editor can't be permissioned into Orders no matter what's stored.
var roleCeiling = map[string]map[string]bool{
	RoleSuperAdmin: {
		FeatureDashboard: true, FeatureProducts: true, FeatureCategories: true,
		FeatureOrders: true, FeatureCustomers: true, FeatureContact: true, FeatureCMS: true,
	},
	RoleAdmin: {
		FeatureDashboard: true, FeatureProducts: true, FeatureCategories: true,
		FeatureOrders: true, FeatureCustomers: true, FeatureContact: true, FeatureCMS: true,
	},
	RoleEditor: {
		FeatureCMS: true,
	},
}

func ceilingFor(role string) UserPermissions {
	perms := make(UserPermissions, len(AllFeatures))
	ceiling := roleCeiling[role]
	for _, f := range AllFeatures {
		perms[f] = ceiling[f]
	}
	return perms
}

type PermissionService struct {
	db *sql.DB
}

func NewPermissionService(db *sql.DB) *PermissionService {
	return &PermissionService{db: db}
}

// GetRaw returns the stored per-user overrides, or nil if the user has never
// been customized (meaning "use the role's full default set"). Used by the
// admin UI to distinguish "still on role defaults" from "explicitly narrowed".
func (s *PermissionService) GetRaw(userID int64) (UserPermissions, error) {
	var canDashboard, canProducts, canCategories, canOrders, canCustomers, canContact, canCMS bool
	err := s.db.QueryRow(`
		SELECT can_dashboard, can_products, can_categories, can_orders, can_customers, can_contact, can_cms
		FROM admin_user_permissions WHERE admin_user_id = ?
	`, userID).Scan(&canDashboard, &canProducts, &canCategories, &canOrders, &canCustomers, &canContact, &canCMS)
	if err == sql.ErrNoRows {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	return UserPermissions{
		FeatureDashboard: canDashboard, FeatureProducts: canProducts, FeatureCategories: canCategories,
		FeatureOrders: canOrders, FeatureCustomers: canCustomers, FeatureContact: canContact, FeatureCMS: canCMS,
	}, nil
}

// GetEffective returns what the user can actually do right now: their raw
// overrides (or the role's full default set, if never customized)
// intersected with the role's ceiling — defense in depth so a stale or
// hand-edited row can never grant more than the current role allows.
func (s *PermissionService) GetEffective(userID int64, role string) (UserPermissions, error) {
	ceiling := ceilingFor(role)
	if role == RoleSuperAdmin {
		return ceiling, nil // super admins always have full access, never restrictable
	}

	raw, err := s.GetRaw(userID)
	if err != nil {
		return nil, err
	}
	if raw == nil {
		return ceiling, nil
	}

	effective := make(UserPermissions, len(AllFeatures))
	for _, f := range AllFeatures {
		effective[f] = ceiling[f] && raw[f]
	}
	return effective, nil
}

// IsAllowed is the single check RequirePermission needs.
func (s *PermissionService) IsAllowed(userID int64, role, feature string) (bool, error) {
	effective, err := s.GetEffective(userID, role)
	if err != nil {
		return false, err
	}
	return effective[feature], nil
}

// Set upserts a user's permission overrides. Super admins can't be
// restricted (GetEffective always returns full access for them regardless),
// so this is a no-op write for that role — callers don't need to special-case it.
func (s *PermissionService) Set(userID int64, perms UserPermissions, actorID int64) error {
	_, err := s.db.Exec(`
		INSERT INTO admin_user_permissions
			(admin_user_id, can_dashboard, can_products, can_categories, can_orders, can_customers, can_contact, can_cms, updated_by)
		VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
		ON CONFLICT(admin_user_id) DO UPDATE SET
			can_dashboard = excluded.can_dashboard,
			can_products = excluded.can_products,
			can_categories = excluded.can_categories,
			can_orders = excluded.can_orders,
			can_customers = excluded.can_customers,
			can_contact = excluded.can_contact,
			can_cms = excluded.can_cms,
			updated_at = datetime('now'),
			updated_by = excluded.updated_by
	`, userID, perms[FeatureDashboard], perms[FeatureProducts], perms[FeatureCategories],
		perms[FeatureOrders], perms[FeatureCustomers], perms[FeatureContact], perms[FeatureCMS], actorID)
	return err
}
