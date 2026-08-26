package services

import (
	"database/sql"
	"log"
)

type NotificationService struct {
	db       *sql.DB
	email    *EmailService
	whatsapp *WhatsAppService
}

func NewNotificationService(db *sql.DB, email *EmailService, whatsapp *WhatsAppService) *NotificationService {
	return &NotificationService{db: db, email: email, whatsapp: whatsapp}
}

type notificationRecipient struct {
	Name         string
	Email        sql.NullString
	Phone        sql.NullString
	NotifyEmail  bool
	NotifyWA     bool
}

func (s *NotificationService) getRecipients() []notificationRecipient {
	rows, err := s.db.Query(`
		SELECT name, email, phone, notify_email, notify_whatsapp
		FROM notification_recipients
		WHERE is_active = 1
	`)
	if err != nil {
		return nil
	}
	defer rows.Close()

	var recipients []notificationRecipient
	for rows.Next() {
		var r notificationRecipient
		rows.Scan(&r.Name, &r.Email, &r.Phone, &r.NotifyEmail, &r.NotifyWA)
		recipients = append(recipients, r)
	}
	return recipients
}

// NotifyNewOrder sends order notifications asynchronously.
func (s *NotificationService) NotifyNewOrder(orderNumber, shopperName, total, orderType string) {
	go func() {
		recipients := s.getRecipients()
		for _, r := range recipients {
			if r.NotifyEmail && r.Email.Valid && s.email.Enabled() {
				if err := s.email.SendOrderConfirmation(r.Email.String, orderNumber, shopperName, total, orderType); err != nil {
					log.Printf("email notification failed for %s: %v", r.Email.String, err)
				}
			}
			if r.NotifyWA && r.Phone.Valid && s.whatsapp.Enabled() {
				if err := s.whatsapp.SendOrderNotification(r.Phone.String, orderNumber, shopperName, total, orderType); err != nil {
					log.Printf("whatsapp notification failed for %s: %v", r.Phone.String, err)
				}
			}
		}
	}()
}

// NotifyContactForm sends contact form alerts asynchronously.
func (s *NotificationService) NotifyContactForm(name, email, message string) {
	go func() {
		recipients := s.getRecipients()
		for _, r := range recipients {
			if r.NotifyEmail && r.Email.Valid && s.email.Enabled() {
				if err := s.email.SendContactAlert(r.Email.String, name, email, message); err != nil {
					log.Printf("contact email notification failed for %s: %v", r.Email.String, err)
				}
			}
		}
	}()
}
