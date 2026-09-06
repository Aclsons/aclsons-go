package middleware

import (
	"context"
	"net/http"
	"strconv"

	"github.com/daisonth/aclsons-go/internal/services"
	"github.com/daisonth/aclsons-go/internal/utils"
)

const (
	CustomerIDKey    contextKey = "customerID"
	CustomerEmailKey contextKey = "customerEmail"
)

func GetCustomerID(ctx context.Context) int64 {
	if v, ok := ctx.Value(CustomerIDKey).(int64); ok {
		return v
	}
	return 0
}

func GetCustomerEmail(ctx context.Context) string {
	if v, ok := ctx.Value(CustomerEmailKey).(string); ok {
		return v
	}
	return ""
}

func clearCustomerTokenCookie(w http.ResponseWriter) {
	http.SetCookie(w, &http.Cookie{
		Name:     "customer_token",
		Value:    "",
		Path:     "/",
		MaxAge:   -1,
		HttpOnly: true,
	})
}

// authenticateCustomer runs the cookie->JWT->session validation chain
// shared by RequireCustomerAuth and OptionalCustomerAuth. Returns 0 and a
// nil context value on any failure — callers decide how to react.
func authenticateCustomer(r *http.Request, authSvc *services.CustomerAuthService) (int64, string, bool) {
	cookie, err := r.Cookie("customer_token")
	if err != nil {
		return 0, "", false
	}

	claims, err := authSvc.VerifyJWT(cookie.Value)
	if err != nil {
		return 0, "", false
	}

	valid, err := authSvc.ValidateSession(cookie.Value)
	if err != nil || !valid {
		return 0, "", false
	}

	customerID, _ := strconv.ParseInt(claims.Subject, 10, 64)
	return customerID, claims.Email, true
}

// RequireCustomerAuth mirrors RequireAuth (admin) for storefront customers:
// verify the JWT, check the session is still active, stash context, 401 on
// any failure.
func RequireCustomerAuth(authSvc *services.CustomerAuthService) func(http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			customerID, email, ok := authenticateCustomer(r, authSvc)
			if !ok {
				clearCustomerTokenCookie(w)
				utils.WriteError(w, http.StatusUnauthorized, "unauthorized")
				return
			}

			ctx := context.WithValue(r.Context(), CustomerIDKey, customerID)
			ctx = context.WithValue(ctx, CustomerEmailKey, email)
			next.ServeHTTP(w, r.WithContext(ctx))
		})
	}
}

// OptionalCustomerAuth runs the same verification chain as
// RequireCustomerAuth, but on any failure (no cookie, expired session,
// etc.) it just continues without setting context, instead of failing the
// request. Used only on checkout, so a logged-in shopper's order is
// silently attributed to their account while guests are unaffected.
func OptionalCustomerAuth(authSvc *services.CustomerAuthService) func(http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			customerID, email, ok := authenticateCustomer(r, authSvc)
			if !ok {
				next.ServeHTTP(w, r)
				return
			}

			ctx := context.WithValue(r.Context(), CustomerIDKey, customerID)
			ctx = context.WithValue(ctx, CustomerEmailKey, email)
			next.ServeHTTP(w, r.WithContext(ctx))
		})
	}
}
