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
}

func NewUsersHandler(auth *services.AuthService, email *services.EmailService, audit *services.AuditService) *UsersHandler {
	return &UsersHandler{auth: auth, email: email, audit: audit}
}

// userLabel is the audit-log entity label — there's no name-edit feature
// today, but the email is the account's true immutable identifier, so it's
// included to keep history entries unambiguous.
func userLabel(u models.AdminUser) string {
	return fmt.Sprintf("%s (%s)", u.Name, u.Email)
}

// List handles GET /api/admin/users. Super admin only.
func (h *UsersHandler) List(w http.ResponseWriter, r *http.Request) {
	users, err := h.auth.ListUsers()
	if err != nil {
		utils.WriteError(w, http.StatusInternalServerError, "failed to load users")
		return
	}
	utils.WriteJSON(w, http.StatusOK, dto.FromAdminUserSummaries(users))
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

	utils.WriteJSON(w, http.StatusCreated, dto.FromAdminUserSummary(*user))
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
	utils.WriteJSON(w, http.StatusOK, dto.FromAdminUserSummary(*user))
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
	utils.WriteJSON(w, http.StatusOK, dto.FromAdminUserSummary(*user))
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
	utils.WriteJSON(w, http.StatusOK, dto.FromAdminUserSummary(*user))
}
