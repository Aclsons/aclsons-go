package admin

import (
	"fmt"
	"net/http"
	"strconv"
	"time"

	"github.com/daisonth/aclsons-go/internal/handlers/api/dto"
	"github.com/daisonth/aclsons-go/internal/middleware"
	"github.com/daisonth/aclsons-go/internal/services"
	"github.com/daisonth/aclsons-go/internal/utils"
	"github.com/go-chi/chi/v5"
)

// Items is a joined field, not a real orders column — excluded from diffs.
var orderDiffIgnore = []string{"Items"}

type OrdersHandler struct {
	orders *services.OrderService
	audit  *services.AuditService
}

func NewOrdersHandler(orders *services.OrderService, audit *services.AuditService) *OrdersHandler {
	return &OrdersHandler{orders: orders, audit: audit}
}

// List handles GET /api/admin/orders — status, search, page.
func (h *OrdersHandler) List(w http.ResponseWriter, r *http.Request) {
	page, _ := strconv.Atoi(r.URL.Query().Get("page"))
	if page < 1 {
		page = 1
	}
	limit, _ := strconv.Atoi(r.URL.Query().Get("limit"))
	status := r.URL.Query().Get("status")
	search := r.URL.Query().Get("search")

	result, err := h.orders.List(services.OrderListParams{
		Page:   page,
		Limit:  limit, // OrderService.List clamps invalid/zero values to a default of 20, max 100
		Status: status,
		Search: search,
	})
	if err != nil {
		utils.WriteError(w, http.StatusInternalServerError, "failed to load orders")
		return
	}

	utils.WriteJSON(w, http.StatusOK, dto.FromOrderList(result))
}

// Get handles GET /api/admin/orders/{id} — includes status history.
func (h *OrdersHandler) Get(w http.ResponseWriter, r *http.Request) {
	id, _ := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	order, err := h.orders.GetByID(id)
	if err != nil {
		utils.WriteError(w, http.StatusNotFound, "order not found")
		return
	}
	history, _ := h.orders.GetStatusHistory(id)

	utils.WriteJSON(w, http.StatusOK, map[string]any{
		"order":   dto.FromOrder(*order),
		"history": dto.FromOrderStatusHistories(history),
	})
}

type updateStatusRequest struct {
	Status string `json:"status"`
	Notes  string `json:"notes"`
}

// UpdateStatus handles POST /api/admin/orders/{id}/status.
func (h *OrdersHandler) UpdateStatus(w http.ResponseWriter, r *http.Request) {
	id, _ := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	var req updateStatusRequest
	if err := utils.DecodeJSON(r.Body, &req); err != nil {
		utils.WriteError(w, http.StatusBadRequest, "invalid request body")
		return
	}
	actorID := middleware.GetUserID(r.Context())
	before, _ := h.orders.GetByID(id)

	if err := h.orders.UpdateStatus(id, req.Status, actorID, req.Notes); err != nil {
		utils.WriteError(w, http.StatusBadRequest, err.Error())
		return
	}

	order, _ := h.orders.GetByID(id)
	// order_status_history (see Get/GetStatusHistory) stays the source of
	// truth for the structured status-transition UI; this mirrors the same
	// change into the generic audit log so the order's History tab shows a
	// unified, actor-attributed timeline alongside note edits.
	if before != nil && order != nil {
		changes := h.audit.Diff(*before, *order, orderDiffIgnore...)
		h.audit.Log("order", id, order.OrderNumber, "update", actorID, middleware.GetUserName(r.Context()), changes)
	}
	utils.WriteJSON(w, http.StatusOK, dto.FromOrder(*order))
}

// UpdateNotes handles PUT /api/admin/orders/{id}/notes.
func (h *OrdersHandler) UpdateNotes(w http.ResponseWriter, r *http.Request) {
	id, _ := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	var req struct {
		Notes string `json:"notes"`
	}
	if err := utils.DecodeJSON(r.Body, &req); err != nil {
		utils.WriteError(w, http.StatusBadRequest, "invalid request body")
		return
	}
	actorID := middleware.GetUserID(r.Context())
	before, _ := h.orders.GetByID(id)

	if err := h.orders.UpdateAdminNotes(id, req.Notes, actorID); err != nil {
		utils.WriteError(w, http.StatusInternalServerError, "failed to update notes")
		return
	}

	order, _ := h.orders.GetByID(id)
	if before != nil && order != nil {
		changes := h.audit.Diff(*before, *order, orderDiffIgnore...)
		h.audit.Log("order", id, order.OrderNumber, "update", actorID, middleware.GetUserName(r.Context()), changes)
	}
	utils.WriteJSON(w, http.StatusOK, dto.FromOrder(*order))
}

// Delete handles DELETE /api/admin/orders/{id} — soft delete (active=0).
func (h *OrdersHandler) Delete(w http.ResponseWriter, r *http.Request) {
	id, _ := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	actorID := middleware.GetUserID(r.Context())
	before, _ := h.orders.GetByID(id)

	if err := h.orders.SoftDelete(id, actorID); err != nil {
		utils.WriteError(w, http.StatusInternalServerError, "failed to delete order")
		return
	}
	if before != nil {
		h.audit.Log("order", id, before.OrderNumber, "delete", actorID, middleware.GetUserName(r.Context()), nil)
	}
	utils.WriteJSON(w, http.StatusOK, map[string]bool{"success": true})
}

// Export handles GET /api/admin/orders/export?days=N — every non-deleted
// order placed in the last N days (default 30 if missing/invalid), as an
// .xlsx file. The admin SPA only offers 10/30/90/custom, but this accepts
// any positive day count.
func (h *OrdersHandler) Export(w http.ResponseWriter, r *http.Request) {
	days, err := strconv.Atoi(r.URL.Query().Get("days"))
	if err != nil || days < 1 {
		days = 30
	}
	since := time.Now().AddDate(0, 0, -days)

	orders, err := h.orders.ListForExport(since)
	if err != nil {
		utils.WriteError(w, http.StatusInternalServerError, "failed to load orders")
		return
	}

	file, err := services.BuildOrdersExcel(orders)
	if err != nil {
		utils.WriteError(w, http.StatusInternalServerError, "failed to build export")
		return
	}

	w.Header().Set("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")
	w.Header().Set("Content-Disposition", fmt.Sprintf(`attachment; filename="orders-last-%d-days-%s.xlsx"`, days, time.Now().Format("2006-01-02")))
	if err := file.Write(w); err != nil {
		utils.WriteError(w, http.StatusInternalServerError, "failed to write export")
		return
	}
}
