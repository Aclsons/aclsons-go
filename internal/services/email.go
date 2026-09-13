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
	logoURL   string
}

func NewEmailService(apiKey string, adminURL string, logoURL string) *EmailService {
	return &EmailService{
		apiKey:    apiKey,
		fromEmail: "ACL Sons <orders@aclsons.com>",
		adminURL:  adminURL,
		logoURL:   logoURL,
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

// --- Shared branded HTML shell ---
//
// Every notification email is built from the same card-on-gray-canvas shell
// (brand header bar, white content card, muted footer) so a change to the
// look happens once here instead of being copy-pasted per email.

const emailFontStack = `-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif`

const adminEmailFooter = "Automated message from the ACL Sons admin panel."

// emailShell wraps content in a full HTML document (not just a fragment) —
// the explicit charset meta tag matters here since rupee (₹) and multiply
// (×) signs are non-ASCII, and some email clients ignore the transport
// Content-Type header and fall back to guessing the charset from the markup.
//
// The viewport meta tag matters just as much on mobile: without it, phone
// mail apps render the message at a fixed desktop-ish width and scale the
// whole thing down, which combined with the card's overflow:hidden (kept
// for the rounded corners) silently clips anything that doesn't fit —
// exactly what was happening to the price columns before this was added.
// Every width below is percentage/max-width based for the same reason: a
// hard pixel width here would reintroduce that clipping on narrow screens.
//
// The logo has its own white/light backing plate (it's a scanned letterhead
// mark, not a flat cutout), so it sits on a plain white header rather than
// the brand-green bar — a green backing would clash with it. logoURL must
// be an absolute URL: email clients load images from the recipient's inbox,
// with no access to local files or relative paths.
func emailShell(contentHTML, footer, logoURL string) string {
	return fmt.Sprintf(`<!DOCTYPE html>
		<html>
		<head>
			<meta charset="utf-8">
			<meta name="viewport" content="width=device-width, initial-scale=1.0">
			<meta name="color-scheme" content="light">
			<meta name="supported-color-schemes" content="light">
			<style>body{-webkit-text-size-adjust:100%%;text-size-adjust:100%%;}</style>
		</head>
		<body style="margin:0;">
		<div style="background:#f3f4f6;padding:24px 12px;font-family:%s;">
			<div style="max-width:480px;width:100%%;box-sizing:border-box;margin:0 auto;background:#ffffff;border-radius:12px;overflow:hidden;border:1px solid #e5e7eb;">
				<div style="background:#15803d;height:6px;line-height:0;font-size:0;">&nbsp;</div>
				<div style="padding:20px 20px;text-align:center;border-bottom:1px solid #f3f4f6;">
					<img src="%s" width="160" alt="A.C. Lonappan Sons" style="display:inline-block;width:160px;max-width:100%%;height:auto;border:0;">
				</div>
				<div style="padding:28px 20px;">
					%s
				</div>
				<div style="padding:16px 20px;border-top:1px solid #f3f4f6;">
					<p style="margin:0;font-size:12px;color:#9ca3af;">%s</p>
				</div>
			</div>
		</div>
		</body>
		</html>
	`, emailFontStack, logoURL, contentHTML, footer)
}

func emailHeading(text string) string {
	return fmt.Sprintf(`<h1 style="margin:0 0 8px;font-size:19px;font-weight:700;color:#111827;">%s</h1>`, html.EscapeString(text))
}

func emailLead(text string) string {
	return fmt.Sprintf(`<p style="margin:0 0 24px;font-size:14px;line-height:1.6;color:#4b5563;">%s</p>`, text)
}

// emailInfoRow builds one row of a bordered label/value grid. Set mono to
// use a monospace value (order numbers, passwords) and highlight to give it
// a light background chip — used for anything meant to be copy-pasted.
//
// Labels used to be white-space:nowrap, which was fine for short ones
// ("Order", "Total") but let long ones — a product name plus pack size and
// quantity in an order-confirmation email — force the table wider than its
// card. On a narrow phone that pushed the value column (the price) past the
// card's overflow:hidden edge, silently cutting it off instead of wrapping.
// table-layout:fixed on the parent (emailInfoGrid) plus break-word here
// keeps every row inside the card no matter how long the content is.
func emailInfoRow(label, value string, mono, highlight, last bool) string {
	border := "border-bottom:1px solid #e5e7eb;"
	if last {
		border = ""
	}
	valueFont := ""
	if mono {
		valueFont = "font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;"
	}
	valueBg := ""
	if highlight {
		valueBg = "background:#ecfdf5;"
	}
	return fmt.Sprintf(`
		<tr>
			<td style="width:56%%;padding:12px 8px 12px 14px;font-size:13px;color:#6b7280;%s word-break:break-word;overflow-wrap:break-word;">%s</td>
			<td style="width:44%%;padding:12px 14px 12px 8px;font-size:13px;font-weight:600;color:#111827;text-align:right;word-break:break-word;overflow-wrap:break-word;%s %s %s">%s</td>
		</tr>
	`, border, html.EscapeString(label), border, valueFont, valueBg, value)
}

func emailInfoGrid(rows ...string) string {
	return fmt.Sprintf(`
		<div style="border:1px solid #e5e7eb;border-radius:10px;overflow:hidden;margin-bottom:24px;">
			<table style="width:100%%;table-layout:fixed;border-collapse:collapse;">%s</table>
		</div>
	`, joinStrings(rows))
}

func emailButton(href, label string) string {
	return fmt.Sprintf(`
		<a href="%s" style="display:inline-block;background:#15803d;color:#ffffff;font-size:14px;font-weight:600;padding:12px 28px;border-radius:8px;text-decoration:none;">%s</a>
	`, href, html.EscapeString(label))
}

func joinStrings(parts []string) string {
	out := ""
	for _, p := range parts {
		out += p
	}
	return out
}

// SendOrderConfirmation sends an order confirmation email to the shop owner.
func (s *EmailService) SendOrderConfirmation(adminEmail string, orderNumber string, shopperName string, total string, orderType string) error {
	subject := fmt.Sprintf("New %s order: %s", orderType, html.EscapeString(orderNumber))

	content := emailHeading("New order received") +
		emailLead(fmt.Sprintf("A new <strong style=\"color:#111827;\">%s</strong> order just came in.", html.EscapeString(orderType))) +
		emailInfoGrid(
			emailInfoRow("Order", html.EscapeString(orderNumber), true, false, false),
			emailInfoRow("Customer", html.EscapeString(shopperName), false, false, false),
			emailInfoRow("Type", html.EscapeString(orderType), false, false, false),
			emailInfoRow("Total", html.EscapeString(total), false, true, true),
		) +
		emailButton(s.adminURL+"/orders", "View order")

	return s.Send(adminEmail, subject, emailShell(content, adminEmailFooter, s.logoURL))
}

// OrderConfirmationItem is one line of a customer order-confirmation email —
// already-formatted (currency, escaping) so EmailService stays decoupled
// from the models/dto packages, same as every other Send* method here.
type OrderConfirmationItem struct {
	Title      string
	PacketSize string // empty if the product has none
	Quantity   int
	UnitPrice  string // formatted, e.g. "₹150.00"
	LineTotal  string // formatted, e.g. "₹300.00" (UnitPrice × Quantity)
}

// SendCustomerOrderConfirmation emails the shopper themselves a receipt for
// the order they just placed — distinct from SendOrderConfirmation above,
// which alerts the shop/admin side instead.
func (s *EmailService) SendCustomerOrderConfirmation(toEmail, shopperName, orderNumber, orderType string, items []OrderConfirmationItem, subtotal, deliveryFee, total string) error {
	subject := fmt.Sprintf("Order confirmed — %s", orderNumber)

	name := shopperName
	if name == "" {
		name = "there"
	}
	fulfillment := "picked up at our store"
	if orderType == "delivery" {
		fulfillment = "delivered to you"
	}

	itemRows := make([]string, 0, len(items)+3)
	for _, it := range items {
		label := it.Title
		if it.PacketSize != "" {
			label += fmt.Sprintf(" (%s)", it.PacketSize)
		}
		label += fmt.Sprintf(" × %d", it.Quantity)

		value := html.EscapeString(it.LineTotal)
		if it.Quantity > 1 {
			value = fmt.Sprintf(`%s<br/><span style="font-size:11px;font-weight:400;color:#9ca3af;">%s each</span>`,
				html.EscapeString(it.LineTotal), html.EscapeString(it.UnitPrice))
		}
		itemRows = append(itemRows, emailInfoRow(label, value, false, false, false))
	}
	itemRows = append(itemRows,
		emailInfoRow("Subtotal", html.EscapeString(subtotal), false, false, false),
		emailInfoRow("Delivery fee", html.EscapeString(deliveryFee), false, false, false),
		emailInfoRow("Total", html.EscapeString(total), false, true, true),
	)

	content := emailHeading("Thanks for your order!") +
		emailLead(fmt.Sprintf("Hi %s, we've received your order and it'll be ready to be %s soon. Payment is cash on %s.",
			html.EscapeString(name), fulfillment, html.EscapeString(orderType))) +
		emailInfoGrid(
			emailInfoRow("Order number", html.EscapeString(orderNumber), true, true, false),
			emailInfoRow("Type", html.EscapeString(orderType), false, false, true),
		) +
		emailInfoGrid(itemRows...) +
		emailLead("Questions about your order? Just reply to this email and we'll help out.")

	return s.Send(toEmail, subject, emailShell(content, "Thanks for shopping with A.C. Lonappan Sons.", s.logoURL))
}

// SendContactAlert sends a contact form submission alert to the shop owner.
func (s *EmailService) SendContactAlert(adminEmail string, name string, email string, message string) error {
	subject := fmt.Sprintf("Contact form: %s", html.EscapeString(name))

	content := emailHeading("New contact message") +
		emailLead("Someone just submitted the contact form on the storefront.") +
		emailInfoGrid(
			emailInfoRow("Name", html.EscapeString(name), false, false, false),
			emailInfoRow("Email", html.EscapeString(email), false, false, true),
		) +
		fmt.Sprintf(`<div style="margin-top:20px;padding:16px 20px;background:#f9fafb;border-radius:10px;box-sizing:border-box;"><p style="margin:0;font-size:14px;line-height:1.6;color:#374151;word-break:break-word;overflow-wrap:break-word;">%s</p></div>`, html.EscapeString(message))

	return s.Send(adminEmail, subject, emailShell(content, adminEmailFooter, s.logoURL))
}

// SendOTP emails a one-time verification code to a storefront customer.
// purpose selects the heading/lead copy shown around the code.
func (s *EmailService) SendOTP(toEmail, toName, code, purpose string) error {
	var subject, heading, lead string
	switch purpose {
	case OTPPurposeSignup:
		subject = "Verify your email to finish signing up"
		heading = "Verify your email"
		lead = "Enter this code to finish creating your ACL Sons account."
	case OTPPurposePasswordReset:
		subject = "Reset your ACL Sons password"
		heading = "Reset your password"
		lead = "Enter this code to reset your password."
	case OTPPurposeEmailChange:
		subject = "Confirm your new email address"
		heading = "Confirm your new email"
		lead = "Enter this code to confirm this is your new email address."
	default:
		subject = "Your verification code"
		heading = "Verify your email"
		lead = "Enter this code to continue."
	}

	name := toName
	if name == "" {
		name = "there"
	}

	content := emailHeading(heading) +
		emailLead(fmt.Sprintf("Hi %s, %s", html.EscapeString(name), lead)) +
		emailInfoGrid(
			emailInfoRow("Code", code, true, true, true),
		) +
		emailLead("This code expires in 10 minutes. If you didn't request this, you can ignore this email.")

	return s.Send(toEmail, subject, emailShell(content, adminEmailFooter, s.logoURL))
}

// SendAdminInvite emails a newly-invited admin user their temporary password.
func (s *EmailService) SendAdminInvite(toEmail, toName, tempPassword, inviterName, role string) error {
	subject := "You've been invited to the ACL Sons admin panel"

	content := emailHeading("Welcome to ACL Sons Admin") +
		emailLead(fmt.Sprintf("Hi %s, %s has invited you to the admin panel as <strong style=\"color:#111827;\">%s</strong>.",
			html.EscapeString(toName), html.EscapeString(inviterName), html.EscapeString(role))) +
		emailInfoGrid(
			emailInfoRow("Email", html.EscapeString(toEmail), false, false, false),
			emailInfoRow("Temporary password", html.EscapeString(tempPassword), true, true, true),
		) +
		emailLead("You'll be asked to set a new password the first time you sign in.") +
		emailButton(s.adminURL+"/login", "Sign in")

	return s.Send(toEmail, subject, emailShell(content, adminEmailFooter, s.logoURL))
}
