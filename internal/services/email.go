package services

import (
	"bytes"
	"encoding/json"
	"fmt"
	"html"
	"net/http"
)

type EmailService struct {
	apiKey    string
	fromEmail string
	adminURL  string
}

func NewEmailService(apiKey string, adminURL string) *EmailService {
	return &EmailService{
		apiKey:    apiKey,
		fromEmail: "ACL Sons <orders@aclsons.com>",
		adminURL:  adminURL,
	}
}

func (s *EmailService) Enabled() bool {
	return s.apiKey != ""
}

type emailPayload struct {
	From    string   `json:"from"`
	To      []string `json:"to"`
	Subject string   `json:"subject"`
	HTML    string   `json:"html"`
}

// Send sends an email via the Resend API.
func (s *EmailService) Send(to string, subject string, html string) error {
	if !s.Enabled() {
		return nil
	}

	payload := emailPayload{
		From:    s.fromEmail,
		To:      []string{to},
		Subject: subject,
		HTML:    html,
	}

	body, err := json.Marshal(payload)
	if err != nil {
		return err
	}

	req, err := http.NewRequest("POST", "https://api.resend.com/emails", bytes.NewReader(body))
	if err != nil {
		return err
	}
	req.Header.Set("Authorization", "Bearer "+s.apiKey)
	req.Header.Set("Content-Type", "application/json")

	resp, err := http.DefaultClient.Do(req)
	if err != nil {
		return err
	}
	defer resp.Body.Close()

	if resp.StatusCode >= 400 {
		return fmt.Errorf("email send failed with status %d", resp.StatusCode)
	}

	return nil
}

// SendOrderConfirmation sends an order confirmation email to the shop owner.
func (s *EmailService) SendOrderConfirmation(adminEmail string, orderNumber string, shopperName string, total string, orderType string) error {
	subject := fmt.Sprintf("New %s order: %s", orderType, html.EscapeString(orderNumber))
	body := fmt.Sprintf(`
		<div style="font-family: sans-serif; max-width: 500px; margin: 0 auto;">
			<h2 style="color: #16a34a;">New Order Received</h2>
			<table style="width: 100%%; border-collapse: collapse;">
				<tr><td style="padding: 8px 0; color: #666;">Order</td><td style="padding: 8px 0; font-weight: bold;">%s</td></tr>
				<tr><td style="padding: 8px 0; color: #666;">Customer</td><td style="padding: 8px 0;">%s</td></tr>
				<tr><td style="padding: 8px 0; color: #666;">Type</td><td style="padding: 8px 0; text-transform: capitalize;">%s</td></tr>
				<tr><td style="padding: 8px 0; color: #666;">Total</td><td style="padding: 8px 0; font-weight: bold; color: #16a34a;">%s</td></tr>
			</table>
			<p style="margin-top: 20px;"><a href="%s/orders" style="background: #16a34a; color: white; padding: 10px 20px; text-decoration: none; border-radius: 6px;">View Order</a></p>
		</div>
	`, html.EscapeString(orderNumber), html.EscapeString(shopperName), html.EscapeString(orderType),
		html.EscapeString(total), s.adminURL)

	return s.Send(adminEmail, subject, body)
}

// SendContactAlert sends a contact form submission alert to the shop owner.
func (s *EmailService) SendContactAlert(adminEmail string, name string, email string, message string) error {
	subject := fmt.Sprintf("Contact form: %s", html.EscapeString(name))
	body := fmt.Sprintf(`
		<div style="font-family: sans-serif; max-width: 500px; margin: 0 auto;">
			<h2 style="color: #16a34a;">New Contact Message</h2>
			<table style="width: 100%%; border-collapse: collapse;">
				<tr><td style="padding: 8px 0; color: #666;">Name</td><td style="padding: 8px 0; font-weight: bold;">%s</td></tr>
				<tr><td style="padding: 8px 0; color: #666;">Email</td><td style="padding: 8px 0;">%s</td></tr>
			</table>
			<div style="margin-top: 16px; padding: 16px; background: #f9fafb; border-radius: 8px;">
				<p style="margin: 0; color: #374151;">%s</p>
			</div>
		</div>
	`, html.EscapeString(name), html.EscapeString(email), html.EscapeString(message))

	return s.Send(adminEmail, subject, body)
}

// SendAdminInvite emails a newly-invited admin user their temporary password.
func (s *EmailService) SendAdminInvite(toEmail, toName, tempPassword, inviterName, role string) error {
	subject := "You've been invited to the ACL Sons admin panel"
	body := fmt.Sprintf(`
		<div style="font-family: sans-serif; max-width: 500px; margin: 0 auto;">
			<h2 style="color: #16a34a;">Welcome to ACL Sons Admin</h2>
			<p style="color: #374151;">Hi %s, %s has invited you to the admin panel as <b>%s</b>.</p>
			<table style="width: 100%%; border-collapse: collapse; margin: 20px 0;">
				<tr><td style="padding: 8px 0; color: #666;">Email</td><td style="padding: 8px 0; font-weight: bold;">%s</td></tr>
				<tr><td style="padding: 8px 0; color: #666;">Temporary password</td><td style="padding: 8px 0; font-weight: bold; font-family: monospace;">%s</td></tr>
			</table>
			<p style="color: #374151;">You'll be asked to set a new password the first time you sign in.</p>
			<p style="margin-top: 20px;"><a href="%s/login" style="background: #16a34a; color: white; padding: 10px 20px; text-decoration: none; border-radius: 6px;">Sign in</a></p>
		</div>
	`, html.EscapeString(toName), html.EscapeString(inviterName), html.EscapeString(role), html.EscapeString(toEmail),
		html.EscapeString(tempPassword), s.adminURL)

	return s.Send(toEmail, subject, body)
}
