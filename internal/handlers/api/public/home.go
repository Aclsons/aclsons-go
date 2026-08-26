package public

import (
	"net/http"

	"github.com/daisonth/aclsons-go/internal/handlers/api/dto"
	"github.com/daisonth/aclsons-go/internal/services"
	"github.com/daisonth/aclsons-go/internal/utils"
)

type HomeHandler struct {
	products   *services.ProductService
	categories *services.CategoryService
	cms        *services.CMSService
}

func NewHomeHandler(products *services.ProductService, categories *services.CategoryService, cms *services.CMSService) *HomeHandler {
	return &HomeHandler{products: products, categories: categories, cms: cms}
}

type homeResponse struct {
	HeroSlides   []dto.HeroSlide   `json:"heroSlides"`
	Categories   []dto.Category    `json:"categories"`
	Featured     []dto.Product     `json:"featured"`
	Testimonials []dto.Testimonial `json:"testimonials"`
	FAQs         []dto.FAQ         `json:"faqs"`
}

func (h *HomeHandler) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	slides, _ := h.cms.GetActiveHeroSlides()
	categories, _ := h.categories.GetActive()
	featured, _ := h.products.GetFeatured()
	testimonials, _ := h.cms.GetActiveTestimonials()
	faqs, _ := h.cms.GetActiveFAQs()

	utils.WriteJSON(w, http.StatusOK, homeResponse{
		HeroSlides:   dto.FromHeroSlides(slides),
		Categories:   dto.FromCategories(categories),
		Featured:     dto.FromProducts(featured),
		Testimonials: dto.FromTestimonials(testimonials),
		FAQs:         dto.FromFAQs(faqs),
	})
}
