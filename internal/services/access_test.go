package services

import (
	"database/sql"
	"errors"
	"testing"

	"github.com/daisonth/aclsons-go/internal/models"
)

func newOTP(t *testing.T) (*CustomerOTPService, *sql.DB, int64) {
	t.Helper()
	db := newTestDB(t)
	c, err := NewCustomerService(db).FindOrCreate("asha@example.com", "9876543210", "Asha")
	if err != nil {
		t.Fatal(err)
	}
	return NewCustomerOTPService(db), db, c.ID
}

func generate(t *testing.T, s *CustomerOTPService, id int64) string {
	t.Helper()
	code, err := s.Generate(id, "asha@example.com", OTPPurposeSignup)
	if err != nil {
		t.Fatal(err)
	}
	return code
}

// wrong returns a code that is never the real one.
func wrong(code string) string {
	last := code[len(code)-1]
	return code[:len(code)-1] + string('0'+(last-'0'+1)%10)
}

func TestCodeWorksOnce(t *testing.T) {
	s, _, id := newOTP(t)
	code := generate(t, s, id)

	if _, err := s.Verify(id, OTPPurposePasswordReset, code); !errors.Is(err, ErrOTPInvalid) {
		t.Errorf("a sign-up code was accepted for a password reset: %v", err)
	}
	if to, err := s.Verify(id, OTPPurposeSignup, code); err != nil || to != "asha@example.com" {
		t.Fatalf("got %q, %v", to, err)
	}
	if _, err := s.Verify(id, OTPPurposeSignup, code); !errors.Is(err, ErrOTPInvalid) {
		t.Errorf("the code worked twice: %v", err)
	}
}

func TestCodeStopsAfterTooManyGuesses(t *testing.T) {
	s, _, id := newOTP(t)
	code := generate(t, s, id)
	for range otpMaxAttempts {
		if _, err := s.Verify(id, OTPPurposeSignup, wrong(code)); !errors.Is(err, ErrOTPInvalid) {
			t.Fatal(err)
		}
	}
	if _, err := s.Verify(id, OTPPurposeSignup, code); !errors.Is(err, ErrOTPTooManyTries) {
		t.Errorf("the right code still worked after %d wrong ones: %v", otpMaxAttempts, err)
	}
}

func TestCodeExpires(t *testing.T) {
	s, db, id := newOTP(t)
	code := generate(t, s, id)
	mustExec(t, db, `UPDATE customer_otp_codes SET expires_at = datetime('now', '-1 second')`)
	if _, err := s.Verify(id, OTPPurposeSignup, code); !errors.Is(err, ErrOTPInvalid) {
		t.Errorf("an expired code was accepted: %v", err)
	}
}

func TestCodeIsNotStoredInPlainText(t *testing.T) {
	s, db, id := newOTP(t)
	code := generate(t, s, id)
	var stored string
	if err := db.QueryRow(`SELECT code_hash FROM customer_otp_codes`).Scan(&stored); err != nil {
		t.Fatal(err)
	}
	if stored == code {
		t.Error("the code itself is in the database")
	}
}

func TestSeedAdmin(t *testing.T) {
	db := newTestDB(t)
	if n := count(t, db, "admin_users"); n != 0 {
		t.Fatalf("the migrations created %d admin(s); only SeedAdmin may do that", n)
	}
	s := NewAuthService(db, "test-secret")
	if err := s.SeedAdmin("owner@example.com", "first-password"); err != nil {
		t.Fatal(err)
	}
	if err := s.SeedAdmin("other@example.com", "second-password"); err != nil {
		t.Fatal(err)
	}

	if _, _, err := s.Login("owner@example.com", "first-password"); err != nil {
		t.Errorf("the first admin can't log in: %v", err)
	}
	if _, _, err := s.Login("owner@example.com", "wrong"); err == nil {
		t.Error("a wrong password was accepted")
	}
	if n := count(t, db, "admin_users"); n != 1 {
		t.Errorf("a second start left %d admins, want 1", n)
	}
}

func TestPermissionsOnlyNarrowARole(t *testing.T) {
	db := newTestDB(t)
	s := NewPermissionService(db)
	addUser := func(email, role string) int64 {
		return mustExec(t, db, `INSERT INTO admin_users (email, name, role, auth_provider) VALUES (?, 'x', ?, 'local')`, email, role)
	}
	owner := addUser("owner@example.com", RoleSuperAdmin)
	admin := addUser("admin@example.com", RoleAdmin)
	editor := addUser("editor@example.com", RoleEditor)

	allowed := func(id int64, role, feature string) bool {
		ok, err := s.IsAllowed(id, role, feature)
		if err != nil {
			t.Fatal(err)
		}
		return ok
	}

	if !allowed(admin, RoleAdmin, FeatureOrders) {
		t.Error("an admin should see orders by default")
	}

	everything := UserPermissions{}
	for _, f := range AllFeatures {
		everything[f] = true
	}
	if err := s.Set(editor, everything, owner); err != nil {
		t.Fatal(err)
	}
	if allowed(editor, RoleEditor, FeatureOrders) {
		t.Error("an editor was given orders, which their role never allows")
	}
	if !allowed(editor, RoleEditor, FeatureCMS) {
		t.Error("an editor lost the page content")
	}

	if err := s.Set(admin, UserPermissions{FeatureProducts: true}, owner); err != nil {
		t.Fatal(err)
	}
	if allowed(admin, RoleAdmin, FeatureOrders) || !allowed(admin, RoleAdmin, FeatureProducts) {
		t.Error("an admin limited to products should see products and nothing else")
	}
}

func TestHistoryListsOnlyWhatChanged(t *testing.T) {
	before := models.Product{ID: 1, Title: "Matta rice", Price: 6250, UpdatedAt: "yesterday"}
	after := before
	after.Price = 6500
	after.PacketSize = sql.NullString{String: "1 kg", Valid: true}
	after.UpdatedAt = "today"

	got := NewAuditService(nil).Diff(before, after)
	if len(got) != 2 {
		t.Fatalf("got %v, want only the price and the packet size", got)
	}
	if c := got["Price"]; c.From != 6250 || c.To != 6500 {
		t.Errorf("price: %+v", c)
	}
	if c := got["Packet Size"]; c.From != nil || c.To != "1 kg" {
		t.Errorf("packet size: %+v", c)
	}
}
