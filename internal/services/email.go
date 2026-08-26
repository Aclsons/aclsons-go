package services

import (
	"bytes"
	"encoding/json"
	"fmt"
	"net/http"
)

type EmailService struct {
	apiKey  string
	fromEmail string
}

func NewEmailService(apiKey string) *EmailService {
	return &EmailService{
		apiKey:    apiKey,
		fromEmail: "ACL Sons <orders@aclsons.com>",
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
	subject := fmt.Sprintf("New %s order: %s", orderType, orderNumber)
	html := fmt.Sprintf(`
		<div style="font-family: sans-serif; max-width: 500px; margin: 0 auto;">
			<h2 style="color: #16a34a;">New Order Received</h2>
			<table style="width: 100%%; border-collapse: collapse;">
				<tr><td style="padding: 8px 0; color: #666;">Order</td><td style="padding: 8px 0; font-weight: bold;">%s</td></tr>
				<tr><td style="padding: 8px 0; color: #666;">Customer</td><td style="padding: 8px 0;">%s</td></tr>
				<tr><td style="padding: 8px 0; color: #666;">Type</td><td style="padding: 8px 0; text-transform: capitalize;">%s</td></tr>
				<tr><td style="padding: 8px 0; color: #666;">Total</td><td style="padding: 8px 0; font-weight: bold; color: #16a34a;">%s</td></tr>
			</table>
			<p style="margin-top: 20px;"><a href="https://aclsons.com/admin/orders" style="background: #16a34a; color: white; padding: 10px 20px; text-decoration: none; border-radius: 6px;">View Order</a></p>
		</div>
	`, orderNumber, shopperName, orderType, total)

	return s.Send(adminEmail, subject, html)
}

// SendContactAlert sends a contact form submission alert to the shop owner.
func (s *EmailService) SendContactAlert(adminEmail string, name string, email string, message string) error {
	subject := fmt.Sprintf("Contact form: %s", name)
	html := fmt.Sprintf(`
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
	`, name, email, message)

	return s.Send(adminEmail, subject, html)
}
