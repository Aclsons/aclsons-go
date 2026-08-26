package services

import (
	"database/sql"

	"github.com/daisonth/aclsons-go/internal/models"
)

type ContactService struct {
	db *sql.DB
}

func NewContactService(db *sql.DB) *ContactService {
	return &ContactService{db: db}
}

type CreateContactInput struct {
	Name    string
	Email   string
	Phone   string
	Message string
}

func (s *ContactService) Create(input CreateContactInput) (int64, error) {
	result, err := s.db.Exec(`
		INSERT INTO contact_submissions (name, email, phone, message)
		VALUES (?, ?, ?, ?)
	`, input.Name, nullString(input.Email), nullString(input.Phone), input.Message)
	if err != nil {
		return 0, err
	}
	return result.LastInsertId()
}

func (s *ContactService) List() ([]models.ContactSubmission, error) {
	rows, err := s.db.Query(`
		SELECT id, name, email, phone, message, is_read, created_at
		FROM contact_submissions
		ORDER BY created_at DESC
	`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var submissions []models.ContactSubmission
	for rows.Next() {
		var c models.ContactSubmission
		if err := rows.Scan(&c.ID, &c.Name, &c.Email, &c.Phone, &c.Message,
			&c.IsRead, &c.CreatedAt); err != nil {
			return nil, err
		}
		submissions = append(submissions, c)
	}
	return submissions, rows.Err()
}

func (s *ContactService) MarkRead(id int64) error {
	_, err := s.db.Exec("UPDATE contact_submissions SET is_read = 1 WHERE id = ?", id)
	return err
}
