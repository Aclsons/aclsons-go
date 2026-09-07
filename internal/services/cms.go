package services

import (
	"database/sql"

	"github.com/daisonth/aclsons-go/internal/models"
)

type CMSService struct {
	db *sql.DB
}

func NewCMSService(db *sql.DB) *CMSService {
	return &CMSService{db: db}
}

// --- Hero Slides ---

func (s *CMSService) GetAllHeroSlides() ([]models.HeroSlide, error) {
	rows, err := s.db.Query(`
		SELECT id, title, subtitle, image_url, video_url, mobile_video_url, link_url, link_text,
		       display_order, is_active, created_at, created_by, updated_at, updated_by
		FROM cms_hero_slides
		ORDER BY display_order ASC
	`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var slides []models.HeroSlide
	for rows.Next() {
		var h models.HeroSlide
		if err := rows.Scan(&h.ID, &h.Title, &h.Subtitle, &h.ImageURL, &h.VideoURL, &h.MobileVideoURL,
			&h.LinkURL, &h.LinkText, &h.DisplayOrder, &h.IsActive,
			&h.CreatedAt, &h.CreatedBy, &h.UpdatedAt, &h.UpdatedBy); err != nil {
			return nil, err
		}
		slides = append(slides, h)
	}
	return slides, rows.Err()
}

func (s *CMSService) GetActiveHeroSlides() ([]models.HeroSlide, error) {
	rows, err := s.db.Query(`
		SELECT id, title, subtitle, image_url, video_url, mobile_video_url, link_url, link_text,
		       display_order, is_active, created_at, created_by, updated_at, updated_by
		FROM cms_hero_slides
		WHERE is_active = 1
		ORDER BY display_order ASC
	`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var slides []models.HeroSlide
	for rows.Next() {
		var h models.HeroSlide
		if err := rows.Scan(&h.ID, &h.Title, &h.Subtitle, &h.ImageURL, &h.VideoURL, &h.MobileVideoURL,
			&h.LinkURL, &h.LinkText, &h.DisplayOrder, &h.IsActive,
			&h.CreatedAt, &h.CreatedBy, &h.UpdatedAt, &h.UpdatedBy); err != nil {
			return nil, err
		}
		slides = append(slides, h)
	}
	return slides, rows.Err()
}

func (s *CMSService) GetHeroSlideByID(id int64) (*models.HeroSlide, error) {
	var h models.HeroSlide
	err := s.db.QueryRow(`
		SELECT id, title, subtitle, image_url, video_url, mobile_video_url, link_url, link_text,
		       display_order, is_active, created_at, created_by, updated_at, updated_by
		FROM cms_hero_slides WHERE id = ?
	`, id).Scan(&h.ID, &h.Title, &h.Subtitle, &h.ImageURL, &h.VideoURL, &h.MobileVideoURL,
		&h.LinkURL, &h.LinkText, &h.DisplayOrder, &h.IsActive,
		&h.CreatedAt, &h.CreatedBy, &h.UpdatedAt, &h.UpdatedBy)
	if err != nil {
		return nil, err
	}
	return &h, nil
}

type HeroSlideInput struct {
	Title          string
	Subtitle       string
	ImageURL       string
	VideoURL       string
	MobileVideoURL string
	LinkURL        string
	LinkText       string
	IsActive       bool
}

func (s *CMSService) CreateHeroSlide(input HeroSlideInput, actorID int64) (int64, error) {
	var maxOrder sql.NullInt64
	s.db.QueryRow("SELECT MAX(display_order) FROM cms_hero_slides").Scan(&maxOrder)
	nextOrder := 0
	if maxOrder.Valid {
		nextOrder = int(maxOrder.Int64) + 1
	}

	result, err := s.db.Exec(`
		INSERT INTO cms_hero_slides (title, subtitle, image_url, video_url, mobile_video_url, link_url, link_text,
		       display_order, is_active, created_by, updated_by)
		VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
	`, nullString(input.Title), nullString(input.Subtitle), nullString(input.ImageURL),
		nullString(input.VideoURL), nullString(input.MobileVideoURL), nullString(input.LinkURL), nullString(input.LinkText),
		nextOrder, boolToInt(input.IsActive), actorID, actorID)
	if err != nil {
		return 0, err
	}
	return result.LastInsertId()
}

func (s *CMSService) UpdateHeroSlide(id int64, input HeroSlideInput, actorID int64) error {
	_, err := s.db.Exec(`
		UPDATE cms_hero_slides SET title = ?, subtitle = ?, image_url = ?, video_url = ?, mobile_video_url = ?,
		       link_url = ?, link_text = ?, is_active = ?, updated_by = ?
		WHERE id = ?
	`, nullString(input.Title), nullString(input.Subtitle), nullString(input.ImageURL),
		nullString(input.VideoURL), nullString(input.MobileVideoURL), nullString(input.LinkURL), nullString(input.LinkText),
		boolToInt(input.IsActive), actorID, id)
	return err
}

func (s *CMSService) DeleteHeroSlide(id int64) error {
	_, err := s.db.Exec("DELETE FROM cms_hero_slides WHERE id = ?", id)
	return err
}

func (s *CMSService) UpdateHeroSlideOrder(id int64, order int, actorID int64) error {
	_, err := s.db.Exec("UPDATE cms_hero_slides SET display_order = ?, updated_by = ? WHERE id = ?",
		order, actorID, id)
	return err
}

// --- FAQ ---

func (s *CMSService) GetAllFAQs() ([]models.FAQ, error) {
	rows, err := s.db.Query(`
		SELECT id, question, answer, display_order, is_active,
		       created_at, created_by, updated_at, updated_by
		FROM cms_faq
		ORDER BY display_order ASC
	`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var faqs []models.FAQ
	for rows.Next() {
		var f models.FAQ
		if err := rows.Scan(&f.ID, &f.Question, &f.Answer, &f.DisplayOrder, &f.IsActive,
			&f.CreatedAt, &f.CreatedBy, &f.UpdatedAt, &f.UpdatedBy); err != nil {
			return nil, err
		}
		faqs = append(faqs, f)
	}
	return faqs, rows.Err()
}

func (s *CMSService) GetActiveFAQs() ([]models.FAQ, error) {
	rows, err := s.db.Query(`
		SELECT id, question, answer, display_order, is_active,
		       created_at, created_by, updated_at, updated_by
		FROM cms_faq
		WHERE is_active = 1
		ORDER BY display_order ASC
	`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var faqs []models.FAQ
	for rows.Next() {
		var f models.FAQ
		if err := rows.Scan(&f.ID, &f.Question, &f.Answer, &f.DisplayOrder, &f.IsActive,
			&f.CreatedAt, &f.CreatedBy, &f.UpdatedAt, &f.UpdatedBy); err != nil {
			return nil, err
		}
		faqs = append(faqs, f)
	}
	return faqs, rows.Err()
}

func (s *CMSService) GetFAQByID(id int64) (*models.FAQ, error) {
	var f models.FAQ
	err := s.db.QueryRow(`
		SELECT id, question, answer, display_order, is_active,
		       created_at, created_by, updated_at, updated_by
		FROM cms_faq WHERE id = ?
	`, id).Scan(&f.ID, &f.Question, &f.Answer, &f.DisplayOrder, &f.IsActive,
		&f.CreatedAt, &f.CreatedBy, &f.UpdatedAt, &f.UpdatedBy)
	if err != nil {
		return nil, err
	}
	return &f, nil
}

type FAQInput struct {
	Question string
	Answer   string
	IsActive bool
}

func (s *CMSService) CreateFAQ(input FAQInput, actorID int64) (int64, error) {
	var maxOrder sql.NullInt64
	s.db.QueryRow("SELECT MAX(display_order) FROM cms_faq").Scan(&maxOrder)
	nextOrder := 0
	if maxOrder.Valid {
		nextOrder = int(maxOrder.Int64) + 1
	}

	result, err := s.db.Exec(`
		INSERT INTO cms_faq (question, answer, display_order, is_active, created_by, updated_by)
		VALUES (?, ?, ?, ?, ?, ?)
	`, input.Question, input.Answer, nextOrder, boolToInt(input.IsActive), actorID, actorID)
	if err != nil {
		return 0, err
	}
	return result.LastInsertId()
}

func (s *CMSService) UpdateFAQ(id int64, input FAQInput, actorID int64) error {
	_, err := s.db.Exec(`
		UPDATE cms_faq SET question = ?, answer = ?, is_active = ?, updated_by = ?
		WHERE id = ?
	`, input.Question, input.Answer, boolToInt(input.IsActive), actorID, id)
	return err
}

func (s *CMSService) DeleteFAQ(id int64) error {
	_, err := s.db.Exec("DELETE FROM cms_faq WHERE id = ?", id)
	return err
}

func (s *CMSService) UpdateFAQOrder(id int64, order int, actorID int64) error {
	_, err := s.db.Exec("UPDATE cms_faq SET display_order = ?, updated_by = ? WHERE id = ?",
		order, actorID, id)
	return err
}

// --- Testimonials ---

func (s *CMSService) GetAllTestimonials() ([]models.Testimonial, error) {
	rows, err := s.db.Query(`
		SELECT id, name, content, rating, avatar_url, is_active, display_order,
		       created_at, created_by, updated_at, updated_by
		FROM cms_testimonials
		ORDER BY display_order ASC
	`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var testimonials []models.Testimonial
	for rows.Next() {
		var t models.Testimonial
		if err := rows.Scan(&t.ID, &t.Name, &t.Content, &t.Rating, &t.AvatarURL,
			&t.IsActive, &t.DisplayOrder,
			&t.CreatedAt, &t.CreatedBy, &t.UpdatedAt, &t.UpdatedBy); err != nil {
			return nil, err
		}
		testimonials = append(testimonials, t)
	}
	return testimonials, rows.Err()
}

func (s *CMSService) GetActiveTestimonials() ([]models.Testimonial, error) {
	rows, err := s.db.Query(`
		SELECT id, name, content, rating, avatar_url, is_active, display_order,
		       created_at, created_by, updated_at, updated_by
		FROM cms_testimonials
		WHERE is_active = 1
		ORDER BY display_order ASC
	`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var testimonials []models.Testimonial
	for rows.Next() {
		var t models.Testimonial
		if err := rows.Scan(&t.ID, &t.Name, &t.Content, &t.Rating, &t.AvatarURL,
			&t.IsActive, &t.DisplayOrder,
			&t.CreatedAt, &t.CreatedBy, &t.UpdatedAt, &t.UpdatedBy); err != nil {
			return nil, err
		}
		testimonials = append(testimonials, t)
	}
	return testimonials, rows.Err()
}

func (s *CMSService) GetTestimonialByID(id int64) (*models.Testimonial, error) {
	var t models.Testimonial
	err := s.db.QueryRow(`
		SELECT id, name, content, rating, avatar_url, is_active, display_order,
		       created_at, created_by, updated_at, updated_by
		FROM cms_testimonials WHERE id = ?
	`, id).Scan(&t.ID, &t.Name, &t.Content, &t.Rating, &t.AvatarURL,
		&t.IsActive, &t.DisplayOrder,
		&t.CreatedAt, &t.CreatedBy, &t.UpdatedAt, &t.UpdatedBy)
	if err != nil {
		return nil, err
	}
	return &t, nil
}

type TestimonialInput struct {
	Name      string
	Content   string
	Rating    int
	AvatarURL string
	IsActive  bool
}

func (s *CMSService) CreateTestimonial(input TestimonialInput, actorID int64) (int64, error) {
	var maxOrder sql.NullInt64
	s.db.QueryRow("SELECT MAX(display_order) FROM cms_testimonials").Scan(&maxOrder)
	nextOrder := 0
	if maxOrder.Valid {
		nextOrder = int(maxOrder.Int64) + 1
	}

	result, err := s.db.Exec(`
		INSERT INTO cms_testimonials (name, content, rating, avatar_url, is_active, display_order,
		       created_by, updated_by)
		VALUES (?, ?, ?, ?, ?, ?, ?, ?)
	`, input.Name, nullString(input.Content), input.Rating, nullString(input.AvatarURL),
		boolToInt(input.IsActive), nextOrder, actorID, actorID)
	if err != nil {
		return 0, err
	}
	return result.LastInsertId()
}

func (s *CMSService) UpdateTestimonial(id int64, input TestimonialInput, actorID int64) error {
	_, err := s.db.Exec(`
		UPDATE cms_testimonials SET name = ?, content = ?, rating = ?, avatar_url = ?,
		       is_active = ?, updated_by = ?
		WHERE id = ?
	`, input.Name, nullString(input.Content), input.Rating, nullString(input.AvatarURL),
		boolToInt(input.IsActive), actorID, id)
	return err
}

func (s *CMSService) DeleteTestimonial(id int64) error {
	_, err := s.db.Exec("DELETE FROM cms_testimonials WHERE id = ?", id)
	return err
}

func (s *CMSService) UpdateTestimonialOrder(id int64, order int, actorID int64) error {
	_, err := s.db.Exec("UPDATE cms_testimonials SET display_order = ?, updated_by = ? WHERE id = ?",
		order, actorID, id)
	return err
}
