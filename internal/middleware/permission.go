package middleware

import (
	"net/http"

	"github.com/daisonth/aclsons-go/internal/services"
	"github.com/daisonth/aclsons-go/internal/utils"
)

// RequirePermission restricts a route to admin users whose per-user
// permission set (see services.PermissionService) includes the given
// feature. Mount after RequireAuth and RequireRole — RequireRole is still
// the primary tier check (an editor can never reach an Orders route no
// matter what's stored), this narrows further within that tier. Failures
// get the same 403 shape as RequireRole so the frontend can't tell them apart.
func RequirePermission(perms *services.PermissionService, feature string) func(http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			allowed, err := perms.IsAllowed(GetUserID(r.Context()), GetUserRole(r.Context()), feature)
			if err != nil || !allowed {
				utils.WriteError(w, http.StatusForbidden, "forbidden")
				return
			}
			next.ServeHTTP(w, r)
		})
	}
}
