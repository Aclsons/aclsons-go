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

type CMSHandler struct {
	cms *services.CMSService
}

func NewCMSHandler(cms *services.CMSService) *CMSHandler {
	return &CMSHandler{cms: cms}
}

// --- Hero Slides ---

func (h *CMSHandler) HeroList(w http.ResponseWriter, r *http.Request) {
	slides, err := h.cms.GetAllHeroSlides()
	if err != nil {
		utils.WriteError(w, http.StatusInternalServerError, "failed to load hero slides")
		return
	}
	utils.WriteJSON(w, http.StatusOK, dto.FromHeroSlides(slides))
}

func (h *CMSHandler) HeroGet(w http.ResponseWriter, r *http.Request) {
	id, _ := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	slide, err := h.cms.GetHeroSlideByID(id)
	if err != nil {
		utils.WriteError(w, http.StatusNotFound, "hero slide not found")
		return
	}
	utils.WriteJSON(w, http.StatusOK, dto.FromHeroSlide(*slide))
}

type heroSlideRequest struct {
	Title    string `json:"title"`
	Subtitle string `json:"subtitle"`
	ImageURL string `json:"imageUrl"`
	VideoURL string `json:"videoUrl"`
	LinkURL  string `json:"linkUrl"`
	LinkText string `json:"linkText"`
	IsActive bool   `json:"isActive"`
}

func (h *CMSHandler) HeroCreate(w http.ResponseWriter, r *http.Request) {
	var req heroSlideRequest
	if err := utils.DecodeJSON(r.Body, &req); err != nil {
		utils.WriteError(w, http.StatusBadRequest, "invalid request body")
		return
	}
	actorID := middleware.GetUserID(r.Context())

	id, err := h.cms.CreateHeroSlide(services.HeroSlideInput{
		Title: req.Title, Subtitle: req.Subtitle, ImageURL: req.ImageURL,
		VideoURL: req.VideoURL, LinkURL: req.LinkURL, LinkText: req.LinkText,
		IsActive: req.IsActive,
	}, actorID)
	if err != nil {
		utils.WriteError(w, http.StatusBadRequest, err.Error())
		return
	}

	slide, _ := h.cms.GetHeroSlideByID(id)
	utils.WriteJSON(w, http.StatusCreated, dto.FromHeroSlide(*slide))
}

func (h *CMSHandler) HeroUpdate(w http.ResponseWriter, r *http.Request) {
	id, _ := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	var req heroSlideRequest
	if err := utils.DecodeJSON(r.Body, &req); err != nil {
		utils.WriteError(w, http.StatusBadRequest, "invalid request body")
		return
	}
	actorID := middleware.GetUserID(r.Context())

	if err := h.cms.UpdateHeroSlide(id, services.HeroSlideInput{
		Title: req.Title, Subtitle: req.Subtitle, ImageURL: req.ImageURL,
		VideoURL: req.VideoURL, LinkURL: req.LinkURL, LinkText: req.LinkText,
		IsActive: req.IsActive,
	}, actorID); err != nil {
		utils.WriteError(w, http.StatusBadRequest, err.Error())
		return
	}

	slide, _ := h.cms.GetHeroSlideByID(id)
	utils.WriteJSON(w, http.StatusOK, dto.FromHeroSlide(*slide))
}

func (h *CMSHandler) HeroDelete(w http.ResponseWriter, r *http.Request) {
	id, _ := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	if err := h.cms.DeleteHeroSlide(id); err != nil {
		utils.WriteError(w, http.StatusInternalServerError, "failed to delete hero slide")
		return
	}
	utils.WriteJSON(w, http.StatusOK, map[string]bool{"success": true})
}

func (h *CMSHandler) HeroUpdateOrder(w http.ResponseWriter, r *http.Request) {
	id, _ := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	var req struct {
		Order int `json:"order"`
	}
	if err := utils.DecodeJSON(r.Body, &req); err != nil {
		utils.WriteError(w, http.StatusBadRequest, "invalid request body")
		return
	}
	actorID := middleware.GetUserID(r.Context())

	if err := h.cms.UpdateHeroSlideOrder(id, req.Order, actorID); err != nil {
		utils.WriteError(w, http.StatusInternalServerError, "failed to update order")
		return
	}
	utils.WriteJSON(w, http.StatusOK, map[string]bool{"success": true})
}

// --- FAQ ---

func (h *CMSHandler) FAQList(w http.ResponseWriter, r *http.Request) {
	faqs, err := h.cms.GetAllFAQs()
	if err != nil {
		utils.WriteError(w, http.StatusInternalServerError, "failed to load faqs")
		return
	}
	utils.WriteJSON(w, http.StatusOK, dto.FromFAQs(faqs))
}

func (h *CMSHandler) FAQGet(w http.ResponseWriter, r *http.Request) {
	id, _ := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	faq, err := h.cms.GetFAQByID(id)
	if err != nil {
		utils.WriteError(w, http.StatusNotFound, "faq not found")
		return
	}
	utils.WriteJSON(w, http.StatusOK, dto.FromFAQ(*faq))
}

type faqRequest struct {
	Question string `json:"question"`
	Answer   string `json:"answer"`
	IsActive bool   `json:"isActive"`
}

func (h *CMSHandler) FAQCreate(w http.ResponseWriter, r *http.Request) {
	var req faqRequest
	if err := utils.DecodeJSON(r.Body, &req); err != nil {
		utils.WriteError(w, http.StatusBadRequest, "invalid request body")
		return
	}
	actorID := middleware.GetUserID(r.Context())

	id, err := h.cms.CreateFAQ(services.FAQInput{
		Question: req.Question, Answer: req.Answer, IsActive: req.IsActive,
	}, actorID)
	if err != nil {
		utils.WriteError(w, http.StatusBadRequest, err.Error())
		return
	}

	faq, _ := h.cms.GetFAQByID(id)
	utils.WriteJSON(w, http.StatusCreated, dto.FromFAQ(*faq))
}

func (h *CMSHandler) FAQUpdate(w http.ResponseWriter, r *http.Request) {
	id, _ := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	var req faqRequest
	if err := utils.DecodeJSON(r.Body, &req); err != nil {
		utils.WriteError(w, http.StatusBadRequest, "invalid request body")
		return
	}
	actorID := middleware.GetUserID(r.Context())

	if err := h.cms.UpdateFAQ(id, services.FAQInput{
		Question: req.Question, Answer: req.Answer, IsActive: req.IsActive,
	}, actorID); err != nil {
		utils.WriteError(w, http.StatusBadRequest, err.Error())
		return
	}

	faq, _ := h.cms.GetFAQByID(id)
	utils.WriteJSON(w, http.StatusOK, dto.FromFAQ(*faq))
}

func (h *CMSHandler) FAQDelete(w http.ResponseWriter, r *http.Request) {
	id, _ := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	if err := h.cms.DeleteFAQ(id); err != nil {
		utils.WriteError(w, http.StatusInternalServerError, "failed to delete faq")
		return
	}
	utils.WriteJSON(w, http.StatusOK, map[string]bool{"success": true})
}

func (h *CMSHandler) FAQUpdateOrder(w http.ResponseWriter, r *http.Request) {
	id, _ := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	var req struct {
		Order int `json:"order"`
	}
	if err := utils.DecodeJSON(r.Body, &req); err != nil {
		utils.WriteError(w, http.StatusBadRequest, "invalid request body")
		return
	}
	actorID := middleware.GetUserID(r.Context())

	if err := h.cms.UpdateFAQOrder(id, req.Order, actorID); err != nil {
		utils.WriteError(w, http.StatusInternalServerError, "failed to update order")
		return
	}
	utils.WriteJSON(w, http.StatusOK, map[string]bool{"success": true})
}

// --- Testimonials ---

func (h *CMSHandler) TestimonialsList(w http.ResponseWriter, r *http.Request) {
	testimonials, err := h.cms.GetAllTestimonials()
	if err != nil {
		utils.WriteError(w, http.StatusInternalServerError, "failed to load testimonials")
		return
	}
	utils.WriteJSON(w, http.StatusOK, dto.FromTestimonials(testimonials))
}

func (h *CMSHandler) TestimonialGet(w http.ResponseWriter, r *http.Request) {
	id, _ := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	testimonial, err := h.cms.GetTestimonialByID(id)
	if err != nil {
		utils.WriteError(w, http.StatusNotFound, "testimonial not found")
		return
	}
	utils.WriteJSON(w, http.StatusOK, dto.FromTestimonial(*testimonial))
}

type testimonialRequest struct {
	Name      string `json:"name"`
	Content   string `json:"content"`
	Rating    int    `json:"rating"`
	AvatarURL string `json:"avatarUrl"`
	IsActive  bool   `json:"isActive"`
}

func clampRating(r int) int {
	if r < 1 {
		return 1
	}
	if r > 5 {
		return 5
	}
	return r
}

func (h *CMSHandler) TestimonialCreate(w http.ResponseWriter, r *http.Request) {
	var req testimonialRequest
	if err := utils.DecodeJSON(r.Body, &req); err != nil {
		utils.WriteError(w, http.StatusBadRequest, "invalid request body")
		return
	}
	actorID := middleware.GetUserID(r.Context())

	id, err := h.cms.CreateTestimonial(services.TestimonialInput{
		Name: req.Name, Content: req.Content, Rating: clampRating(req.Rating),
		AvatarURL: req.AvatarURL, IsActive: req.IsActive,
	}, actorID)
	if err != nil {
		utils.WriteError(w, http.StatusBadRequest, err.Error())
		return
	}

	testimonial, _ := h.cms.GetTestimonialByID(id)
	utils.WriteJSON(w, http.StatusCreated, dto.FromTestimonial(*testimonial))
}

func (h *CMSHandler) TestimonialUpdate(w http.ResponseWriter, r *http.Request) {
	id, _ := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	var req testimonialRequest
	if err := utils.DecodeJSON(r.Body, &req); err != nil {
		utils.WriteError(w, http.StatusBadRequest, "invalid request body")
		return
	}
	actorID := middleware.GetUserID(r.Context())

	if err := h.cms.UpdateTestimonial(id, services.TestimonialInput{
		Name: req.Name, Content: req.Content, Rating: clampRating(req.Rating),
		AvatarURL: req.AvatarURL, IsActive: req.IsActive,
	}, actorID); err != nil {
		utils.WriteError(w, http.StatusBadRequest, err.Error())
		return
	}

	testimonial, _ := h.cms.GetTestimonialByID(id)
	utils.WriteJSON(w, http.StatusOK, dto.FromTestimonial(*testimonial))
}

func (h *CMSHandler) TestimonialDelete(w http.ResponseWriter, r *http.Request) {
	id, _ := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	if err := h.cms.DeleteTestimonial(id); err != nil {
		utils.WriteError(w, http.StatusInternalServerError, "failed to delete testimonial")
		return
	}
	utils.WriteJSON(w, http.StatusOK, map[string]bool{"success": true})
}

func (h *CMSHandler) TestimonialUpdateOrder(w http.ResponseWriter, r *http.Request) {
	id, _ := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	var req struct {
		Order int `json:"order"`
	}
	if err := utils.DecodeJSON(r.Body, &req); err != nil {
		utils.WriteError(w, http.StatusBadRequest, "invalid request body")
		return
	}
	actorID := middleware.GetUserID(r.Context())

	if err := h.cms.UpdateTestimonialOrder(id, req.Order, actorID); err != nil {
		utils.WriteError(w, http.StatusInternalServerError, "failed to update order")
		return
	}
	utils.WriteJSON(w, http.StatusOK, map[string]bool{"success": true})
}
