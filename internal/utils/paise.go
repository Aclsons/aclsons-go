package utils

import (
	"fmt"
	"math"
)

// PaiseToRupees converts paise (integer) to rupees (float).
func PaiseToRupees(paise int) float64 {
	return float64(paise) / 100
}

// RupeesToPaise converts rupees (float) to paise (integer).
func RupeesToPaise(rupees float64) int {
	return int(math.Round(rupees * 100))
}

// FormatRupees formats paise as a rupee display string.
func FormatRupees(paise int) string {
	return fmt.Sprintf("%.2f", PaiseToRupees(paise))
}

// FormatRupeesWithSymbol formats paise as "₹XX.XX".
func FormatRupeesWithSymbol(paise int) string {
	return fmt.Sprintf("₹%.2f", PaiseToRupees(paise))
}
