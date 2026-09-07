package admin

import (
	"fmt"
	"net/http"
	"strconv"
	"time"

	"github.com/daisonth/aclsons-go/internal/handlers/api/dto"
	"github.com/daisonth/aclsons-go/internal/middleware"
	"github.com/daisonth/aclsons-go/internal/models"
	"github.com/daisonth/aclsons-go/internal/services"
	"github.com/daisonth/aclsons-go/internal/utils"
	"github.com/go-chi/chi/v5"
)

// Fields that exist on models.Product but aren't real editable columns —
// excluded from audit diffs so they never show up as a "change".
var productDiffIgnore = []string{"CategoryName", "CategorySlug", "Images"}

// productLabel is the audit-log entity label — the product code is
// immutable (never editable via the form), so it's included alongside the
// title to keep history entries identifiable even after a rename.
func productLabel(p models.Product) string {
	return fmt.Sprintf("%s (#%d)", p.Title, p.ProductCode)
}

type ProductsHandler struct {
	products   *services.ProductService
	categories *services.CategoryService
	audit      *services.AuditService
}

func NewProductsHandler(products *services.ProductService, categories *services.CategoryService, audit *services.AuditService) *ProductsHandler {
	return &ProductsHandler{products: products, categories: categories, audit: audit}
}

// parseProductSort maps the admin SPA's sort query param to a DB column +
// direction — shared by List and Export so they always agree on ordering.
func parseProductSort(sort string) (col, dir string) {
	col, dir = "created_at", "DESC"
	switch sort {
	case "oldest":
		col, dir = "created_at", "ASC"
	case "name-asc":
		col, dir = "title", "ASC"
	case "name-desc":
		col, dir = "title", "DESC"
	case "price-asc":
		col, dir = "price", "ASC"
	case "price-desc":
		col, dir = "price", "DESC"
	}
	return col, dir
}

// productFilterParams reads search/categoryId/active/sort — the filters
// shared by List and Export.
func productFilterParams(r *http.Request) (search string, categoryID int64, active *bool, sortCol, sortDir string) {
	search = r.URL.Query().Get("search")
	if v := r.URL.Query().Get("categoryId"); v != "" {
		categoryID, _ = strconv.ParseInt(v, 10, 64)
	}
	if v := r.URL.Query().Get("active"); v != "" {
		b := v == "true"
		active = &b
	}
	sortCol, sortDir = parseProductSort(r.URL.Query().Get("sort"))
	return search, categoryID, active, sortCol, sortDir
}

// List handles GET /api/admin/products — search, category, active, sort, page.
func (h *ProductsHandler) List(w http.ResponseWriter, r *http.Request) {
	page, _ := strconv.Atoi(r.URL.Query().Get("page"))
	if page < 1 {
		page = 1
	}
	limit, _ := strconv.Atoi(r.URL.Query().Get("limit"))
	search, categoryID, active, sortCol, sortDir := productFilterParams(r)

	result, err := h.products.List(services.ProductListParams{
		Page:       page,
		Limit:      limit, // ProductService.List clamps invalid/zero values to a default of 20, max 100
		Search:     search,
		CategoryID: categoryID,
		Active:     active,
		SortBy:     sortCol,
		SortDir:    sortDir,
	})
	if err != nil {
		utils.WriteError(w, http.StatusInternalServerError, "failed to load products")
		return
	}

	utils.WriteJSON(w, http.StatusOK, dto.FromProductList(result))
}

// Get handles GET /api/admin/products/{id}.
func (h *ProductsHandler) Get(w http.ResponseWriter, r *http.Request) {
	id, _ := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	product, err := h.products.GetByID(id)
	if err != nil {
		utils.WriteError(w, http.StatusNotFound, "product not found")
		return
	}
	utils.WriteJSON(w, http.StatusOK, dto.FromProduct(*product))
}

type productRequest struct {
	Title       string `json:"title"`
	Description string `json:"description"`
	PacketSize  string `json:"packetSize"`
	Price       int    `json:"price"` // paise
	CategoryID  int64  `json:"categoryId"`
	Active      bool   `json:"active"`
	IsFeatured  bool   `json:"isFeatured"`
	SearchTags  string `json:"searchTags"`
}

// Create handles POST /api/admin/products.
func (h *ProductsHandler) Create(w http.ResponseWriter, r *http.Request) {
	var req productRequest
	if err := utils.DecodeJSON(r.Body, &req); err != nil {
		utils.WriteError(w, http.StatusBadRequest, "invalid request body")
		return
	}
	actorID := middleware.GetUserID(r.Context())

	id, err := h.products.Create(services.CreateProductInput{
		Title:       req.Title,
		Description: req.Description,
		PacketSize:  req.PacketSize,
		Price:       req.Price,
		CategoryID:  req.CategoryID,
		Active:      req.Active,
		IsFeatured:  req.IsFeatured,
		SearchTags:  req.SearchTags,
	}, actorID)
	if err != nil {
		utils.WriteError(w, http.StatusBadRequest, err.Error())
		return
	}

	product, _ := h.products.GetByID(id)
	h.audit.Log("product", id, productLabel(*product), "create", actorID, middleware.GetUserName(r.Context()), nil)
	utils.WriteJSON(w, http.StatusCreated, dto.FromProduct(*product))
}

// Update handles PUT /api/admin/products/{id}.
func (h *ProductsHandler) Update(w http.ResponseWriter, r *http.Request) {
	id, _ := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	var req productRequest
	if err := utils.DecodeJSON(r.Body, &req); err != nil {
		utils.WriteError(w, http.StatusBadRequest, "invalid request body")
		return
	}
	actorID := middleware.GetUserID(r.Context())
	before, _ := h.products.GetByID(id)

	err := h.products.Update(id, services.UpdateProductInput{
		Title:       req.Title,
		Description: req.Description,
		PacketSize:  req.PacketSize,
		Price:       req.Price,
		CategoryID:  req.CategoryID,
		Active:      req.Active,
		IsFeatured:  req.IsFeatured,
		SearchTags:  req.SearchTags,
	}, actorID)
	if err != nil {
		utils.WriteError(w, http.StatusBadRequest, err.Error())
		return
	}

	product, _ := h.products.GetByID(id)
	if before != nil && product != nil {
		changes := h.audit.Diff(*before, *product, productDiffIgnore...)
		h.audit.Log("product", id, productLabel(*product), "update", actorID, middleware.GetUserName(r.Context()), changes)
	}
	utils.WriteJSON(w, http.StatusOK, dto.FromProduct(*product))
}

// Delete handles DELETE /api/admin/products/{id}.
func (h *ProductsHandler) Delete(w http.ResponseWriter, r *http.Request) {
	id, _ := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	actorID := middleware.GetUserID(r.Context())
	before, _ := h.products.GetByID(id)

	if err := h.products.Delete(id); err != nil {
		utils.WriteError(w, http.StatusInternalServerError, "failed to delete product")
		return
	}
	if before != nil {
		h.audit.Log("product", id, productLabel(*before), "delete", actorID, middleware.GetUserName(r.Context()), nil)
	}
	utils.WriteJSON(w, http.StatusOK, map[string]bool{"success": true})
}

// ToggleFeatured handles POST /api/admin/products/{id}/toggle-featured.
func (h *ProductsHandler) ToggleFeatured(w http.ResponseWriter, r *http.Request) {
	id, _ := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	actorID := middleware.GetUserID(r.Context())
	before, _ := h.products.GetByID(id)

	if err := h.products.ToggleFeatured(id, actorID); err != nil {
		utils.WriteError(w, http.StatusInternalServerError, "failed to update product")
		return
	}
	product, _ := h.products.GetByID(id)
	if before != nil && product != nil {
		changes := h.audit.Diff(*before, *product, productDiffIgnore...)
		h.audit.Log("product", id, productLabel(*product), "update", actorID, middleware.GetUserName(r.Context()), changes)
	}
	utils.WriteJSON(w, http.StatusOK, dto.FromProduct(*product))
}

type addImageRequest struct {
	ImageURL string `json:"imageUrl"`
}

// AddImage handles POST /api/admin/products/{id}/images.
func (h *ProductsHandler) AddImage(w http.ResponseWriter, r *http.Request) {
	productID, _ := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	var req addImageRequest
	if err := utils.DecodeJSON(r.Body, &req); err != nil || req.ImageURL == "" {
		utils.WriteError(w, http.StatusBadRequest, "imageUrl is required")
		return
	}
	actorID := middleware.GetUserID(r.Context())
	before, _ := h.products.GetByID(productID)

	if _, err := h.products.AddImage(productID, req.ImageURL, actorID); err != nil {
		utils.WriteError(w, http.StatusInternalServerError, "failed to add image")
		return
	}

	product, _ := h.products.GetByID(productID)
	if before != nil && product != nil {
		h.audit.Log("product", productID, productLabel(*product), "update", actorID, middleware.GetUserName(r.Context()), map[string]services.FieldChange{
			"Images": {From: fmt.Sprintf("%d photo(s)", len(before.Images)), To: fmt.Sprintf("%d photo(s)", len(product.Images))},
		})
	}
	utils.WriteJSON(w, http.StatusCreated, dto.FromProduct(*product))
}

// DeleteImage handles DELETE /api/admin/products/{id}/images/{imageId}.
func (h *ProductsHandler) DeleteImage(w http.ResponseWriter, r *http.Request) {
	productID, _ := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	imageID, _ := strconv.ParseInt(chi.URLParam(r, "imageId"), 10, 64)
	actorID := middleware.GetUserID(r.Context())
	before, _ := h.products.GetByID(productID)

	if err := h.products.DeleteImage(imageID); err != nil {
		utils.WriteError(w, http.StatusInternalServerError, "failed to delete image")
		return
	}

	product, _ := h.products.GetByID(productID)
	if before != nil && product != nil {
		h.audit.Log("product", productID, productLabel(*product), "update", actorID, middleware.GetUserName(r.Context()), map[string]services.FieldChange{
			"Images": {From: fmt.Sprintf("%d photo(s)", len(before.Images)), To: fmt.Sprintf("%d photo(s)", len(product.Images))},
		})
	}
	utils.WriteJSON(w, http.StatusOK, dto.FromProduct(*product))
}

// ReorderImages handles PUT /api/admin/products/{id}/images/reorder.
// Body: {"order": [{"id": 1, "displayOrder": 0}, ...]}
// Not audit-logged — pure position changes aren't meaningful history.
func (h *ProductsHandler) ReorderImages(w http.ResponseWriter, r *http.Request) {
	productID, _ := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)

	var req struct {
		Order []struct {
			ID           int64 `json:"id"`
			DisplayOrder int   `json:"displayOrder"`
		} `json:"order"`
	}
	if err := utils.DecodeJSON(r.Body, &req); err != nil {
		utils.WriteError(w, http.StatusBadRequest, "invalid request body")
		return
	}

	imageOrders := make(map[int64]int, len(req.Order))
	for _, item := range req.Order {
		imageOrders[item.ID] = item.DisplayOrder
	}

	if err := h.products.ReorderImages(productID, imageOrders); err != nil {
		utils.WriteError(w, http.StatusInternalServerError, "failed to reorder images")
		return
	}

	product, _ := h.products.GetByID(productID)
	utils.WriteJSON(w, http.StatusOK, dto.FromProduct(*product))
}

// Export handles GET /api/admin/products/export — same search/category/
// active/sort filters as List, but every matching row (no pagination),
// returned as an .xlsx file. Passing no filters exports the entire catalog.
func (h *ProductsHandler) Export(w http.ResponseWriter, r *http.Request) {
	search, categoryID, active, sortCol, sortDir := productFilterParams(r)

	products, err := h.products.ListForExport(services.ProductListParams{
		Search:     search,
		CategoryID: categoryID,
		Active:     active,
		SortBy:     sortCol,
		SortDir:    sortDir,
	})
	if err != nil {
		utils.WriteError(w, http.StatusInternalServerError, "failed to load products")
		return
	}

	file, err := services.BuildProductsExcel(products)
	if err != nil {
		utils.WriteError(w, http.StatusInternalServerError, "failed to build export")
		return
	}

	w.Header().Set("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")
	w.Header().Set("Content-Disposition", fmt.Sprintf(`attachment; filename="products-%s.xlsx"`, time.Now().Format("2006-01-02")))
	if err := file.Write(w); err != nil {
		utils.WriteError(w, http.StatusInternalServerError, "failed to write export")
		return
	}
}
