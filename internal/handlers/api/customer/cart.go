package customer

import (
	"net/http"

	"github.com/daisonth/aclsons-go/internal/middleware"
	"github.com/daisonth/aclsons-go/internal/services"
	"github.com/daisonth/aclsons-go/internal/utils"
)

type CartHandler struct {
	carts *services.CartService
}

func NewCartHandler(carts *services.CartService) *CartHandler {
	return &CartHandler{carts: carts}
}

type cartItemRequest struct {
	ProductID int64 `json:"productId"`
	Quantity  int   `json:"quantity"`
}

type syncCartRequest struct {
	Items []cartItemRequest `json:"items"`
}

// Sync handles PUT /api/customer/cart — a one-way, best-effort snapshot the
// storefront pushes whenever the local cart changes, purely so admin can see
// what's currently in a logged-in customer's cart (see storefront's
// cartStore.ts). Not authoritative for checkout — the cart itself always
// stays client-side.
func (h *CartHandler) Sync(w http.ResponseWriter, r *http.Request) {
	var req syncCartRequest
	if err := utils.DecodeJSON(r.Body, &req); err != nil {
		utils.WriteError(w, http.StatusBadRequest, "invalid request body")
		return
	}

	items := make([]services.CartItemInput, 0, len(req.Items))
	for _, item := range req.Items {
		items = append(items, services.CartItemInput{ProductID: item.ProductID, Quantity: item.Quantity})
	}

	customerID := middleware.GetCustomerID(r.Context())
	if err := h.carts.Sync(customerID, items); err != nil {
		utils.WriteError(w, http.StatusInternalServerError, "failed to sync cart")
		return
	}

	utils.WriteJSON(w, http.StatusOK, map[string]bool{"success": true})
}
