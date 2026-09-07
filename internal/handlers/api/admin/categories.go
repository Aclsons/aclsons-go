package admin

import (
	"fmt"
	"net/http"
	"strconv"

	"github.com/daisonth/aclsons-go/internal/handlers/api/dto"
	"github.com/daisonth/aclsons-go/internal/middleware"
	"github.com/daisonth/aclsons-go/internal/models"
	"github.com/daisonth/aclsons-go/internal/services"
	"github.com/daisonth/aclsons-go/internal/utils"
	"github.com/go-chi/chi/v5"
)

// categoryLabel is the audit-log entity label — the name (and the slug
// derived from it) can change, so the immutable id is included to keep
// history entries identifiable even after a rename.
func categoryLabel(c models.Category) string {
	return fmt.Sprintf("%s (#%d)", c.Name, c.ID)
}

type CategoriesHandler struct {
	categories *services.CategoryService
	audit      *services.AuditService
}

func NewCategoriesHandler(categories *services.CategoryService, audit *services.AuditService) *CategoriesHandler {
	return &CategoriesHandler{categories: categories, audit: audit}
}

// List handles GET /api/admin/categories.
func (h *CategoriesHandler) List(w http.ResponseWriter, r *http.Request) {
	categories, err := h.categories.GetAll()
	if err != nil {
		utils.WriteError(w, http.StatusInternalServerError, "failed to load categories")
		return
	}
	utils.WriteJSON(w, http.StatusOK, dto.FromCategories(categories))
}

// Get handles GET /api/admin/categories/{id}.
func (h *CategoriesHandler) Get(w http.ResponseWriter, r *http.Request) {
	id, _ := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	category, err := h.categories.GetByID(id)
	if err != nil {
		utils.WriteError(w, http.StatusNotFound, "category not found")
		return
	}
	utils.WriteJSON(w, http.StatusOK, dto.FromCategory(*category))
}

type categoryRequest struct {
	Name        string `json:"name"`
	Description string `json:"description"`
	ImageURL    string `json:"imageUrl"`
	IsActive    bool   `json:"isActive"`
}

// Create handles POST /api/admin/categories.
func (h *CategoriesHandler) Create(w http.ResponseWriter, r *http.Request) {
	var req categoryRequest
	if err := utils.DecodeJSON(r.Body, &req); err != nil {
		utils.WriteError(w, http.StatusBadRequest, "invalid request body")
		return
	}
	actorID := middleware.GetUserID(r.Context())

	id, err := h.categories.Create(services.CreateCategoryInput{
		Name:        req.Name,
		Description: req.Description,
		ImageURL:    req.ImageURL,
		IsActive:    req.IsActive,
	}, actorID)
	if err != nil {
		utils.WriteError(w, http.StatusBadRequest, err.Error())
		return
	}

	category, _ := h.categories.GetByID(id)
	h.audit.Log("category", id, categoryLabel(*category), "create", actorID, middleware.GetUserName(r.Context()), nil)
	utils.WriteJSON(w, http.StatusCreated, dto.FromCategory(*category))
}

// Update handles PUT /api/admin/categories/{id}.
func (h *CategoriesHandler) Update(w http.ResponseWriter, r *http.Request) {
	id, _ := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	var req categoryRequest
	if err := utils.DecodeJSON(r.Body, &req); err != nil {
		utils.WriteError(w, http.StatusBadRequest, "invalid request body")
		return
	}
	actorID := middleware.GetUserID(r.Context())
	before, _ := h.categories.GetByID(id)

	if err := h.categories.Update(id, services.UpdateCategoryInput{
		Name:        req.Name,
		Description: req.Description,
		ImageURL:    req.ImageURL,
		IsActive:    req.IsActive,
	}, actorID); err != nil {
		utils.WriteError(w, http.StatusBadRequest, err.Error())
		return
	}

	category, _ := h.categories.GetByID(id)
	if before != nil && category != nil {
		changes := h.audit.Diff(*before, *category)
		h.audit.Log("category", id, categoryLabel(*category), "update", actorID, middleware.GetUserName(r.Context()), changes)
	}
	utils.WriteJSON(w, http.StatusOK, dto.FromCategory(*category))
}

// Delete handles DELETE /api/admin/categories/{id}.
func (h *CategoriesHandler) Delete(w http.ResponseWriter, r *http.Request) {
	id, _ := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	actorID := middleware.GetUserID(r.Context())
	before, _ := h.categories.GetByID(id)

	if err := h.categories.Delete(id); err != nil {
		utils.WriteError(w, http.StatusInternalServerError, "failed to delete category")
		return
	}
	if before != nil {
		h.audit.Log("category", id, categoryLabel(*before), "delete", actorID, middleware.GetUserName(r.Context()), nil)
	}
	utils.WriteJSON(w, http.StatusOK, map[string]bool{"success": true})
}

// UpdateOrder handles PUT /api/admin/categories/{id}/order. Body: {"order": 2}
func (h *CategoriesHandler) UpdateOrder(w http.ResponseWriter, r *http.Request) {
	id, _ := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	var req struct {
		Order int `json:"order"`
	}
	if err := utils.DecodeJSON(r.Body, &req); err != nil {
		utils.WriteError(w, http.StatusBadRequest, "invalid request body")
		return
	}
	actorID := middleware.GetUserID(r.Context())

	if err := h.categories.UpdateDisplayOrder(id, req.Order, actorID); err != nil {
		utils.WriteError(w, http.StatusInternalServerError, "failed to update order")
		return
	}
	utils.WriteJSON(w, http.StatusOK, map[string]bool{"success": true})
}
