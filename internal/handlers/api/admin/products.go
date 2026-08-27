package admin

import (
	"net/http"
	"strconv"

	"github.com/daisonth/aclsons-go/internal/handlers/api/dto"
	"github.com/daisonth/aclsons-go/internal/middleware"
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

// List handles GET /api/admin/products — search, category, active, sort, page.
func (h *ProductsHandler) List(w http.ResponseWriter, r *http.Request) {
	page, _ := strconv.Atoi(r.URL.Query().Get("page"))
	if page < 1 {
		page = 1
	}
	limit, _ := strconv.Atoi(r.URL.Query().Get("limit"))
	search := r.URL.Query().Get("search")

	var categoryID int64
	if v := r.URL.Query().Get("categoryId"); v != "" {
		categoryID, _ = strconv.ParseInt(v, 10, 64)
	}

	var active *bool
	if v := r.URL.Query().Get("active"); v != "" {
		b := v == "true"
		active = &b
	}

	result, err := h.products.List(services.ProductListParams{
		Page:       page,
		Limit:      limit, // ProductService.List clamps invalid/zero values to a default of 20, max 100
		Search:     search,
		CategoryID: categoryID,
		Active:     active,
		SortBy:     "created_at",
		SortDir:    "DESC",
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
	}, actorID)
	if err != nil {
		utils.WriteError(w, http.StatusBadRequest, err.Error())
		return
	}

	product, _ := h.products.GetByID(id)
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

	err := h.products.Update(id, services.UpdateProductInput{
		Title:       req.Title,
		Description: req.Description,
		PacketSize:  req.PacketSize,
		Price:       req.Price,
		CategoryID:  req.CategoryID,
		Active:      req.Active,
		IsFeatured:  req.IsFeatured,
	}, actorID)
	if err != nil {
		utils.WriteError(w, http.StatusBadRequest, err.Error())
		return
	}

	product, _ := h.products.GetByID(id)
	utils.WriteJSON(w, http.StatusOK, dto.FromProduct(*product))
}

// Delete handles DELETE /api/admin/products/{id}.
func (h *ProductsHandler) Delete(w http.ResponseWriter, r *http.Request) {
	id, _ := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	if err := h.products.Delete(id); err != nil {
		utils.WriteError(w, http.StatusInternalServerError, "failed to delete product")
		return
	}
	utils.WriteJSON(w, http.StatusOK, map[string]bool{"success": true})
}

// ToggleFeatured handles POST /api/admin/products/{id}/toggle-featured.
func (h *ProductsHandler) ToggleFeatured(w http.ResponseWriter, r *http.Request) {
	id, _ := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	actorID := middleware.GetUserID(r.Context())
	if err := h.products.ToggleFeatured(id, actorID); err != nil {
		utils.WriteError(w, http.StatusInternalServerError, "failed to update product")
		return
	}
	product, _ := h.products.GetByID(id)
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

	if _, err := h.products.AddImage(productID, req.ImageURL, actorID); err != nil {
		utils.WriteError(w, http.StatusInternalServerError, "failed to add image")
		return
	}

	product, _ := h.products.GetByID(productID)
	utils.WriteJSON(w, http.StatusCreated, dto.FromProduct(*product))
}

// DeleteImage handles DELETE /api/admin/products/{id}/images/{imageId}.
func (h *ProductsHandler) DeleteImage(w http.ResponseWriter, r *http.Request) {
	productID, _ := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	imageID, _ := strconv.ParseInt(chi.URLParam(r, "imageId"), 10, 64)

	if err := h.products.DeleteImage(imageID); err != nil {
		utils.WriteError(w, http.StatusInternalServerError, "failed to delete image")
		return
	}

	product, _ := h.products.GetByID(productID)
	utils.WriteJSON(w, http.StatusOK, dto.FromProduct(*product))
}

// ReorderImages handles PUT /api/admin/products/{id}/images/reorder.
// Body: {"order": [{"id": 1, "displayOrder": 0}, ...]}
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
