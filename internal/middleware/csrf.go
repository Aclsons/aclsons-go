package middleware

import (
	"crypto/rand"
	"encoding/hex"
	"net/http"

	"github.com/daisonth/aclsons-go/internal/utils"
)

const csrfCookieName = "csrf_token"
const csrfHeaderName = "X-CSRF-Token"
const csrfFormField = "csrf_token"

// NewCSRF builds the CSRF middleware. domain, when non-empty (e.g.
// ".aclsons.com"), is set as the cookie's Domain attribute so JS on a
// sibling subdomain (the admin SPA) can read a cookie set by the API's own
// subdomain — without it, the cookie is host-only and invisible to
// document.cookie on any other hostname, so the frontend can never echo it
// back and every mutating request fails CSRF validation. Pass "" in local
// dev, where frontends and the API share the bare "localhost" hostname.
func NewCSRF(domain string) func(http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			// Generate CSRF token if not present
			cookie, err := r.Cookie(csrfCookieName)
			if err != nil || cookie.Value == "" {
				token := generateToken()
				http.SetCookie(w, &http.Cookie{
					Name:     csrfCookieName,
					Value:    token,
					Path:     "/",
					Domain:   domain,
					HttpOnly: false, // JS needs to read this
					SameSite: http.SameSiteStrictMode,
				})
				cookie = &http.Cookie{Value: token}
			}

			// Skip validation for safe methods
			if r.Method == "GET" || r.Method == "HEAD" || r.Method == "OPTIONS" {
				next.ServeHTTP(w, r)
				return
			}

			// Validate CSRF token
			submitted := r.Header.Get(csrfHeaderName)
			if submitted == "" {
				submitted = r.FormValue(csrfFormField)
			}

			if submitted == "" || submitted != cookie.Value {
				utils.WriteError(w, http.StatusForbidden, "CSRF token mismatch")
				return
			}

			next.ServeHTTP(w, r)
		})
	}
}

func generateToken() string {
	b := make([]byte, 32)
	rand.Read(b)
	return hex.EncodeToString(b)
}

// GetCSRFToken returns the current CSRF token from the request cookie.
func GetCSRFToken(r *http.Request) string {
	cookie, err := r.Cookie(csrfCookieName)
	if err != nil {
		return ""
	}
	return cookie.Value
}
