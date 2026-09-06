package admin

import (
	"net/http"
	"strconv"

	"github.com/daisonth/aclsons-go/internal/handlers/api/dto"
	"github.com/daisonth/aclsons-go/internal/services"
	"github.com/daisonth/aclsons-go/internal/utils"
	"github.com/go-chi/chi/v5"
)

type CustomersHandler struct {
	customers *services.CustomerService
	orders    *services.OrderService
	carts     *services.CartService
	addresses *services.AddressService
}

func NewCustomersHandler(customers *services.CustomerService, orders *services.OrderService, carts *services.CartService, addresses *services.AddressService) *CustomersHandler {
	return &CustomersHandler{customers: customers, orders: orders, carts: carts, addresses: addresses}
}

// List handles GET /api/admin/customers — search, sort, page.
func (h *CustomersHandler) List(w http.ResponseWriter, r *http.Request) {
	page, _ := strconv.Atoi(r.URL.Query().Get("page"))
	limit, _ := strconv.Atoi(r.URL.Query().Get("limit"))

	result, err := h.customers.List(services.CustomerListParams{
		Page:   page,
		Limit:  limit,
		Search: r.URL.Query().Get("search"),
		Sort:   r.URL.Query().Get("sort"),
	})
	if err != nil {
		utils.WriteError(w, http.StatusInternalServerError, "failed to load customers")
		return
	}

	utils.WriteJSON(w, http.StatusOK, dto.FromAdminCustomerList(result))
}

// Get handles GET /api/admin/customers/{id} — profile + contact info + stats.
func (h *CustomersHandler) Get(w http.ResponseWriter, r *http.Request) {
	id, _ := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)

	customer, err := h.customers.GetByID(id)
	if err != nil {
		utils.WriteError(w, http.StatusNotFound, "customer not found")
		return
	}
	contact, err := h.customers.GetContactInfo(id)
	if err != nil {
		utils.WriteError(w, http.StatusInternalServerError, "failed to load contact info")
		return
	}
	orderCount, totalSpent, err := h.customers.GetStats(id)
	if err != nil {
		utils.WriteError(w, http.StatusInternalServerError, "failed to load stats")
		return
	}

	item := services.CustomerListItem{
		ID: customer.ID, Name: customer.Name, Email: contact.Email, Phone: contact.Phone,
		Status: customer.Status, CreatedAt: customer.CreatedAt, LastLoginAt: customer.LastLoginAt,
		IsActive: customer.IsActive, OrderCount: orderCount, TotalSpent: totalSpent,
	}
	utils.WriteJSON(w, http.StatusOK, map[string]any{"customer": dto.FromAdminCustomer(item)})
}

// Orders handles GET /api/admin/customers/{id}/orders — this customer's
// order history, reusing OrderService.ListForCustomer (built for the
// customer-facing order-history page) directly — admin has no ownership
// check to enforce, so no new service method is needed here.
func (h *CustomersHandler) Orders(w http.ResponseWriter, r *http.Request) {
	id, _ := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	page, _ := strconv.Atoi(r.URL.Query().Get("page"))
	limit, _ := strconv.Atoi(r.URL.Query().Get("limit"))

	result, err := h.orders.ListForCustomer(id, page, limit)
	if err != nil {
		utils.WriteError(w, http.StatusInternalServerError, "failed to load orders")
		return
	}
	utils.WriteJSON(w, http.StatusOK, dto.FromOrderList(result))
}

// Addresses handles GET /api/admin/customers/{id}/addresses.
func (h *CustomersHandler) Addresses(w http.ResponseWriter, r *http.Request) {
	id, _ := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)

	addresses, err := h.addresses.List(id)
	if err != nil {
		utils.WriteError(w, http.StatusInternalServerError, "failed to load addresses")
		return
	}
	utils.WriteJSON(w, http.StatusOK, dto.FromAddresses(addresses))
}

// Cart handles GET /api/admin/customers/{id}/cart.
func (h *CustomersHandler) Cart(w http.ResponseWriter, r *http.Request) {
	id, _ := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)

	cart, err := h.carts.GetCart(id)
	if err != nil {
		utils.WriteError(w, http.StatusInternalServerError, "failed to load cart")
		return
	}
	utils.WriteJSON(w, http.StatusOK, dto.FromCart(*cart))
}
