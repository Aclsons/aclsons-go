package admin

import (
	"net/http"

	"github.com/daisonth/aclsons-go/internal/handlers/api/dto"
	"github.com/daisonth/aclsons-go/internal/middleware"
	"github.com/daisonth/aclsons-go/internal/models"
	"github.com/daisonth/aclsons-go/internal/services"
	"github.com/daisonth/aclsons-go/internal/utils"
)

type AuthHandler struct {
	auth  *services.AuthService
	perms *services.PermissionService
}

func NewAuthHandler(auth *services.AuthService, perms *services.PermissionService) *AuthHandler {
	return &AuthHandler{auth: auth, perms: perms}
}

// toDTO loads the user's effective permissions and builds the AdminUser
// response shape — every handler in this file returns the same shape.
func (h *AuthHandler) toDTO(user *models.AdminUser) dto.AdminUser {
	perms, _ := h.perms.GetEffective(user.ID, user.Role)
	return dto.FromAdminUser(*user, perms)
}

type loginRequest struct {
	Email    string `json:"email"`
	Password string `json:"password"`
}

// Login handles POST /api/admin/auth/login.
func (h *AuthHandler) Login(w http.ResponseWriter, r *http.Request) {
	var req loginRequest
	if err := utils.DecodeJSON(r.Body, &req); err != nil {
		utils.WriteError(w, http.StatusBadRequest, "invalid request body")
		return
	}

	user, token, err := h.auth.Login(req.Email, req.Password)
	if err != nil {
		utils.WriteError(w, http.StatusUnauthorized, "invalid email or password")
		return
	}

	http.SetCookie(w, &http.Cookie{
		Name:     "token",
		Value:    token,
		Path:     "/",
		MaxAge:   8 * 60 * 60, // 8 hours
		HttpOnly: true,
		SameSite: http.SameSiteLaxMode,
	})

	h.auth.CreateSession(user.ID, token, r.UserAgent(), r.RemoteAddr)

	utils.WriteJSON(w, http.StatusOK, map[string]any{"user": h.toDTO(user)})
}

// Logout handles POST /api/admin/auth/logout.
func (h *AuthHandler) Logout(w http.ResponseWriter, r *http.Request) {
	if cookie, err := r.Cookie("token"); err == nil {
		h.auth.DeleteSession(cookie.Value)
	}

	http.SetCookie(w, &http.Cookie{
		Name:     "token",
		Value:    "",
		Path:     "/",
		MaxAge:   -1,
		HttpOnly: true,
	})

	utils.WriteJSON(w, http.StatusOK, map[string]bool{"success": true})
}

// Me handles GET /api/admin/auth/me — used by the SPA to check session state on load.
func (h *AuthHandler) Me(w http.ResponseWriter, r *http.Request) {
	userID := middleware.GetUserID(r.Context())
	user, err := h.auth.GetUserByID(userID)
	if err != nil {
		utils.WriteError(w, http.StatusUnauthorized, "unauthorized")
		return
	}
	utils.WriteJSON(w, http.StatusOK, map[string]any{"user": h.toDTO(user)})
}

type setPasswordRequest struct {
	NewPassword string `json:"newPassword"`
}

// SetInitialPassword handles POST /api/admin/auth/set-initial-password —
// completes a forced first-login password reset (invited users, or anyone
// flagged for reset). Re-issues the session so must_reset_password no
// longer gates subsequent requests without a fresh login.
func (h *AuthHandler) SetInitialPassword(w http.ResponseWriter, r *http.Request) {
	var req setPasswordRequest
	if err := utils.DecodeJSON(r.Body, &req); err != nil {
		utils.WriteError(w, http.StatusBadRequest, "invalid request body")
		return
	}

	userID := middleware.GetUserID(r.Context())
	if err := h.auth.SetPassword(userID, req.NewPassword); err != nil {
		utils.WriteError(w, http.StatusBadRequest, err.Error())
		return
	}

	if oldCookie, err := r.Cookie("token"); err == nil {
		h.auth.DeleteSession(oldCookie.Value)
	}

	user, err := h.auth.GetUserByID(userID)
	if err != nil {
		utils.WriteError(w, http.StatusInternalServerError, "failed to load user")
		return
	}

	token, err := h.auth.GenerateJWT(user, false)
	if err != nil {
		utils.WriteError(w, http.StatusInternalServerError, "failed to issue session")
		return
	}
	http.SetCookie(w, &http.Cookie{
		Name:     "token",
		Value:    token,
		Path:     "/",
		MaxAge:   8 * 60 * 60,
		HttpOnly: true,
		SameSite: http.SameSiteLaxMode,
	})
	h.auth.CreateSession(user.ID, token, r.UserAgent(), r.RemoteAddr)

	utils.WriteJSON(w, http.StatusOK, map[string]any{"user": h.toDTO(user)})
}

type changePasswordRequest struct {
	CurrentPassword string `json:"currentPassword"`
	NewPassword     string `json:"newPassword"`
}

// ChangePassword handles POST /api/admin/auth/change-password — self-service
// password change, distinct from the forced first-login reset above.
func (h *AuthHandler) ChangePassword(w http.ResponseWriter, r *http.Request) {
	var req changePasswordRequest
	if err := utils.DecodeJSON(r.Body, &req); err != nil {
		utils.WriteError(w, http.StatusBadRequest, "invalid request body")
		return
	}

	userID := middleware.GetUserID(r.Context())
	if err := h.auth.ChangePassword(userID, req.CurrentPassword, req.NewPassword); err != nil {
		utils.WriteError(w, http.StatusBadRequest, err.Error())
		return
	}

	utils.WriteJSON(w, http.StatusOK, map[string]bool{"success": true})
}

type updateNameRequest struct {
	Name string `json:"name"`
}

// UpdateName handles PUT /api/admin/auth/update-name — self-service display
// name change (previously only settable by a super_admin at invite time).
func (h *AuthHandler) UpdateName(w http.ResponseWriter, r *http.Request) {
	var req updateNameRequest
	if err := utils.DecodeJSON(r.Body, &req); err != nil {
		utils.WriteError(w, http.StatusBadRequest, "invalid request body")
		return
	}

	userID := middleware.GetUserID(r.Context())
	if err := h.auth.UpdateName(userID, req.Name); err != nil {
		utils.WriteError(w, http.StatusBadRequest, err.Error())
		return
	}

	user, err := h.auth.GetUserByID(userID)
	if err != nil {
		utils.WriteError(w, http.StatusInternalServerError, "failed to load user")
		return
	}
	utils.WriteJSON(w, http.StatusOK, map[string]any{"user": h.toDTO(user)})
}
