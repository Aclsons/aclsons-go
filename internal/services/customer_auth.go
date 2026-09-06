package services

import (
	"crypto/sha256"
	"database/sql"
	"encoding/hex"
	"fmt"
	"time"

	"github.com/daisonth/aclsons-go/internal/models"
	"github.com/golang-jwt/jwt/v5"
	"golang.org/x/crypto/bcrypt"
)

// CustomerAuthService mirrors AuthService's shape for storefront customers.
// It's a separate service (distinct JWT claims struct, distinct sessions
// table, distinct cookie) rather than a generalization of AuthService,
// since customer accounts have no roles/audit-actor semantics and a much
// longer session lifetime is appropriate for a storefront login.
type CustomerAuthService struct {
	db        *sql.DB
	jwtSecret string
}

func NewCustomerAuthService(db *sql.DB, jwtSecret string) *CustomerAuthService {
	return &CustomerAuthService{db: db, jwtSecret: jwtSecret}
}

func (s *CustomerAuthService) HashPassword(password string) (string, error) {
	hash, err := bcrypt.GenerateFromPassword([]byte(password), 10)
	return string(hash), err
}

func (s *CustomerAuthService) VerifyPassword(password, hash string) bool {
	return bcrypt.CompareHashAndPassword([]byte(hash), []byte(password)) == nil
}

// ErrAccountNotClaimed is returned by Login when the email belongs to a
// shadow customer (no password set yet) — the frontend should prompt the
// user to sign up rather than showing a generic "wrong password" error.
var ErrAccountNotClaimed = fmt.Errorf("account not yet claimed")
var ErrInvalidCredentials = fmt.Errorf("invalid credentials")

func (s *CustomerAuthService) Login(email, password string) (*models.Customer, string, error) {
	email = normalizeEmail(email)

	var customerID int64
	err := s.db.QueryRow(`SELECT customer_id FROM contact_info WHERE email = ?`, email).Scan(&customerID)
	if err != nil {
		return nil, "", ErrInvalidCredentials
	}

	customer, err := scanCustomer(s.db.QueryRow("SELECT "+customerColumns+" FROM customers WHERE id = ?", customerID))
	if err != nil {
		return nil, "", ErrInvalidCredentials
	}

	if !customer.IsActive {
		return nil, "", fmt.Errorf("account is disabled")
	}
	if !customer.PasswordHash.Valid {
		return nil, "", ErrAccountNotClaimed
	}
	if !s.VerifyPassword(password, customer.PasswordHash.String) {
		return nil, "", ErrInvalidCredentials
	}

	token, err := s.GenerateJWT(customer, email)
	if err != nil {
		return nil, "", err
	}

	s.db.Exec("UPDATE customers SET last_login_at = datetime('now') WHERE id = ?", customer.ID)

	return customer, token, nil
}

// --- JWT ---

// CustomerJWTClaims is a distinct type from admin JWTClaims (services/auth.go)
// so an admin token can never be parsed as a valid customer session, even
// though both are signed with the same JWT_SECRET.
type CustomerJWTClaims struct {
	Email string `json:"email"`
	jwt.RegisteredClaims
}

const customerJWTExpiry = 30 * 24 * time.Hour

func (s *CustomerAuthService) GenerateJWT(customer *models.Customer, email string) (string, error) {
	claims := CustomerJWTClaims{
		Email: email,
		RegisteredClaims: jwt.RegisteredClaims{
			Subject:   fmt.Sprintf("%d", customer.ID),
			IssuedAt:  jwt.NewNumericDate(time.Now()),
			ExpiresAt: jwt.NewNumericDate(time.Now().Add(customerJWTExpiry)),
		},
	}
	token := jwt.NewWithClaims(jwt.SigningMethodHS256, claims)
	return token.SignedString([]byte(s.jwtSecret))
}

func (s *CustomerAuthService) VerifyJWT(tokenString string) (*CustomerJWTClaims, error) {
	token, err := jwt.ParseWithClaims(tokenString, &CustomerJWTClaims{}, func(t *jwt.Token) (any, error) {
		if _, ok := t.Method.(*jwt.SigningMethodHMAC); !ok {
			return nil, fmt.Errorf("unexpected signing method: %v", t.Header["alg"])
		}
		return []byte(s.jwtSecret), nil
	})
	if err != nil {
		return nil, err
	}

	claims, ok := token.Claims.(*CustomerJWTClaims)
	if !ok || !token.Valid {
		return nil, fmt.Errorf("invalid token")
	}
	return claims, nil
}

// --- Session tracking ---
//
// Mirrors AuthService's admin_sessions sliding window (services/auth.go),
// but with a 30-day window instead of 24h — customers expect a storefront
// login to persist much longer than an admin session.

const customerSessionWindow = "+720 hours" // 30 days

func (s *CustomerAuthService) CreateSession(customerID int64, tokenStr, userAgent, ipAddress string) error {
	hash := sha256.Sum256([]byte(tokenStr))
	tokenHash := hex.EncodeToString(hash[:])

	_, err := s.db.Exec(`
		INSERT INTO customer_sessions (customer_id, token_hash, expires_at, user_agent, ip_address)
		VALUES (?, ?, datetime('now', ?), ?, ?)
	`, customerID, tokenHash, customerSessionWindow, nullString(userAgent), nullString(ipAddress))
	return err
}

func (s *CustomerAuthService) ValidateSession(tokenStr string) (bool, error) {
	hash := sha256.Sum256([]byte(tokenStr))
	tokenHash := hex.EncodeToString(hash[:])

	var id int64
	err := s.db.QueryRow(`
		SELECT id FROM customer_sessions
		WHERE token_hash = ?
		  AND last_used_at > datetime('now', '-720 hours')
	`, tokenHash).Scan(&id)
	if err != nil {
		return false, err
	}

	s.db.Exec(`
		UPDATE customer_sessions
		SET last_used_at = datetime('now'),
		    expires_at = datetime('now', ?)
		WHERE id = ?
	`, customerSessionWindow, id)

	return true, nil
}

func (s *CustomerAuthService) DeleteSession(tokenStr string) error {
	hash := sha256.Sum256([]byte(tokenStr))
	tokenHash := hex.EncodeToString(hash[:])
	_, err := s.db.Exec("DELETE FROM customer_sessions WHERE token_hash = ?", tokenHash)
	return err
}

// DeleteAllSessions invalidates every session for a customer — used after
// a password reset, so a stolen/old session can't outlive the reset.
func (s *CustomerAuthService) DeleteAllSessions(customerID int64) error {
	_, err := s.db.Exec("DELETE FROM customer_sessions WHERE customer_id = ?", customerID)
	return err
}

func (s *CustomerAuthService) CleanExpiredSessions() error {
	_, err := s.db.Exec("DELETE FROM customer_sessions WHERE last_used_at < datetime('now', '-720 hours')")
	return err
}
