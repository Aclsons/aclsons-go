package utils

import "testing"

func TestRupeesAndPaise(t *testing.T) {
	// Each of these is slightly off as a float, e.g. 19.99*100 = 1998.9999...
	for rupees, paise := range map[float64]int{0: 0, 0.29: 29, 19.99: 1999, 62.5: 6250, 1.15: 115, 1234.56: 123456} {
		if got := RupeesToPaise(rupees); got != paise {
			t.Errorf("RupeesToPaise(%v) = %d, want %d", rupees, got, paise)
		}
	}
	if got := FormatRupeesWithSymbol(6205); got != "₹62.05" {
		t.Errorf("got %q", got)
	}
}

func TestValidPhone(t *testing.T) {
	for phone, want := range map[string]bool{
		"9876543210": true, " 6000000000 ": true,
		"5876543210": false, "987654321": false, "98765432100": false, "98765abc10": false, "": false,
	} {
		if got := ValidPhone(phone); got != want {
			t.Errorf("ValidPhone(%q) = %v", phone, got)
		}
	}
}

func TestValidDeliveryPincode(t *testing.T) {
	for pin, want := range map[string]bool{"682030": true, " 682033 ": true, "682034": false, "": false} {
		if got := ValidDeliveryPincode(pin); got != want {
			t.Errorf("ValidDeliveryPincode(%q) = %v", pin, got)
		}
	}
}

func TestSlugify(t *testing.T) {
	for in, want := range map[string]string{"Rice & Grains": "rice-grains", "  Oil  ": "oil", "Dal (Split)": "dal-split"} {
		if got := Slugify(in); got != want {
			t.Errorf("Slugify(%q) = %q, want %q", in, got, want)
		}
	}
}
