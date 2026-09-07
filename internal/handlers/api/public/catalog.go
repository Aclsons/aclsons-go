package public

import (
	"net/http"

	"github.com/daisonth/aclsons-go/internal/handlers/api/dto"
	"github.com/daisonth/aclsons-go/internal/services"
	"github.com/daisonth/aclsons-go/internal/utils"
)

// CatalogHandler serves the full, unpaginated product feed at GET
// /api/catalog — a separate, public, unauthenticated, rate-limited
// (see the httprate middleware wrapping this route in cmd/server/main.go)
// endpoint meant for external integrations that want the whole catalog in
// one call. This is deliberately not the same handler as the storefront's
// own /api/products, which is paginated/sortable/searchable and shaped for
// the storefront's own UI rather than external consumption.
type CatalogHandler struct {
	products *services.ProductService
	baseURL  string
}

func NewCatalogHandler(products *services.ProductService, baseURL string) *CatalogHandler {
	return &CatalogHandler{products: products, baseURL: baseURL}
}

// List handles GET /api/catalog.
func (h *CatalogHandler) List(w http.ResponseWriter, r *http.Request) {
	active := true
	products, err := h.products.ListForExport(services.ProductListParams{
		Active: &active,
		SortBy: "title",
	})
	if err != nil {
		utils.WriteError(w, http.StatusInternalServerError, "failed to load catalog")
		return
	}

	items := make([]dto.CatalogProduct, 0, len(products))
	for _, p := range products {
		images, err := h.products.GetImages(p.ID)
		if err != nil {
			images = nil
		}
		items = append(items, dto.FromCatalogProduct(p, images, h.baseURL))
	}

	utils.WriteJSON(w, http.StatusOK, map[string]any{
		"products": items,
		"count":    len(items),
	})
}
