package public

import (
	"net/http"

	"github.com/daisonth/aclsons-go/internal/handlers/api/dto"
	"github.com/daisonth/aclsons-go/internal/services"
	"github.com/daisonth/aclsons-go/internal/utils"
)

type CategoriesHandler struct {
	categories *services.CategoryService
}

func NewCategoriesHandler(categories *services.CategoryService) *CategoriesHandler {
	return &CategoriesHandler{categories: categories}
}

func (h *CategoriesHandler) List(w http.ResponseWriter, r *http.Request) {
	categories, err := h.categories.GetActive()
	if err != nil {
		utils.WriteError(w, http.StatusInternalServerError, "failed to load categories")
		return
	}
	utils.WriteJSON(w, http.StatusOK, dto.FromCategories(categories))
}
