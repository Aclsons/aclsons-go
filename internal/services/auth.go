package services

import (
	"crypto/rand"
	"crypto/sha256"
	"database/sql"
	"encoding/hex"
	"fmt"
	"math/big"
	"strings"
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

// --- Roles ---

const (
	RoleSuperAdmin = "super_admin" // full access, incl. user/role management
	RoleAdmin      = "admin"       // products, orders, categories, CMS, contact
	RoleEditor     = "editor"      // CMS content only (hero/faq/testimonials)
)

var validRoles = map[string]bool{
	RoleSuperAdmin: true,
	RoleAdmin:      true,
	RoleEditor:     true,
}

func ValidRole(role string) bool {
	return validRoles[role]
}

// SeedAdmin creates the first super_admin from ADMIN_SEED_EMAIL/PASSWORD
// (see config.Config) if admin_users is completely empty — safe to call on
// every startup. Never touches an existing table, so it can't clobber a
// real admin's credentials or re-seed after the account's been changed.
func (s *AuthService) SeedAdmin(email, password string) error {
	var count int
	if err := s.db.QueryRow(`SELECT COUNT(*) FROM admin_users`).Scan(&count); err != nil {
		return err
	}
	if count > 0 {
		return nil
	}

	hash, err := s.HashPassword(password)
	if err != nil {
		return err
	}
	_, err = s.db.Exec(`
		INSERT INTO admin_users (email, password_hash, name, role, auth_provider)
		VALUES (?, ?, ?, ?, ?)
	`, email, hash, "Admin", RoleSuperAdmin, "local")
	return err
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
	email = strings.TrimSpace(strings.ToLower(email))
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

// SetPassword sets a new password and clears must_reset_password — used both
// for the forced first-login reset and self-service password changes.
func (s *AuthService) SetPassword(userID int64, newPassword string) error {
	if len(newPassword) < 8 {
		return fmt.Errorf("password must be at least 8 characters")
	}
	hash, err := s.HashPassword(newPassword)
	if err != nil {
		return err
	}
	_, err = s.db.Exec("UPDATE admin_users SET password_hash = ?, must_reset_password = 0 WHERE id = ?", hash, userID)
	return err
}

// ChangePassword verifies the current password before setting a new one —
// the self-service "change my password" path (as opposed to the forced
// first-login reset, which skips this check since the temp password IS the
// proof of identity at that point).
func (s *AuthService) ChangePassword(userID int64, currentPassword, newPassword string) error {
	user, err := s.GetUserByID(userID)
	if err != nil {
		return err
	}
	if !user.PasswordHash.Valid || !s.VerifyPassword(currentPassword, user.PasswordHash.String) {
		return fmt.Errorf("current password is incorrect")
	}
	return s.SetPassword(userID, newPassword)
}

// UpdateName lets an admin user change their own display name — set once
// at invite time (see InviteUser) with no self-service edit path until now.
func (s *AuthService) UpdateName(userID int64, name string) error {
	if strings.TrimSpace(name) == "" {
		return fmt.Errorf("name is required")
	}
	_, err := s.db.Exec("UPDATE admin_users SET name = ? WHERE id = ?", name, userID)
	return err
}

// --- Invites ---

const tempPasswordChars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789"

// generateTempPassword returns a 12-char random password using a charset
// with visually-ambiguous characters (0/O, 1/l/I) removed, since it may be
// read off an email and typed by hand.
func generateTempPassword() string {
	const length = 12
	b := make([]byte, length)
	for i := range b {
		n, err := rand.Int(rand.Reader, big.NewInt(int64(len(tempPasswordChars))))
		if err != nil {
			panic(err) // crypto/rand failure is unrecoverable
		}
		b[i] = tempPasswordChars[n.Int64()]
	}
	return string(b)
}

type InviteUserInput struct {
	Email string
	Name  string
	Role  string
}

// InviteUser creates a new admin user with a random temp password and
// must_reset_password set — the caller is responsible for emailing the
// returned plaintext temp password (never logged or stored).
func (s *AuthService) InviteUser(input InviteUserInput, actorID int64) (*models.AdminUser, string, error) {
	if !ValidRole(input.Role) {
		return nil, "", fmt.Errorf("invalid role")
	}
	if existing, _ := s.GetUserByEmail(input.Email); existing != nil {
		return nil, "", fmt.Errorf("a user with this email already exists")
	}

	tempPassword := generateTempPassword()
	hash, err := s.HashPassword(tempPassword)
	if err != nil {
		return nil, "", err
	}

	result, err := s.db.Exec(`
		INSERT INTO admin_users (email, password_hash, name, role, auth_provider, is_active,
		       must_reset_password, invited_by, invited_at)
		VALUES (?, ?, ?, ?, 'local', 1, 1, ?, datetime('now'))
	`, input.Email, hash, input.Name, input.Role, actorID)
	if err != nil {
		return nil, "", err
	}

	id, err := result.LastInsertId()
	if err != nil {
		return nil, "", err
	}

	user, err := s.GetUserByID(id)
	if err != nil {
		return nil, "", err
	}
	return user, tempPassword, nil
}

// --- User management ---

func (s *AuthService) CountActiveSuperAdmins() (int, error) {
	var n int
	err := s.db.QueryRow("SELECT COUNT(*) FROM admin_users WHERE role = ? AND is_active = 1", RoleSuperAdmin).Scan(&n)
	return n, err
}

// UpdateUserRole changes a user's role, refusing to demote the last active
// super_admin (which would lock everyone out of user management).
func (s *AuthService) UpdateUserRole(id int64, newRole string) error {
	if !ValidRole(newRole) {
		return fmt.Errorf("invalid role")
	}
	current, err := s.GetUserByID(id)
	if err != nil {
		return err
	}
	if current.Role == RoleSuperAdmin && newRole != RoleSuperAdmin {
		count, err := s.CountActiveSuperAdmins()
		if err != nil {
			return err
		}
		if count <= 1 {
			return fmt.Errorf("cannot change role: at least one super admin is required")
		}
	}
	_, err = s.db.Exec("UPDATE admin_users SET role = ? WHERE id = ?", newRole, id)
	return err
}

// SetActive activates or deactivates a user, refusing to deactivate the last
// active super_admin.
func (s *AuthService) SetActive(id int64, active bool) error {
	if !active {
		user, err := s.GetUserByID(id)
		if err != nil {
			return err
		}
		if user.Role == RoleSuperAdmin {
			count, err := s.CountActiveSuperAdmins()
			if err != nil {
				return err
			}
			if count <= 1 {
				return fmt.Errorf("cannot deactivate: at least one super admin is required")
			}
		}
	}
	_, err := s.db.Exec("UPDATE admin_users SET is_active = ? WHERE id = ?", boolToInt(active), id)
	return err
}

// --- JWT ---

type JWTClaims struct {
	Email             string `json:"email"`
	Name              string `json:"name"`
	Role              string `json:"role"`
	MustResetPassword bool   `json:"mustResetPassword"`
	jwt.RegisteredClaims
}

func (s *AuthService) GenerateJWT(user *models.AdminUser, rememberMe bool) (string, error) {
	// JWT lifetime is long — actual session expiry is controlled by
	// the admin_sessions table (24h inactivity timeout).
	expiry := 30 * 24 * time.Hour
	_ = rememberMe

	claims := JWTClaims{
		Email:             user.Email,
		Name:              user.Name,
		Role:              user.Role,
		MustResetPassword: user.MustResetPassword,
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

const adminUserColumns = `id, email, password_hash, name, role, google_id, avatar_url,
	auth_provider, is_active, must_reset_password, invited_by, invited_at,
	last_login_at, created_at, updated_at`

type rowScanner interface {
	Scan(dest ...any) error
}

func scanAdminUser(row rowScanner) (*models.AdminUser, error) {
	var u models.AdminUser
	err := row.Scan(&u.ID, &u.Email, &u.PasswordHash, &u.Name, &u.Role,
		&u.GoogleID, &u.AvatarURL, &u.AuthProvider, &u.IsActive, &u.MustResetPassword,
		&u.InvitedBy, &u.InvitedAt, &u.LastLoginAt, &u.CreatedAt, &u.UpdatedAt)
	if err != nil {
		return nil, err
	}
	return &u, nil
}

func (s *AuthService) GetUserByEmail(email string) (*models.AdminUser, error) {
	return scanAdminUser(s.db.QueryRow("SELECT "+adminUserColumns+" FROM admin_users WHERE email = ?", email))
}

func (s *AuthService) GetUserByID(id int64) (*models.AdminUser, error) {
	return scanAdminUser(s.db.QueryRow("SELECT "+adminUserColumns+" FROM admin_users WHERE id = ?", id))
}

func (s *AuthService) ListUsers() ([]models.AdminUser, error) {
	rows, err := s.db.Query("SELECT " + adminUserColumns + " FROM admin_users ORDER BY created_at ASC")
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var users []models.AdminUser
	for rows.Next() {
		u, err := scanAdminUser(rows)
		if err != nil {
			return nil, err
		}
		users = append(users, *u)
	}
	return users, rows.Err()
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
