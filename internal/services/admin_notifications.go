package services

import "database/sql"

// NotificationPrefs is one admin user's alert subscription: which events
// they want to hear about, and through which channels. Phone/WhatsApp/
// Telegram exist as columns already (no schema change needed later) but the
// admin UI keeps them disabled until those delivery paths are actually
// wired up.
type NotificationPrefs struct {
	NotifyNewOrder          bool
	NotifyContactSubmission bool
	ChannelEmail            bool
	ChannelPhone            bool
	ChannelWhatsApp         bool
	ChannelTelegram         bool
}

type AdminNotificationService struct {
	db *sql.DB
}

func NewAdminNotificationService(db *sql.DB) *AdminNotificationService {
	return &AdminNotificationService{db: db}
}

// Get returns a user's notification prefs, or the zero value (everything
// off except the email channel) if they've never been configured.
func (s *AdminNotificationService) Get(userID int64) (NotificationPrefs, error) {
	var p NotificationPrefs
	err := s.db.QueryRow(`
		SELECT notify_new_order, notify_contact_submission, channel_email, channel_phone, channel_whatsapp, channel_telegram
		FROM admin_user_notification_prefs WHERE admin_user_id = ?
	`, userID).Scan(&p.NotifyNewOrder, &p.NotifyContactSubmission, &p.ChannelEmail, &p.ChannelPhone, &p.ChannelWhatsApp, &p.ChannelTelegram)
	if err == sql.ErrNoRows {
		return NotificationPrefs{ChannelEmail: true}, nil
	}
	if err != nil {
		return NotificationPrefs{}, err
	}
	return p, nil
}

// Set upserts a user's notification prefs. Phone/WhatsApp/Telegram are
// persisted as sent even though the admin UI currently keeps those toggles
// disabled — they'll just never be true until that UI restriction is lifted.
func (s *AdminNotificationService) Set(userID int64, p NotificationPrefs, actorID int64) error {
	_, err := s.db.Exec(`
		INSERT INTO admin_user_notification_prefs
			(admin_user_id, notify_new_order, notify_contact_submission, channel_email, channel_phone, channel_whatsapp, channel_telegram, updated_by)
		VALUES (?, ?, ?, ?, ?, ?, ?, ?)
		ON CONFLICT(admin_user_id) DO UPDATE SET
			notify_new_order = excluded.notify_new_order,
			notify_contact_submission = excluded.notify_contact_submission,
			channel_email = excluded.channel_email,
			channel_phone = excluded.channel_phone,
			channel_whatsapp = excluded.channel_whatsapp,
			channel_telegram = excluded.channel_telegram,
			updated_at = datetime('now'),
			updated_by = excluded.updated_by
	`, userID, p.NotifyNewOrder, p.NotifyContactSubmission, p.ChannelEmail, p.ChannelPhone, p.ChannelWhatsApp, p.ChannelTelegram, actorID)
	return err
}

// recipientsFor returns the email address of every active admin user
// subscribed to the given event via the email channel — used by
// NotificationService to fan order/contact alerts out to opted-in admins,
// in addition to the standalone notification_recipients list.
func (s *AdminNotificationService) recipientsFor(event string) []string {
	column := "notify_new_order"
	if event == "contact_submission" {
		column = "notify_contact_submission"
	}
	rows, err := s.db.Query(`
		SELECT u.email
		FROM admin_user_notification_prefs p
		JOIN admin_users u ON u.id = p.admin_user_id
		WHERE p.` + column + ` = 1 AND p.channel_email = 1 AND u.is_active = 1
	`)
	if err != nil {
		return nil
	}
	defer rows.Close()

	var emails []string
	for rows.Next() {
		var email string
		if rows.Scan(&email) == nil {
			emails = append(emails, email)
		}
	}
	return emails
}
