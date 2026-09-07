package admin

import (
	"fmt"
	"log"
	"net/http"
	"strconv"
	"strings"

	"github.com/daisonth/aclsons-go/internal/handlers/api/dto"
	"github.com/daisonth/aclsons-go/internal/middleware"
	"github.com/daisonth/aclsons-go/internal/models"
	"github.com/daisonth/aclsons-go/internal/services"
	"github.com/daisonth/aclsons-go/internal/utils"
	"github.com/go-chi/chi/v5"
)

type UsersHandler struct {
	auth  *services.AuthService
	email *services.EmailService
	audit *services.AuditService
	perms *services.PermissionService
	notif *services.AdminNotificationService
}

func NewUsersHandler(auth *services.AuthService, email *services.EmailService, audit *services.AuditService,
	perms *services.PermissionService, notif *services.AdminNotificationService) *UsersHandler {
	return &UsersHandler{auth: auth, email: email, audit: audit, perms: perms, notif: notif}
}

// userLabel is the audit-log entity label — there's no name-edit feature
// today, but the email is the account's true immutable identifier, so it's
// included to keep history entries unambiguous.
func userLabel(u models.AdminUser) string {
	return fmt.Sprintf("%s (%s)", u.Name, u.Email)
}

// toSummary loads a user's effective permissions and notification prefs and
// builds the AdminUserSummary response shape — every handler in this file
// returns the same shape, so the Users list always reflects whatever was
// last set from the detail page, per-row, with no separate fetch needed.
func (h *UsersHandler) toSummary(user *models.AdminUser) dto.AdminUserSummary {
	perms, _ := h.perms.GetEffective(user.ID, user.Role)
	notifPrefs, _ := h.notif.Get(user.ID)
	return dto.FromAdminUserSummary(*user, perms, notifPrefs)
}

// List handles GET /api/admin/users. Super admin only.
func (h *UsersHandler) List(w http.ResponseWriter, r *http.Request) {
	users, err := h.auth.ListUsers()
	if err != nil {
		utils.WriteError(w, http.StatusInternalServerError, "failed to load users")
		return
	}
	summaries := make([]dto.AdminUserSummary, 0, len(users))
	for _, u := range users {
		summaries = append(summaries, h.toSummary(&u))
	}
	utils.WriteJSON(w, http.StatusOK, summaries)
}

// Get handles GET /api/admin/users/{id} — the detail page this user's
// permissions and notification prefs are edited from. Super admin only.
func (h *UsersHandler) Get(w http.ResponseWriter, r *http.Request) {
	id, _ := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	user, err := h.auth.GetUserByID(id)
	if err != nil {
		utils.WriteError(w, http.StatusNotFound, "user not found")
		return
	}
	utils.WriteJSON(w, http.StatusOK, h.toSummary(user))
}

type inviteRequest struct {
	Email string `json:"email"`
	Name  string `json:"name"`
	Role  string `json:"role"`
}

// Invite handles POST /api/admin/users/invite — creates the user with a
// random temp password and emails it to them. Super admin only.
func (h *UsersHandler) Invite(w http.ResponseWriter, r *http.Request) {
	var req inviteRequest
	if err := utils.DecodeJSON(r.Body, &req); err != nil {
		utils.WriteError(w, http.StatusBadRequest, "invalid request body")
		return
	}

	req.Email = strings.TrimSpace(strings.ToLower(req.Email))
	req.Name = strings.TrimSpace(req.Name)
	if req.Email == "" || req.Name == "" {
		utils.WriteError(w, http.StatusBadRequest, "email and name are required")
		return
	}

	actorID := middleware.GetUserID(r.Context())
	user, tempPassword, err := h.auth.InviteUser(services.InviteUserInput{
		Email: req.Email,
		Name:  req.Name,
		Role:  req.Role,
	}, actorID)
	if err != nil {
		utils.WriteError(w, http.StatusBadRequest, err.Error())
		return
	}

	inviterName := middleware.GetUserName(r.Context())
	h.audit.Log("admin_user", user.ID, userLabel(*user), "create", actorID, inviterName, nil)

	if h.email != nil {
		go func() {
			if err := h.email.SendAdminInvite(user.Email, user.Name, tempPassword, inviterName, user.Role); err != nil {
				log.Printf("admin invite email failed for %s: %v", user.Email, err)
			}
		}()
	}

	utils.WriteJSON(w, http.StatusCreated, h.toSummary(user))
}

type updateRoleRequest struct {
	Role string `json:"role"`
}

// UpdateRole handles PUT /api/admin/users/{id}/role. Super admin only.
func (h *UsersHandler) UpdateRole(w http.ResponseWriter, r *http.Request) {
	id, _ := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	var req updateRoleRequest
	if err := utils.DecodeJSON(r.Body, &req); err != nil {
		utils.WriteError(w, http.StatusBadRequest, "invalid request body")
		return
	}

	before, _ := h.auth.GetUserByID(id)

	if err := h.auth.UpdateUserRole(id, req.Role); err != nil {
		utils.WriteError(w, http.StatusBadRequest, err.Error())
		return
	}

	user, err := h.auth.GetUserByID(id)
	if err != nil {
		utils.WriteError(w, http.StatusNotFound, "user not found")
		return
	}
	if before != nil && before.Role != user.Role {
		actorID := middleware.GetUserID(r.Context())
		h.audit.Log("admin_user", id, userLabel(*user), "update", actorID, middleware.GetUserName(r.Context()),
			map[string]services.FieldChange{"Role": {From: before.Role, To: user.Role}})
	}
	utils.WriteJSON(w, http.StatusOK, h.toSummary(user))
}

// Deactivate handles POST /api/admin/users/{id}/deactivate. Super admin only.
func (h *UsersHandler) Deactivate(w http.ResponseWriter, r *http.Request) {
	id, _ := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)

	if id == middleware.GetUserID(r.Context()) {
		utils.WriteError(w, http.StatusBadRequest, "you cannot deactivate your own account")
		return
	}

	if err := h.auth.SetActive(id, false); err != nil {
		utils.WriteError(w, http.StatusBadRequest, err.Error())
		return
	}

	user, err := h.auth.GetUserByID(id)
	if err != nil {
		utils.WriteError(w, http.StatusNotFound, "user not found")
		return
	}
	actorID := middleware.GetUserID(r.Context())
	h.audit.Log("admin_user", id, userLabel(*user), "update", actorID, middleware.GetUserName(r.Context()),
		map[string]services.FieldChange{"Status": {From: "Active", To: "Inactive"}})
	utils.WriteJSON(w, http.StatusOK, h.toSummary(user))
}

// Reactivate handles POST /api/admin/users/{id}/reactivate. Super admin only.
func (h *UsersHandler) Reactivate(w http.ResponseWriter, r *http.Request) {
	id, _ := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)

	if err := h.auth.SetActive(id, true); err != nil {
		utils.WriteError(w, http.StatusBadRequest, err.Error())
		return
	}

	user, err := h.auth.GetUserByID(id)
	if err != nil {
		utils.WriteError(w, http.StatusNotFound, "user not found")
		return
	}
	actorID := middleware.GetUserID(r.Context())
	h.audit.Log("admin_user", id, userLabel(*user), "update", actorID, middleware.GetUserName(r.Context()),
		map[string]services.FieldChange{"Status": {From: "Inactive", To: "Active"}})
	utils.WriteJSON(w, http.StatusOK, h.toSummary(user))
}

type permissionsRequest struct {
	Dashboard  bool `json:"dashboard"`
	Products   bool `json:"products"`
	Categories bool `json:"categories"`
	Orders     bool `json:"orders"`
	Customers  bool `json:"customers"`
	Contact    bool `json:"contact"`
	CMS        bool `json:"cms"`
}

// UpdatePermissions handles PUT /api/admin/users/{id}/permissions. Super
// admin only. A super admin's own effective access is never actually
// restricted by this (see PermissionService.GetEffective) — the write still
// succeeds so the toggle state round-trips consistently, it just has no effect.
func (h *UsersHandler) UpdatePermissions(w http.ResponseWriter, r *http.Request) {
	id, _ := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	var req permissionsRequest
	if err := utils.DecodeJSON(r.Body, &req); err != nil {
		utils.WriteError(w, http.StatusBadRequest, "invalid request body")
		return
	}

	user, err := h.auth.GetUserByID(id)
	if err != nil {
		utils.WriteError(w, http.StatusNotFound, "user not found")
		return
	}

	before, _ := h.perms.GetEffective(id, user.Role)
	perms := services.UserPermissions{
		services.FeatureDashboard: req.Dashboard, services.FeatureProducts: req.Products,
		services.FeatureCategories: req.Categories, services.FeatureOrders: req.Orders,
		services.FeatureCustomers: req.Customers, services.FeatureContact: req.Contact, services.FeatureCMS: req.CMS,
	}
	actorID := middleware.GetUserID(r.Context())
	if err := h.perms.Set(id, perms, actorID); err != nil {
		utils.WriteError(w, http.StatusInternalServerError, "failed to update permissions")
		return
	}

	after, _ := h.perms.GetEffective(id, user.Role)
	changes := map[string]services.FieldChange{}
	for _, f := range services.AllFeatures {
		if before[f] != after[f] {
			changes[f] = services.FieldChange{From: before[f], To: after[f]}
		}
	}
	if len(changes) > 0 {
		h.audit.Log("admin_user", id, userLabel(*user), "update", actorID, middleware.GetUserName(r.Context()), changes)
	}
	utils.WriteJSON(w, http.StatusOK, h.toSummary(user))
}

type notificationsRequest struct {
	NotifyNewOrder          bool `json:"notifyNewOrder"`
	NotifyContactSubmission bool `json:"notifyContactSubmission"`
	ChannelEmail            bool `json:"channelEmail"`
	ChannelPhone            bool `json:"channelPhone"`
	ChannelWhatsApp         bool `json:"channelWhatsapp"`
	ChannelTelegram         bool `json:"channelTelegram"`
}

// UpdateNotifications handles PUT /api/admin/users/{id}/notifications. Super
// admin only. Phone/WhatsApp/Telegram are accepted and stored even though
// the admin UI currently keeps those toggles disabled — see AdminNotificationService.
func (h *UsersHandler) UpdateNotifications(w http.ResponseWriter, r *http.Request) {
	id, _ := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	var req notificationsRequest
	if err := utils.DecodeJSON(r.Body, &req); err != nil {
		utils.WriteError(w, http.StatusBadRequest, "invalid request body")
		return
	}

	user, err := h.auth.GetUserByID(id)
	if err != nil {
		utils.WriteError(w, http.StatusNotFound, "user not found")
		return
	}

	actorID := middleware.GetUserID(r.Context())
	prefs := services.NotificationPrefs{
		NotifyNewOrder: req.NotifyNewOrder, NotifyContactSubmission: req.NotifyContactSubmission,
		ChannelEmail: req.ChannelEmail, ChannelPhone: req.ChannelPhone, ChannelWhatsApp: req.ChannelWhatsApp,
		ChannelTelegram: req.ChannelTelegram,
	}
	if err := h.notif.Set(id, prefs, actorID); err != nil {
		utils.WriteError(w, http.StatusInternalServerError, "failed to update notification settings")
		return
	}
	utils.WriteJSON(w, http.StatusOK, h.toSummary(user))
}
