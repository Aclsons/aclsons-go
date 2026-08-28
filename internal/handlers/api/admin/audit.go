package admin

import (
	"net/http"
	"strconv"

	"github.com/daisonth/aclsons-go/internal/handlers/api/dto"
	"github.com/daisonth/aclsons-go/internal/services"
	"github.com/daisonth/aclsons-go/internal/utils"
)

type AuditHandler struct {
	audit *services.AuditService
}

func NewAuditHandler(audit *services.AuditService) *AuditHandler {
	return &AuditHandler{audit: audit}
}

// List handles GET /api/admin/audit — entityType, entityId (optional), page.
// Omitting entityId returns every event for that entity type (the "per
// list" history view); passing it scopes to a single item.
func (h *AuditHandler) List(w http.ResponseWriter, r *http.Request) {
	entityType := r.URL.Query().Get("entityType")
	if entityType == "" {
		utils.WriteError(w, http.StatusBadRequest, "entityType is required")
		return
	}

	var entityID *int64
	if v := r.URL.Query().Get("entityId"); v != "" {
		id, err := strconv.ParseInt(v, 10, 64)
		if err != nil {
			utils.WriteError(w, http.StatusBadRequest, "invalid entityId")
			return
		}
		entityID = &id
	}

	page, _ := strconv.Atoi(r.URL.Query().Get("page"))
	limit, _ := strconv.Atoi(r.URL.Query().Get("limit"))

	result, err := h.audit.List(services.AuditLogListParams{
		EntityType: entityType,
		EntityID:   entityID,
		Page:       page,
		Limit:      limit, // AuditService.List clamps invalid/zero values to a default of 25, max 100
	})
	if err != nil {
		utils.WriteError(w, http.StatusInternalServerError, "failed to load audit log")
		return
	}

	utils.WriteJSON(w, http.StatusOK, dto.FromAuditLogList(result))
}
