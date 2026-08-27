package admin

import (
	"net/http"
	"strconv"

	"github.com/daisonth/aclsons-go/internal/handlers/api/dto"
	"github.com/daisonth/aclsons-go/internal/middleware"
	"github.com/daisonth/aclsons-go/internal/services"
	"github.com/daisonth/aclsons-go/internal/utils"
	"github.com/go-chi/chi/v5"
)

type OrdersHandler struct {
	orders *services.OrderService
}

func NewOrdersHandler(orders *services.OrderService) *OrdersHandler {
	return &OrdersHandler{orders: orders}
}

// List handles GET /api/admin/orders — status, page.
func (h *OrdersHandler) List(w http.ResponseWriter, r *http.Request) {
	page, _ := strconv.Atoi(r.URL.Query().Get("page"))
	if page < 1 {
		page = 1
	}
	limit, _ := strconv.Atoi(r.URL.Query().Get("limit"))
	status := r.URL.Query().Get("status")

	result, err := h.orders.List(services.OrderListParams{
		Page:   page,
		Limit:  limit, // OrderService.List clamps invalid/zero values to a default of 20, max 100
		Status: status,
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

	if err := h.orders.UpdateStatus(id, req.Status, actorID, req.Notes); err != nil {
		utils.WriteError(w, http.StatusBadRequest, err.Error())
		return
	}

	order, _ := h.orders.GetByID(id)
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

	if err := h.orders.UpdateAdminNotes(id, req.Notes, actorID); err != nil {
		utils.WriteError(w, http.StatusInternalServerError, "failed to update notes")
		return
	}

	order, _ := h.orders.GetByID(id)
	utils.WriteJSON(w, http.StatusOK, dto.FromOrder(*order))
}

// Delete handles DELETE /api/admin/orders/{id} — soft delete (active=0).
func (h *OrdersHandler) Delete(w http.ResponseWriter, r *http.Request) {
	id, _ := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	actorID := middleware.GetUserID(r.Context())

	if err := h.orders.SoftDelete(id, actorID); err != nil {
		utils.WriteError(w, http.StatusInternalServerError, "failed to delete order")
		return
	}
	utils.WriteJSON(w, http.StatusOK, map[string]bool{"success": true})
}
