package utils

import (
	"regexp"
	"strings"
)

var phoneRegex = regexp.MustCompile(`^[6-9]\d{9}$`)

// ValidPhone checks if phone is a valid 10-digit Indian mobile number.
func ValidPhone(phone string) bool {
	return phoneRegex.MatchString(strings.TrimSpace(phone))
}

var emailRegex = regexp.MustCompile(`^[^\s@]+@[^\s@]+\.[^\s@]+$`)

// ValidEmail checks for a plausible email shape (not exhaustive RFC 5322
// validation, same pragmatic style as ValidPhone).
func ValidEmail(email string) bool {
	return emailRegex.MatchString(strings.TrimSpace(email))
}

// ValidDeliveryPincode checks if pincode is in the allowed delivery area (Kochi).
func ValidDeliveryPincode(pincode string) bool {
	allowed := map[string]bool{
		"682030": true,
		"682031": true,
		"682032": true,
		"682033": true,
	}
	return allowed[strings.TrimSpace(pincode)]
}

// DeliveryFeePaise is the fixed delivery fee in paise (Rs.50).
const DeliveryFeePaise = 5000
