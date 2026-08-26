package services

import (
	"crypto/rand"
	"crypto/sha256"
	"database/sql"
	"encoding/hex"
	"fmt"
	"time"

	"github.com/daisonth/aclsons-go/internal/models"
	"github.com/golang-jwt/jwt/v5"
	"golang.org/x/crypto/bcrypt"
)

type AuthService struct {
	db        *sql.DB
	jwtSecret string
}

func NewAuthService(db *sql.DB, jwtSecret string) *AuthService {
	return &AuthService{
		db:        db,
		jwtSecret: jwtSecret,
	}
}

// --- Password Auth ---

func (s *AuthService) HashPassword(password string) (string, error) {
	hash, err := bcrypt.GenerateFromPassword([]byte(password), 10)
	return string(hash), err
}

func (s *AuthService) VerifyPassword(password, hash string) bool {
	return bcrypt.CompareHashAndPassword([]byte(hash), []byte(password)) == nil
}

func (s *AuthService) Login(email, password string) (*models.AdminUser, string, error) {
	user, err := s.GetUserByEmail(email)
	if err != nil {
		return nil, "", fmt.Errorf("invalid credentials")
	}

	if !user.IsActive {
		return nil, "", fmt.Errorf("account is disabled")
	}

	if !user.PasswordHash.Valid || !s.VerifyPassword(password, user.PasswordHash.String) {
		return nil, "", fmt.Errorf("invalid credentials")
	}

	token, err := s.GenerateJWT(user, false)
	if err != nil {
		return nil, "", err
	}

	s.db.Exec("UPDATE admin_users SET last_login_at = datetime('now') WHERE id = ?", user.ID)

	return user, token, nil
}

// --- JWT ---

type JWTClaims struct {
	Email string `json:"email"`
	Name  string `json:"name"`
	Role  string `json:"role"`
	jwt.RegisteredClaims
}

func (s *AuthService) GenerateJWT(user *models.AdminUser, rememberMe bool) (string, error) {
	// JWT lifetime is long — actual session expiry is controlled by
	// the admin_sessions table (24h inactivity timeout).
	expiry := 30 * 24 * time.Hour
	_ = rememberMe

	claims := JWTClaims{
		Email: user.Email,
		Name:  user.Name,
		Role:  user.Role,
		RegisteredClaims: jwt.RegisteredClaims{
			Subject:   fmt.Sprintf("%d", user.ID),
			IssuedAt:  jwt.NewNumericDate(time.Now()),
			ExpiresAt: jwt.NewNumericDate(time.Now().Add(expiry)),
		},
	}

	token := jwt.NewWithClaims(jwt.SigningMethodHS256, claims)
	return token.SignedString([]byte(s.jwtSecret))
}

func (s *AuthService) VerifyJWT(tokenString string) (*JWTClaims, error) {
	token, err := jwt.ParseWithClaims(tokenString, &JWTClaims{}, func(t *jwt.Token) (any, error) {
		if _, ok := t.Method.(*jwt.SigningMethodHMAC); !ok {
			return nil, fmt.Errorf("unexpected signing method: %v", t.Header["alg"])
		}
		return []byte(s.jwtSecret), nil
	})
	if err != nil {
		return nil, err
	}

	claims, ok := token.Claims.(*JWTClaims)
	if !ok || !token.Valid {
		return nil, fmt.Errorf("invalid token")
	}

	return claims, nil
}

// --- CSRF ---

func (s *AuthService) GenerateCSRFToken() string {
	b := make([]byte, 32)
	rand.Read(b)
	return hex.EncodeToString(b)
}

// --- User Queries ---

func (s *AuthService) GetUserByEmail(email string) (*models.AdminUser, error) {
	var u models.AdminUser
	err := s.db.QueryRow(`
		SELECT id, email, password_hash, name, role, google_id, avatar_url,
		       auth_provider, is_active, last_login_at, created_at, updated_at
		FROM admin_users WHERE email = ?
	`, email).Scan(&u.ID, &u.Email, &u.PasswordHash, &u.Name, &u.Role,
		&u.GoogleID, &u.AvatarURL, &u.AuthProvider, &u.IsActive,
		&u.LastLoginAt, &u.CreatedAt, &u.UpdatedAt)
	if err != nil {
		return nil, err
	}
	return &u, nil
}

func (s *AuthService) GetUserByID(id int64) (*models.AdminUser, error) {
	var u models.AdminUser
	err := s.db.QueryRow(`
		SELECT id, email, password_hash, name, role, google_id, avatar_url,
		       auth_provider, is_active, last_login_at, created_at, updated_at
		FROM admin_users WHERE id = ?
	`, id).Scan(&u.ID, &u.Email, &u.PasswordHash, &u.Name, &u.Role,
		&u.GoogleID, &u.AvatarURL, &u.AuthProvider, &u.IsActive,
		&u.LastLoginAt, &u.CreatedAt, &u.UpdatedAt)
	if err != nil {
		return nil, err
	}
	return &u, nil
}

// --- Session Tracking ---

const sessionTimeout = 24 // hours of inactivity before session expires

func (s *AuthService) CreateSession(userID int64, tokenStr, userAgent, ipAddress string) error {
	hash := sha256.Sum256([]byte(tokenStr))
	tokenHash := hex.EncodeToString(hash[:])

	_, err := s.db.Exec(`
		INSERT INTO admin_sessions (admin_user_id, token_hash, expires_at, user_agent, ip_address)
		VALUES (?, ?, datetime('now', '+24 hours'), ?, ?)
	`, userID, tokenHash, nullString(userAgent), nullString(ipAddress))
	return err
}

// ValidateSession checks if the session is still active (last used within 24h)
// and bumps last_used_at + expires_at on every valid request.
func (s *AuthService) ValidateSession(tokenStr string) (bool, error) {
	hash := sha256.Sum256([]byte(tokenStr))
	tokenHash := hex.EncodeToString(hash[:])

	var id int64
	err := s.db.QueryRow(`
		SELECT id FROM admin_sessions
		WHERE token_hash = ?
		  AND last_used_at > datetime('now', '-24 hours')
	`, tokenHash).Scan(&id)
	if err != nil {
		return false, err
	}

	// Bump activity — slide the window forward
	s.db.Exec(`
		UPDATE admin_sessions
		SET last_used_at = datetime('now'),
		    expires_at = datetime('now', '+24 hours')
		WHERE id = ?
	`, id)

	return true, nil
}

func (s *AuthService) DeleteSession(tokenStr string) error {
	hash := sha256.Sum256([]byte(tokenStr))
	tokenHash := hex.EncodeToString(hash[:])
	_, err := s.db.Exec("DELETE FROM admin_sessions WHERE token_hash = ?", tokenHash)
	return err
}

func (s *AuthService) CleanExpiredSessions() error {
	_, err := s.db.Exec("DELETE FROM admin_sessions WHERE last_used_at < datetime('now', '-24 hours')")
	return err
}
