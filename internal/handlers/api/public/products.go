package public

import (
	"net/http"
	"strconv"

	"github.com/daisonth/aclsons-go/internal/handlers/api/dto"
	"github.com/daisonth/aclsons-go/internal/services"
	"github.com/daisonth/aclsons-go/internal/utils"
	"github.com/go-chi/chi/v5"
)

type ProductsHandler struct {
	products   *services.ProductService
	categories *services.CategoryService
}

func NewProductsHandler(products *services.ProductService, categories *services.CategoryService) *ProductsHandler {
	return &ProductsHandler{products: products, categories: categories}
}

// List handles GET /api/products — search, category (slug), sort, page.
func (h *ProductsHandler) List(w http.ResponseWriter, r *http.Request) {
	search := r.URL.Query().Get("search")
	categorySlug := r.URL.Query().Get("category")
	sortBy := r.URL.Query().Get("sort")
	page, _ := strconv.Atoi(r.URL.Query().Get("page"))
	if page < 1 {
		page = 1
	}
	limit, _ := strconv.Atoi(r.URL.Query().Get("limit")) // ProductService.List clamps invalid/zero to 20, max 100

	var categoryID int64
	if categorySlug != "" {
		if cat, err := h.categories.GetBySlug(categorySlug); err == nil {
			categoryID = cat.ID
		}
	}

	sortCol := "title"
	sortDir := "ASC"
	switch sortBy {
	case "name-desc":
		sortDir = "DESC"
	case "price-asc":
		sortCol = "price"
	case "price-desc":
		sortCol = "price"
		sortDir = "DESC"
	}

	active := true
	result, err := h.products.List(services.ProductListParams{
		Page:       page,
		Limit:      limit,
		Search:     search,
		CategoryID: categoryID,
		Active:     &active,
		SortBy:     sortCol,
		SortDir:    sortDir,
	})
	if err != nil {
		utils.WriteError(w, http.StatusInternalServerError, "failed to load products")
		return
	}

	utils.WriteJSON(w, http.StatusOK, dto.FromProductList(result))
}

// Get handles GET /api/products/{id}.
func (h *ProductsHandler) Get(w http.ResponseWriter, r *http.Request) {
	id, err := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	if err != nil {
		utils.WriteError(w, http.StatusBadRequest, "invalid product id")
		return
	}

	product, err := h.products.GetByID(id)
	if err != nil || !product.Active {
		utils.WriteError(w, http.StatusNotFound, "product not found")
		return
	}

	utils.WriteJSON(w, http.StatusOK, dto.FromProduct(*product))
}
