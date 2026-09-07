package public

import (
	"net/http"

	"github.com/daisonth/aclsons-go/internal/middleware"
	"github.com/daisonth/aclsons-go/internal/services"
	"github.com/daisonth/aclsons-go/internal/utils"
)

type CheckoutHandler struct {
	orders        *services.OrderService
	notifications *services.NotificationService
}

func NewCheckoutHandler(orders *services.OrderService, notifications *services.NotificationService) *CheckoutHandler {
	return &CheckoutHandler{orders: orders, notifications: notifications}
}

type checkoutItemRequest struct {
	ProductID int64 `json:"productId"`
	Quantity  int   `json:"quantity"`
}

type checkoutRequest struct {
	OrderType   string                `json:"orderType"`
	ShopperName string                `json:"shopperName"`
	PhoneNumber string                `json:"phoneNumber"`
	Email       string                `json:"email"`
	Address     string                `json:"address"`
	City        string                `json:"city"`
	State       string                `json:"state"`
	Pincode     string                `json:"pincode"`
	Notes       string                `json:"notes"`
	Items       []checkoutItemRequest `json:"items"`
}

// Submit handles POST /api/checkout.
func (h *CheckoutHandler) Submit(w http.ResponseWriter, r *http.Request) {
	var req checkoutRequest
	if err := utils.DecodeJSON(r.Body, &req); err != nil {
		utils.WriteError(w, http.StatusBadRequest, "invalid request body")
		return
	}

	if len(req.Items) == 0 {
		utils.WriteError(w, http.StatusBadRequest, "cart is empty")
		return
	}
	if !utils.ValidEmail(req.Email) {
		utils.WriteError(w, http.StatusBadRequest, "a valid email is required")
		return
	}

	var items []services.OrderItemInput
	for _, item := range req.Items {
		if item.Quantity <= 0 {
			continue
		}
		items = append(items, services.OrderItemInput{
			ProductID: item.ProductID,
			Quantity:  item.Quantity,
		})
	}

	order, err := h.orders.Create(services.CreateOrderInput{
		OrderType:   req.OrderType,
		ShopperName: req.ShopperName,
		PhoneNumber: req.PhoneNumber,
		Email:       req.Email,
		Address:     req.Address,
		City:        req.City,
		State:       req.State,
		Pincode:     req.Pincode,
		Notes:       req.Notes,
		Items:       items,
		CustomerID:  middleware.GetCustomerID(r.Context()),
	})
	if err != nil {
		utils.WriteError(w, http.StatusBadRequest, err.Error())
		return
	}

	if h.notifications != nil {
		h.notifications.NotifyNewOrder(
			order.OrderNumber,
			req.ShopperName,
			utils.FormatRupeesWithSymbol(order.Total),
			req.OrderType,
		)

		confirmationItems := make([]services.OrderConfirmationItem, 0, len(order.Items))
		for _, item := range order.Items {
			confirmationItems = append(confirmationItems, services.OrderConfirmationItem{
				Title:      item.ProductTitle,
				PacketSize: item.PacketSize.String,
				Quantity:   item.Quantity,
				UnitPrice:  utils.FormatRupeesWithSymbol(item.Price),
				LineTotal:  utils.FormatRupeesWithSymbol(item.Price * item.Quantity),
			})
		}
		h.notifications.NotifyCustomerOrderConfirmation(
			order.Email.String,
			req.ShopperName,
			order.OrderNumber,
			req.OrderType,
			confirmationItems,
			utils.FormatRupeesWithSymbol(order.Subtotal),
			deliveryFeeLabel(order.DeliveryFee),
			utils.FormatRupeesWithSymbol(order.Total),
		)
	}

	utils.WriteJSON(w, http.StatusCreated, map[string]string{
		"orderNumber": order.OrderNumber,
	})
}

// deliveryFeeLabel matches the "Free" label the storefront cart/checkout and
// admin order detail pages already show for a zero delivery fee, so the
// customer confirmation email doesn't say "₹0.00" where everywhere else says "Free".
func deliveryFeeLabel(paise int) string {
	if paise == 0 {
		return "Free"
	}
	return utils.FormatRupeesWithSymbol(paise)
}
