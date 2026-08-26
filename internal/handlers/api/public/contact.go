package public

import (
	"net/http"
	"strings"

	"github.com/daisonth/aclsons-go/internal/services"
	"github.com/daisonth/aclsons-go/internal/utils"
)

type ContactHandler struct {
	contact       *services.ContactService
	notifications *services.NotificationService
}

func NewContactHandler(contact *services.ContactService, notifications *services.NotificationService) *ContactHandler {
	return &ContactHandler{contact: contact, notifications: notifications}
}

type contactRequest struct {
	Name    string `json:"name"`
	Email   string `json:"email"`
	Phone   string `json:"phone"`
	Message string `json:"message"`
}

// Submit handles POST /api/contact.
func (h *ContactHandler) Submit(w http.ResponseWriter, r *http.Request) {
	var req contactRequest
	if err := utils.DecodeJSON(r.Body, &req); err != nil {
		utils.WriteError(w, http.StatusBadRequest, "invalid request body")
		return
	}

	req.Name = strings.TrimSpace(req.Name)
	req.Message = strings.TrimSpace(req.Message)
	if req.Name == "" || req.Message == "" {
		utils.WriteError(w, http.StatusBadRequest, "name and message are required")
		return
	}

	if _, err := h.contact.Create(services.CreateContactInput{
		Name:    req.Name,
		Email:   req.Email,
		Phone:   req.Phone,
		Message: req.Message,
	}); err != nil {
		utils.WriteError(w, http.StatusInternalServerError, "failed to submit. please try again")
		return
	}

	if h.notifications != nil {
		h.notifications.NotifyContactForm(req.Name, req.Email, req.Message)
	}

	utils.WriteJSON(w, http.StatusCreated, map[string]bool{"success": true})
}
