package admin

import (
	"net/http"
	"strconv"

	"github.com/daisonth/aclsons-go/internal/handlers/api/dto"
	"github.com/daisonth/aclsons-go/internal/services"
	"github.com/daisonth/aclsons-go/internal/utils"
	"github.com/go-chi/chi/v5"
)

type ContactHandler struct {
	contact *services.ContactService
}

func NewContactHandler(contact *services.ContactService) *ContactHandler {
	return &ContactHandler{contact: contact}
}

// List handles GET /api/admin/contact-submissions.
func (h *ContactHandler) List(w http.ResponseWriter, r *http.Request) {
	submissions, err := h.contact.List()
	if err != nil {
		utils.WriteError(w, http.StatusInternalServerError, "failed to load contact submissions")
		return
	}
	utils.WriteJSON(w, http.StatusOK, dto.FromContactSubmissions(submissions))
}

// MarkRead handles PUT /api/admin/contact-submissions/{id}/read.
func (h *ContactHandler) MarkRead(w http.ResponseWriter, r *http.Request) {
	id, _ := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	if err := h.contact.MarkRead(id); err != nil {
		utils.WriteError(w, http.StatusInternalServerError, "failed to mark as read")
		return
	}
	utils.WriteJSON(w, http.StatusOK, map[string]bool{"success": true})
}
