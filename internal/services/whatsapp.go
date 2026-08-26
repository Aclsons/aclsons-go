package services

import (
	"fmt"
	"net/http"
	"net/url"
	"strings"
)

type WhatsAppService struct {
	accountSID string
	authToken  string
	fromNumber string
}

func NewWhatsAppService(accountSID, authToken, fromNumber string) *WhatsAppService {
	return &WhatsAppService{
		accountSID: accountSID,
		authToken:  authToken,
		fromNumber: fromNumber,
	}
}

func (s *WhatsAppService) Enabled() bool {
	return s.accountSID != "" && s.authToken != "" && s.fromNumber != ""
}

// Send sends a WhatsApp message via Twilio API.
func (s *WhatsAppService) Send(to string, message string) error {
	if !s.Enabled() {
		return nil
	}

	apiURL := fmt.Sprintf("https://api.twilio.com/2010-04-01/Accounts/%s/Messages.json", s.accountSID)

	data := url.Values{}
	data.Set("From", "whatsapp:"+s.fromNumber)
	data.Set("To", "whatsapp:"+to)
	data.Set("Body", message)

	req, err := http.NewRequest("POST", apiURL, strings.NewReader(data.Encode()))
	if err != nil {
		return err
	}
	req.SetBasicAuth(s.accountSID, s.authToken)
	req.Header.Set("Content-Type", "application/x-www-form-urlencoded")

	resp, err := http.DefaultClient.Do(req)
	if err != nil {
		return err
	}
	defer resp.Body.Close()

	if resp.StatusCode >= 400 {
		return fmt.Errorf("whatsapp send failed with status %d", resp.StatusCode)
	}

	return nil
}

// SendOrderNotification sends an order notification to the shop owner.
func (s *WhatsAppService) SendOrderNotification(to string, orderNumber string, shopperName string, total string, orderType string) error {
	typeLabel := orderType
	if len(typeLabel) > 0 {
		typeLabel = strings.ToUpper(typeLabel[:1]) + typeLabel[1:]
	}
	message := fmt.Sprintf(
		"*New %s Order* \nOrder: %s\nCustomer: %s\nTotal: %s\n\nView: https://aclsons.com/admin/orders",
		typeLabel, orderNumber, shopperName, total,
	)
	return s.Send(to, message)
}
