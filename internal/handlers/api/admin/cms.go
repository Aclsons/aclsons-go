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

type CMSHandler struct {
	cms   *services.CMSService
	audit *services.AuditService
}

func NewCMSHandler(cms *services.CMSService, audit *services.AuditService) *CMSHandler {
	return &CMSHandler{cms: cms, audit: audit}
}

// Audit-log entity labels for CMS content — none of these have an
// immutable "code" the way products do, so the numeric id stands in as the
// stable identifier, keeping history entries traceable after a rename.

func heroSlideLabel(s models.HeroSlide) string {
	title := "Untitled slide"
	if s.Title.Valid && s.Title.String != "" {
		title = s.Title.String
	}
	return fmt.Sprintf("%s (#%d)", title, s.ID)
}

func faqLabel(f models.FAQ) string {
	return fmt.Sprintf("%s (#%d)", f.Question, f.ID)
}

func testimonialLabel(t models.Testimonial) string {
	return fmt.Sprintf("%s (#%d)", t.Name, t.ID)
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
	Title          string `json:"title"`
	Subtitle       string `json:"subtitle"`
	ImageURL       string `json:"imageUrl"`
	VideoURL       string `json:"videoUrl"`
	MobileVideoURL string `json:"mobileVideoUrl"`
	LinkURL        string `json:"linkUrl"`
	LinkText       string `json:"linkText"`
	IsActive       bool   `json:"isActive"`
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
		VideoURL: req.VideoURL, MobileVideoURL: req.MobileVideoURL, LinkURL: req.LinkURL, LinkText: req.LinkText,
		IsActive: req.IsActive,
	}, actorID)
	if err != nil {
		utils.WriteError(w, http.StatusBadRequest, err.Error())
		return
	}

	slide, _ := h.cms.GetHeroSlideByID(id)
	h.audit.Log("hero_slide", id, heroSlideLabel(*slide), "create", actorID, middleware.GetUserName(r.Context()), nil)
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
	before, _ := h.cms.GetHeroSlideByID(id)

	if err := h.cms.UpdateHeroSlide(id, services.HeroSlideInput{
		Title: req.Title, Subtitle: req.Subtitle, ImageURL: req.ImageURL,
		VideoURL: req.VideoURL, MobileVideoURL: req.MobileVideoURL, LinkURL: req.LinkURL, LinkText: req.LinkText,
		IsActive: req.IsActive,
	}, actorID); err != nil {
		utils.WriteError(w, http.StatusBadRequest, err.Error())
		return
	}

	slide, _ := h.cms.GetHeroSlideByID(id)
	if before != nil && slide != nil {
		changes := h.audit.Diff(*before, *slide)
		h.audit.Log("hero_slide", id, heroSlideLabel(*slide), "update", actorID, middleware.GetUserName(r.Context()), changes)
	}
	utils.WriteJSON(w, http.StatusOK, dto.FromHeroSlide(*slide))
}

func (h *CMSHandler) HeroDelete(w http.ResponseWriter, r *http.Request) {
	id, _ := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	actorID := middleware.GetUserID(r.Context())
	before, _ := h.cms.GetHeroSlideByID(id)

	if err := h.cms.DeleteHeroSlide(id); err != nil {
		utils.WriteError(w, http.StatusInternalServerError, "failed to delete hero slide")
		return
	}
	if before != nil {
		h.audit.Log("hero_slide", id, heroSlideLabel(*before), "delete", actorID, middleware.GetUserName(r.Context()), nil)
	}
	utils.WriteJSON(w, http.StatusOK, map[string]bool{"success": true})
}

// Not audit-logged — pure position changes aren't meaningful history.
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
	h.audit.Log("faq", id, faqLabel(*faq), "create", actorID, middleware.GetUserName(r.Context()), nil)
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
	before, _ := h.cms.GetFAQByID(id)

	if err := h.cms.UpdateFAQ(id, services.FAQInput{
		Question: req.Question, Answer: req.Answer, IsActive: req.IsActive,
	}, actorID); err != nil {
		utils.WriteError(w, http.StatusBadRequest, err.Error())
		return
	}

	faq, _ := h.cms.GetFAQByID(id)
	if before != nil && faq != nil {
		changes := h.audit.Diff(*before, *faq)
		h.audit.Log("faq", id, faqLabel(*faq), "update", actorID, middleware.GetUserName(r.Context()), changes)
	}
	utils.WriteJSON(w, http.StatusOK, dto.FromFAQ(*faq))
}

func (h *CMSHandler) FAQDelete(w http.ResponseWriter, r *http.Request) {
	id, _ := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	actorID := middleware.GetUserID(r.Context())
	before, _ := h.cms.GetFAQByID(id)

	if err := h.cms.DeleteFAQ(id); err != nil {
		utils.WriteError(w, http.StatusInternalServerError, "failed to delete faq")
		return
	}
	if before != nil {
		h.audit.Log("faq", id, faqLabel(*before), "delete", actorID, middleware.GetUserName(r.Context()), nil)
	}
	utils.WriteJSON(w, http.StatusOK, map[string]bool{"success": true})
}

// Not audit-logged — pure position changes aren't meaningful history.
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
	h.audit.Log("testimonial", id, testimonialLabel(*testimonial), "create", actorID, middleware.GetUserName(r.Context()), nil)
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
	before, _ := h.cms.GetTestimonialByID(id)

	if err := h.cms.UpdateTestimonial(id, services.TestimonialInput{
		Name: req.Name, Content: req.Content, Rating: clampRating(req.Rating),
		AvatarURL: req.AvatarURL, IsActive: req.IsActive,
	}, actorID); err != nil {
		utils.WriteError(w, http.StatusBadRequest, err.Error())
		return
	}

	testimonial, _ := h.cms.GetTestimonialByID(id)
	if before != nil && testimonial != nil {
		changes := h.audit.Diff(*before, *testimonial)
		h.audit.Log("testimonial", id, testimonialLabel(*testimonial), "update", actorID, middleware.GetUserName(r.Context()), changes)
	}
	utils.WriteJSON(w, http.StatusOK, dto.FromTestimonial(*testimonial))
}

func (h *CMSHandler) TestimonialDelete(w http.ResponseWriter, r *http.Request) {
	id, _ := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	actorID := middleware.GetUserID(r.Context())
	before, _ := h.cms.GetTestimonialByID(id)

	if err := h.cms.DeleteTestimonial(id); err != nil {
		utils.WriteError(w, http.StatusInternalServerError, "failed to delete testimonial")
		return
	}
	if before != nil {
		h.audit.Log("testimonial", id, testimonialLabel(*before), "delete", actorID, middleware.GetUserName(r.Context()), nil)
	}
	utils.WriteJSON(w, http.StatusOK, map[string]bool{"success": true})
}

// Not audit-logged — pure position changes aren't meaningful history.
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
