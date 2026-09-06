package customer

import (
	"net/http"
	"strconv"

	"github.com/daisonth/aclsons-go/internal/handlers/api/dto"
	"github.com/daisonth/aclsons-go/internal/middleware"
	"github.com/daisonth/aclsons-go/internal/models"
	"github.com/daisonth/aclsons-go/internal/services"
	"github.com/daisonth/aclsons-go/internal/utils"
	"github.com/go-chi/chi/v5"
)

type AddressHandler struct {
	addresses *services.AddressService
	customers *services.CustomerService
	audit     *services.AuditService
}

func NewAddressHandler(addresses *services.AddressService, customers *services.CustomerService, audit *services.AuditService) *AddressHandler {
	return &AddressHandler{addresses: addresses, customers: customers, audit: audit}
}

// addressLabel is the human-readable name shown in activity history —
// prefixed so it reads unambiguously next to profile-field events like
// "Email"/"Phone" on the same customer's timeline.
func addressLabel(a models.Address) string {
	if a.Label.Valid && a.Label.String != "" {
		return "Address: " + a.Label.String
	}
	return "Address: " + a.AddressLine
}

// actorEmail resolves the email to record as the acting identity for a
// self-service change — always available (unlike name), and using it lets
// the activity timeline's avatar-color fallback match the customer's real
// avatar color elsewhere in the app.
func (h *AddressHandler) actorEmail(customerID int64) string {
	contact, err := h.customers.GetContactInfo(customerID)
	if err != nil {
		return ""
	}
	return contact.Email
}

// List handles GET /api/customer/addresses.
func (h *AddressHandler) List(w http.ResponseWriter, r *http.Request) {
	addresses, err := h.addresses.List(middleware.GetCustomerID(r.Context()))
	if err != nil {
		utils.WriteError(w, http.StatusInternalServerError, "failed to load addresses")
		return
	}
	utils.WriteJSON(w, http.StatusOK, dto.FromAddresses(addresses))
}

type addressRequest struct {
	Label       string `json:"label"`
	AddressLine string `json:"addressLine"`
	City        string `json:"city"`
	State       string `json:"state"`
	Pincode     string `json:"pincode"`
}

func (req addressRequest) toInput() services.AddressInput {
	return services.AddressInput{
		Label:       req.Label,
		AddressLine: req.AddressLine,
		City:        req.City,
		State:       req.State,
		Pincode:     req.Pincode,
	}
}

// Create handles POST /api/customer/addresses.
func (h *AddressHandler) Create(w http.ResponseWriter, r *http.Request) {
	var req addressRequest
	if err := utils.DecodeJSON(r.Body, &req); err != nil {
		utils.WriteError(w, http.StatusBadRequest, "invalid request body")
		return
	}
	if req.AddressLine == "" || req.City == "" || req.State == "" || req.Pincode == "" {
		utils.WriteError(w, http.StatusBadRequest, "address, city, state, and pincode are required")
		return
	}

	customerID := middleware.GetCustomerID(r.Context())
	address, err := h.addresses.Create(customerID, req.toInput())
	if err != nil {
		utils.WriteError(w, http.StatusInternalServerError, "failed to save address")
		return
	}
	h.audit.Log("customer", customerID, addressLabel(*address), "create", 0, h.actorEmail(customerID), nil)
	utils.WriteJSON(w, http.StatusCreated, dto.FromAddress(*address))
}

func addressIDParam(r *http.Request) (int64, error) {
	return strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
}

// Update handles PUT /api/customer/addresses/{id}.
func (h *AddressHandler) Update(w http.ResponseWriter, r *http.Request) {
	addressID, err := addressIDParam(r)
	if err != nil {
		utils.WriteError(w, http.StatusBadRequest, "invalid address id")
		return
	}

	var req addressRequest
	if err := utils.DecodeJSON(r.Body, &req); err != nil {
		utils.WriteError(w, http.StatusBadRequest, "invalid request body")
		return
	}

	customerID := middleware.GetCustomerID(r.Context())
	before, err := h.addresses.GetByID(customerID, addressID)
	if err != nil {
		if err == services.ErrAddressNotFound {
			utils.WriteError(w, http.StatusNotFound, "address not found")
			return
		}
		utils.WriteError(w, http.StatusInternalServerError, "failed to load address")
		return
	}

	if err := h.addresses.Update(customerID, addressID, req.toInput()); err != nil {
		if err == services.ErrAddressNotFound {
			utils.WriteError(w, http.StatusNotFound, "address not found")
			return
		}
		utils.WriteError(w, http.StatusInternalServerError, "failed to update address")
		return
	}

	after, err := h.addresses.GetByID(customerID, addressID)
	if err != nil {
		utils.WriteError(w, http.StatusInternalServerError, "failed to load address")
		return
	}

	changes := h.audit.Diff(*before, *after, "CustomerID", "Active")
	h.audit.Log("customer", customerID, addressLabel(*after), "update", 0, h.actorEmail(customerID), changes)

	utils.WriteJSON(w, http.StatusOK, dto.FromAddress(*after))
}

// Delete handles DELETE /api/customer/addresses/{id}.
func (h *AddressHandler) Delete(w http.ResponseWriter, r *http.Request) {
	addressID, err := addressIDParam(r)
	if err != nil {
		utils.WriteError(w, http.StatusBadRequest, "invalid address id")
		return
	}

	customerID := middleware.GetCustomerID(r.Context())
	before, err := h.addresses.GetByID(customerID, addressID)
	if err != nil {
		if err == services.ErrAddressNotFound {
			utils.WriteError(w, http.StatusNotFound, "address not found")
			return
		}
		utils.WriteError(w, http.StatusInternalServerError, "failed to load address")
		return
	}

	if err := h.addresses.Delete(customerID, addressID); err != nil {
		if err == services.ErrAddressNotFound {
			utils.WriteError(w, http.StatusNotFound, "address not found")
			return
		}
		utils.WriteError(w, http.StatusInternalServerError, "failed to delete address")
		return
	}
	h.audit.Log("customer", customerID, addressLabel(*before), "delete", 0, h.actorEmail(customerID), nil)
	utils.WriteJSON(w, http.StatusOK, map[string]bool{"success": true})
}

// SetDefault handles POST /api/customer/addresses/{id}/default.
func (h *AddressHandler) SetDefault(w http.ResponseWriter, r *http.Request) {
	addressID, err := addressIDParam(r)
	if err != nil {
		utils.WriteError(w, http.StatusBadRequest, "invalid address id")
		return
	}

	customerID := middleware.GetCustomerID(r.Context())
	before, err := h.addresses.GetByID(customerID, addressID)
	if err != nil {
		if err == services.ErrAddressNotFound {
			utils.WriteError(w, http.StatusNotFound, "address not found")
			return
		}
		utils.WriteError(w, http.StatusInternalServerError, "failed to load address")
		return
	}

	if err := h.addresses.SetDefault(customerID, addressID); err != nil {
		if err == services.ErrAddressNotFound {
			utils.WriteError(w, http.StatusNotFound, "address not found")
			return
		}
		utils.WriteError(w, http.StatusInternalServerError, "failed to set default address")
		return
	}
	if !before.IsDefault {
		h.audit.Log("customer", customerID, addressLabel(*before), "update", 0, h.actorEmail(customerID),
			map[string]services.FieldChange{"Default": {From: false, To: true}})
	}
	utils.WriteJSON(w, http.StatusOK, map[string]bool{"success": true})
}
