package customer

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

// List handles GET /api/customer/orders — the authenticated customer's own
// order history, including any orders placed as a guest under the same
// email before they signed up.
func (h *OrdersHandler) List(w http.ResponseWriter, r *http.Request) {
	page, _ := strconv.Atoi(r.URL.Query().Get("page"))
	limit, _ := strconv.Atoi(r.URL.Query().Get("limit"))

	result, err := h.orders.ListForCustomer(middleware.GetCustomerID(r.Context()), page, limit)
	if err != nil {
		utils.WriteError(w, http.StatusInternalServerError, "failed to load orders")
		return
	}
	utils.WriteJSON(w, http.StatusOK, dto.FromOrderList(result))
}

// Get handles GET /api/customer/orders/{orderNumber}. Scoped to the
// authenticated customer — another customer's order number returns a
// plain 404, never a 403, so an order number can't be used to confirm
// whose account it belongs to.
func (h *OrdersHandler) Get(w http.ResponseWriter, r *http.Request) {
	orderNumber := chi.URLParam(r, "orderNumber")
	customerID := middleware.GetCustomerID(r.Context())

	order, err := h.orders.GetByOrderNumberForCustomer(orderNumber, customerID)
	if err != nil {
		utils.WriteError(w, http.StatusNotFound, "order not found")
		return
	}

	history, err := h.orders.GetStatusHistory(order.ID)
	if err != nil {
		utils.WriteError(w, http.StatusInternalServerError, "failed to load order history")
		return
	}

	utils.WriteJSON(w, http.StatusOK, map[string]any{
		"order":   dto.FromOrder(*order),
		"history": dto.FromOrderStatusHistories(history),
	})
}
