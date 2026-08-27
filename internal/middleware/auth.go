package middleware

import (
	"context"
	"net/http"
	"slices"
	"strconv"

	"github.com/daisonth/aclsons-go/internal/services"
	"github.com/daisonth/aclsons-go/internal/utils"
)

type contextKey string

const (
	UserIDKey            contextKey = "userID"
	UserEmailKey         contextKey = "userEmail"
	UserNameKey          contextKey = "userName"
	UserRoleKey          contextKey = "userRole"
	MustResetPasswordKey contextKey = "mustResetPassword"
)

func GetUserID(ctx context.Context) int64 {
	if v, ok := ctx.Value(UserIDKey).(int64); ok {
		return v
	}
	return 0
}

func GetUserEmail(ctx context.Context) string {
	if v, ok := ctx.Value(UserEmailKey).(string); ok {
		return v
	}
	return ""
}

func GetUserName(ctx context.Context) string {
	if v, ok := ctx.Value(UserNameKey).(string); ok {
		return v
	}
	return ""
}

func GetUserRole(ctx context.Context) string {
	if v, ok := ctx.Value(UserRoleKey).(string); ok {
		return v
	}
	return ""
}

func GetMustResetPassword(ctx context.Context) bool {
	if v, ok := ctx.Value(MustResetPasswordKey).(bool); ok {
		return v
	}
	return false
}

func clearTokenCookie(w http.ResponseWriter) {
	http.SetCookie(w, &http.Cookie{
		Name:     "token",
		Value:    "",
		Path:     "/",
		MaxAge:   -1,
		HttpOnly: true,
	})
}

// RequireAuth verifies the JWT, then checks the session is still active
// in the DB (24h inactivity timeout). Each valid request bumps the session.
// Failures return a 401 JSON response — the frontend SPA handles the redirect.
func RequireAuth(authSvc *services.AuthService) func(http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			cookie, err := r.Cookie("token")
			if err != nil {
				utils.WriteError(w, http.StatusUnauthorized, "unauthorized")
				return
			}

			// Verify JWT signature and expiry
			claims, err := authSvc.VerifyJWT(cookie.Value)
			if err != nil {
				clearTokenCookie(w)
				utils.WriteError(w, http.StatusUnauthorized, "unauthorized")
				return
			}

			// Check session is active in DB (24h inactivity window)
			valid, err := authSvc.ValidateSession(cookie.Value)
			if err != nil || !valid {
				// Session expired due to inactivity — clean up
				authSvc.DeleteSession(cookie.Value)
				clearTokenCookie(w)
				utils.WriteError(w, http.StatusUnauthorized, "unauthorized")
				return
			}

			userID, _ := strconv.ParseInt(claims.Subject, 10, 64)

			ctx := context.WithValue(r.Context(), UserIDKey, userID)
			ctx = context.WithValue(ctx, UserEmailKey, claims.Email)
			ctx = context.WithValue(ctx, UserNameKey, claims.Name)
			ctx = context.WithValue(ctx, UserRoleKey, claims.Role)
			ctx = context.WithValue(ctx, MustResetPasswordKey, claims.MustResetPassword)

			next.ServeHTTP(w, r.WithContext(ctx))
		})
	}
}

// RequirePasswordSet blocks access to the main app until a user with a
// pending forced password reset (freshly invited, or admin-triggered reset)
// completes it. Mount this only on routes the app shouldn't allow until then
// — never on /auth/me, /auth/logout, or the password-set endpoint itself.
func RequirePasswordSet(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if GetMustResetPassword(r.Context()) {
			utils.WriteError(w, http.StatusForbidden, "password_reset_required")
			return
		}
		next.ServeHTTP(w, r)
	})
}

// RequireRole restricts a route to the given roles. Mount after RequireAuth
// (and typically after RequirePasswordSet). Unauthorized requests get a 403,
// distinct from RequireAuth's 401, so the frontend can tell "not logged in"
// from "logged in but not allowed here" apart.
func RequireRole(roles ...string) func(http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			if !slices.Contains(roles, GetUserRole(r.Context())) {
				utils.WriteError(w, http.StatusForbidden, "forbidden")
				return
			}
			next.ServeHTTP(w, r)
		})
	}
}
