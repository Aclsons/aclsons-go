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

type AddressHandler struct {
	addresses *services.AddressService
}

func NewAddressHandler(addresses *services.AddressService) *AddressHandler {
	return &AddressHandler{addresses: addresses}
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

	address, err := h.addresses.Create(middleware.GetCustomerID(r.Context()), req.toInput())
	if err != nil {
		utils.WriteError(w, http.StatusInternalServerError, "failed to save address")
		return
	}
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
	if err := h.addresses.Update(customerID, addressID, req.toInput()); err != nil {
		if err == services.ErrAddressNotFound {
			utils.WriteError(w, http.StatusNotFound, "address not found")
			return
		}
		utils.WriteError(w, http.StatusInternalServerError, "failed to update address")
		return
	}

	addresses, err := h.addresses.List(customerID)
	if err != nil {
		utils.WriteError(w, http.StatusInternalServerError, "failed to load addresses")
		return
	}
	for _, a := range addresses {
		if a.ID == addressID {
			utils.WriteJSON(w, http.StatusOK, dto.FromAddress(a))
			return
		}
	}
	utils.WriteError(w, http.StatusNotFound, "address not found")
}

// Delete handles DELETE /api/customer/addresses/{id}.
func (h *AddressHandler) Delete(w http.ResponseWriter, r *http.Request) {
	addressID, err := addressIDParam(r)
	if err != nil {
		utils.WriteError(w, http.StatusBadRequest, "invalid address id")
		return
	}

	if err := h.addresses.Delete(middleware.GetCustomerID(r.Context()), addressID); err != nil {
		if err == services.ErrAddressNotFound {
			utils.WriteError(w, http.StatusNotFound, "address not found")
			return
		}
		utils.WriteError(w, http.StatusInternalServerError, "failed to delete address")
		return
	}
	utils.WriteJSON(w, http.StatusOK, map[string]bool{"success": true})
}

// SetDefault handles POST /api/customer/addresses/{id}/default.
func (h *AddressHandler) SetDefault(w http.ResponseWriter, r *http.Request) {
	addressID, err := addressIDParam(r)
	if err != nil {
		utils.WriteError(w, http.StatusBadRequest, "invalid address id")
		return
	}

	if err := h.addresses.SetDefault(middleware.GetCustomerID(r.Context()), addressID); err != nil {
		if err == services.ErrAddressNotFound {
			utils.WriteError(w, http.StatusNotFound, "address not found")
			return
		}
		utils.WriteError(w, http.StatusInternalServerError, "failed to set default address")
		return
	}
	utils.WriteJSON(w, http.StatusOK, map[string]bool{"success": true})
}
