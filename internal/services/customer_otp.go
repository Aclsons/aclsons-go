package services

import (
	"crypto/rand"
	"crypto/sha256"
	"database/sql"
	"encoding/hex"
	"fmt"
	"math/big"
	"time"
)

const (
	OTPPurposeSignup        = "signup"
	OTPPurposePasswordReset = "password_reset"
	OTPPurposeEmailChange   = "email_change"
)

const (
	otpExpiry      = 10 * time.Minute
	otpMaxAttempts = 5
)

var (
	ErrOTPInvalid      = fmt.Errorf("invalid or expired code")
	ErrOTPTooManyTries = fmt.Errorf("too many attempts, request a new code")
)

type CustomerOTPService struct {
	db *sql.DB
}

func NewCustomerOTPService(db *sql.DB) *CustomerOTPService {
	return &CustomerOTPService{db: db}
}

func hashOTP(code string) string {
	sum := sha256.Sum256([]byte(code))
	return hex.EncodeToString(sum[:])
}

func generateOTPCode() (string, error) {
	n, err := rand.Int(rand.Reader, big.NewInt(1000000))
	if err != nil {
		return "", err
	}
	return fmt.Sprintf("%06d", n.Int64()), nil
}

// Generate invalidates any prior unconsumed code for (customerID, purpose)
// — only the most recently issued code is ever valid — then creates and
// returns a fresh one. The plaintext code is never persisted; only its
// SHA-256 hash is stored, mirroring how session tokens are hashed.
func (s *CustomerOTPService) Generate(customerID int64, destination, purpose string) (string, error) {
	if _, err := s.db.Exec(`
		UPDATE customer_otp_codes SET consumed_at = datetime('now')
		WHERE customer_id = ? AND purpose = ? AND consumed_at IS NULL
	`, customerID, purpose); err != nil {
		return "", err
	}

	code, err := generateOTPCode()
	if err != nil {
		return "", err
	}

	_, err = s.db.Exec(`
		INSERT INTO customer_otp_codes (customer_id, purpose, destination, code_hash, expires_at)
		VALUES (?, ?, ?, ?, datetime('now', '+10 minutes'))
	`, customerID, purpose, destination, hashOTP(code))
	if err != nil {
		return "", err
	}

	return code, nil
}

// Verify checks code against the latest unconsumed, unexpired code for
// (customerID, purpose). On success it returns the destination the code
// was issued for (the pending new email, for email_change) and marks the
// code consumed. On a wrong code it increments the attempt counter; after
// otpMaxAttempts the code is dead regardless of expiry, forcing a fresh
// request.
func (s *CustomerOTPService) Verify(customerID int64, purpose, code string) (string, error) {
	var id int64
	var destination, codeHash string
	var attemptCount int
	err := s.db.QueryRow(`
		SELECT id, destination, code_hash, attempt_count
		FROM customer_otp_codes
		WHERE customer_id = ? AND purpose = ? AND consumed_at IS NULL AND expires_at > datetime('now')
		ORDER BY id DESC LIMIT 1
	`, customerID, purpose).Scan(&id, &destination, &codeHash, &attemptCount)
	if err == sql.ErrNoRows {
		return "", ErrOTPInvalid
	}
	if err != nil {
		return "", err
	}

	if attemptCount >= otpMaxAttempts {
		return "", ErrOTPTooManyTries
	}

	if hashOTP(code) != codeHash {
		s.db.Exec(`UPDATE customer_otp_codes SET attempt_count = attempt_count + 1 WHERE id = ?`, id)
		return "", ErrOTPInvalid
	}

	if _, err := s.db.Exec(`UPDATE customer_otp_codes SET consumed_at = datetime('now') WHERE id = ?`, id); err != nil {
		return "", err
	}

	return destination, nil
}
