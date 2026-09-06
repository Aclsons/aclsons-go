package customer

import (
	"net/http"

	"github.com/daisonth/aclsons-go/internal/handlers/api/dto"
	"github.com/daisonth/aclsons-go/internal/middleware"
	"github.com/daisonth/aclsons-go/internal/services"
	"github.com/daisonth/aclsons-go/internal/utils"
)

type AuthHandler struct {
	customerAuth *services.CustomerAuthService
	customers    *services.CustomerService
	otp          *services.CustomerOTPService
	email        *services.EmailService
	audit        *services.AuditService
}

func NewAuthHandler(customerAuth *services.CustomerAuthService, customers *services.CustomerService,
	otp *services.CustomerOTPService, email *services.EmailService, audit *services.AuditService) *AuthHandler {
	return &AuthHandler{customerAuth: customerAuth, customers: customers, otp: otp, email: email, audit: audit}
}

const minPasswordLength = 8

func setCustomerCookie(w http.ResponseWriter, token string) {
	http.SetCookie(w, &http.Cookie{
		Name:     "customer_token",
		Value:    token,
		Path:     "/",
		MaxAge:   30 * 24 * 60 * 60, // 30 days
		HttpOnly: true,
		SameSite: http.SameSiteLaxMode,
	})
}

func clearCustomerCookie(w http.ResponseWriter) {
	http.SetCookie(w, &http.Cookie{
		Name:     "customer_token",
		Value:    "",
		Path:     "/",
		MaxAge:   -1,
		HttpOnly: true,
	})
}

func (h *AuthHandler) loadProfile(customerID int64) (dto.Customer, error) {
	c, err := h.customers.GetByID(customerID)
	if err != nil {
		return dto.Customer{}, err
	}
	ci, err := h.customers.GetContactInfo(customerID)
	if err != nil {
		return dto.Customer{}, err
	}
	return dto.FromCustomer(*c, *ci), nil
}

type signupRequestOTPRequest struct {
	Email string `json:"email"`
}

// SignupRequestOTP handles POST /api/customer/auth/signup/request-otp.
// Finds or creates a shadow customer for the given email (the same
// find-or-create checkout uses, so an email that already ordered as a
// guest is recognized here) and emails a verification code.
func (h *AuthHandler) SignupRequestOTP(w http.ResponseWriter, r *http.Request) {
	var req signupRequestOTPRequest
	if err := utils.DecodeJSON(r.Body, &req); err != nil {
		utils.WriteError(w, http.StatusBadRequest, "invalid request body")
		return
	}
	if !utils.ValidEmail(req.Email) {
		utils.WriteError(w, http.StatusBadRequest, "a valid email is required")
		return
	}

	customer, err := h.customers.FindOrCreate(req.Email, "", "")
	if err != nil {
		utils.WriteError(w, http.StatusInternalServerError, "failed to start signup")
		return
	}
	if customer.Status == services.CustomerStatusActive {
		utils.WriteError(w, http.StatusBadRequest, "an account with this email already exists — please log in instead")
		return
	}

	code, err := h.otp.Generate(customer.ID, req.Email, services.OTPPurposeSignup)
	if err != nil {
		utils.WriteError(w, http.StatusInternalServerError, "failed to generate code")
		return
	}

	go func() {
		if err := h.email.SendOTP(req.Email, "", code, services.OTPPurposeSignup); err != nil {
			// best-effort — the customer can request a fresh code
		}
	}()

	utils.WriteJSON(w, http.StatusOK, map[string]bool{"success": true})
}

type signupVerifyRequest struct {
	Email    string `json:"email"`
	Code     string `json:"code"`
	Password string `json:"password"`
}

// SignupVerify handles POST /api/customer/auth/signup/verify — the step
// that actually claims a shadow account: verify the OTP, then and only
// then attach a password. On success, logs the customer in immediately.
func (h *AuthHandler) SignupVerify(w http.ResponseWriter, r *http.Request) {
	var req signupVerifyRequest
	if err := utils.DecodeJSON(r.Body, &req); err != nil {
		utils.WriteError(w, http.StatusBadRequest, "invalid request body")
		return
	}
	if len(req.Password) < minPasswordLength {
		utils.WriteError(w, http.StatusBadRequest, "password must be at least 8 characters")
		return
	}

	customer, err := h.customers.GetByEmail(req.Email)
	if err != nil {
		utils.WriteError(w, http.StatusBadRequest, "invalid or expired code")
		return
	}

	if _, err := h.otp.Verify(customer.ID, services.OTPPurposeSignup, req.Code); err != nil {
		utils.WriteError(w, http.StatusBadRequest, err.Error())
		return
	}

	hash, err := h.customerAuth.HashPassword(req.Password)
	if err != nil {
		utils.WriteError(w, http.StatusInternalServerError, "failed to set password")
		return
	}
	if err := h.customers.SetPassword(customer.ID, hash); err != nil {
		utils.WriteError(w, http.StatusInternalServerError, "failed to set password")
		return
	}
	h.audit.Log("customer", customer.ID, "Password", "create", 0, req.Email, nil)
	if err := h.customers.MarkEmailVerified(customer.ID); err != nil {
		utils.WriteError(w, http.StatusInternalServerError, "failed to verify email")
		return
	}

	token, err := h.customerAuth.GenerateJWT(customer, req.Email)
	if err != nil {
		utils.WriteError(w, http.StatusInternalServerError, "failed to issue session")
		return
	}
	setCustomerCookie(w, token)
	h.customerAuth.CreateSession(customer.ID, token, r.UserAgent(), r.RemoteAddr)

	profile, err := h.loadProfile(customer.ID)
	if err != nil {
		utils.WriteError(w, http.StatusInternalServerError, "failed to load profile")
		return
	}
	utils.WriteJSON(w, http.StatusOK, map[string]any{"customer": profile})
}

type loginRequest struct {
	Email    string `json:"email"`
	Password string `json:"password"`
}

// Login handles POST /api/customer/auth/login.
func (h *AuthHandler) Login(w http.ResponseWriter, r *http.Request) {
	var req loginRequest
	if err := utils.DecodeJSON(r.Body, &req); err != nil {
		utils.WriteError(w, http.StatusBadRequest, "invalid request body")
		return
	}

	customer, token, err := h.customerAuth.Login(req.Email, req.Password)
	if err == services.ErrAccountNotClaimed {
		utils.WriteError(w, http.StatusUnauthorized, "no account yet — please sign up first")
		return
	}
	if err != nil {
		utils.WriteError(w, http.StatusUnauthorized, "invalid email or password")
		return
	}

	setCustomerCookie(w, token)
	h.customerAuth.CreateSession(customer.ID, token, r.UserAgent(), r.RemoteAddr)

	profile, err := h.loadProfile(customer.ID)
	if err != nil {
		utils.WriteError(w, http.StatusInternalServerError, "failed to load profile")
		return
	}
	utils.WriteJSON(w, http.StatusOK, map[string]any{"customer": profile})
}

// Logout handles POST /api/customer/auth/logout.
func (h *AuthHandler) Logout(w http.ResponseWriter, r *http.Request) {
	if cookie, err := r.Cookie("customer_token"); err == nil {
		h.customerAuth.DeleteSession(cookie.Value)
	}
	clearCustomerCookie(w)
	utils.WriteJSON(w, http.StatusOK, map[string]bool{"success": true})
}

// Me handles GET /api/customer/auth/me.
func (h *AuthHandler) Me(w http.ResponseWriter, r *http.Request) {
	profile, err := h.loadProfile(middleware.GetCustomerID(r.Context()))
	if err != nil {
		utils.WriteError(w, http.StatusUnauthorized, "unauthorized")
		return
	}
	utils.WriteJSON(w, http.StatusOK, map[string]any{"customer": profile})
}

type requestPasswordResetRequest struct {
	Email string `json:"email"`
}

// RequestPasswordReset handles POST /api/customer/auth/password-reset/request.
// Always responds success, whether or not the email is registered — an
// error here would let an attacker enumerate which emails have accounts.
func (h *AuthHandler) RequestPasswordReset(w http.ResponseWriter, r *http.Request) {
	var req requestPasswordResetRequest
	if err := utils.DecodeJSON(r.Body, &req); err != nil {
		utils.WriteError(w, http.StatusBadRequest, "invalid request body")
		return
	}

	if customer, err := h.customers.GetByEmail(req.Email); err == nil && customer.Status == services.CustomerStatusActive {
		if code, err := h.otp.Generate(customer.ID, req.Email, services.OTPPurposePasswordReset); err == nil {
			go func() {
				h.email.SendOTP(req.Email, "", code, services.OTPPurposePasswordReset)
			}()
		}
	}

	utils.WriteJSON(w, http.StatusOK, map[string]bool{"success": true})
}

type confirmPasswordResetRequest struct {
	Email       string `json:"email"`
	Code        string `json:"code"`
	NewPassword string `json:"newPassword"`
}

// ConfirmPasswordReset handles POST /api/customer/auth/password-reset/confirm.
// Invalidates every existing session on success, so a stolen session
// cookie doesn't outlive the reset.
func (h *AuthHandler) ConfirmPasswordReset(w http.ResponseWriter, r *http.Request) {
	var req confirmPasswordResetRequest
	if err := utils.DecodeJSON(r.Body, &req); err != nil {
		utils.WriteError(w, http.StatusBadRequest, "invalid request body")
		return
	}
	if len(req.NewPassword) < minPasswordLength {
		utils.WriteError(w, http.StatusBadRequest, "password must be at least 8 characters")
		return
	}

	customer, err := h.customers.GetByEmail(req.Email)
	if err != nil {
		utils.WriteError(w, http.StatusBadRequest, "invalid or expired code")
		return
	}
	if _, err := h.otp.Verify(customer.ID, services.OTPPurposePasswordReset, req.Code); err != nil {
		utils.WriteError(w, http.StatusBadRequest, "invalid or expired code")
		return
	}

	hash, err := h.customerAuth.HashPassword(req.NewPassword)
	if err != nil {
		utils.WriteError(w, http.StatusInternalServerError, "failed to set password")
		return
	}
	if err := h.customers.SetPassword(customer.ID, hash); err != nil {
		utils.WriteError(w, http.StatusInternalServerError, "failed to set password")
		return
	}
	h.audit.Log("customer", customer.ID, "Password", "update", 0, req.Email, nil)
	h.customerAuth.DeleteAllSessions(customer.ID)

	utils.WriteJSON(w, http.StatusOK, map[string]bool{"success": true})
}

type requestEmailChangeRequest struct {
	NewEmail string `json:"newEmail"`
}

// RequestEmailChange handles POST /api/customer/email-change/request —
// sends the verification code to the NEW email, not the current one, so
// ConfirmEmailChange can read the pending address straight off the OTP
// row instead of trusting a client-submitted value.
func (h *AuthHandler) RequestEmailChange(w http.ResponseWriter, r *http.Request) {
	var req requestEmailChangeRequest
	if err := utils.DecodeJSON(r.Body, &req); err != nil {
		utils.WriteError(w, http.StatusBadRequest, "invalid request body")
		return
	}
	if !utils.ValidEmail(req.NewEmail) {
		utils.WriteError(w, http.StatusBadRequest, "a valid email is required")
		return
	}

	customerID := middleware.GetCustomerID(r.Context())
	inUse, err := h.customers.EmailInUse(req.NewEmail, customerID)
	if err != nil {
		utils.WriteError(w, http.StatusInternalServerError, "failed to check email")
		return
	}
	if inUse {
		utils.WriteError(w, http.StatusBadRequest, "this email is already in use")
		return
	}

	code, err := h.otp.Generate(customerID, req.NewEmail, services.OTPPurposeEmailChange)
	if err != nil {
		utils.WriteError(w, http.StatusInternalServerError, "failed to generate code")
		return
	}
	go func() {
		h.email.SendOTP(req.NewEmail, "", code, services.OTPPurposeEmailChange)
	}()

	utils.WriteJSON(w, http.StatusOK, map[string]bool{"success": true})
}

type confirmEmailChangeRequest struct {
	Code string `json:"code"`
}

// ConfirmEmailChange handles POST /api/customer/email-change/confirm.
func (h *AuthHandler) ConfirmEmailChange(w http.ResponseWriter, r *http.Request) {
	var req confirmEmailChangeRequest
	if err := utils.DecodeJSON(r.Body, &req); err != nil {
		utils.WriteError(w, http.StatusBadRequest, "invalid request body")
		return
	}

	customerID := middleware.GetCustomerID(r.Context())
	newEmail, err := h.otp.Verify(customerID, services.OTPPurposeEmailChange, req.Code)
	if err != nil {
		utils.WriteError(w, http.StatusBadRequest, err.Error())
		return
	}

	oldContact, err := h.customers.GetContactInfo(customerID)
	if err != nil {
		utils.WriteError(w, http.StatusInternalServerError, "failed to load profile")
		return
	}

	if err := h.customers.UpdateEmail(customerID, newEmail); err != nil {
		utils.WriteError(w, http.StatusInternalServerError, "failed to update email")
		return
	}
	h.audit.Log("customer", customerID, "Email", "update", 0, newEmail,
		map[string]services.FieldChange{"Email": {From: oldContact.Email, To: newEmail}})

	profile, err := h.loadProfile(customerID)
	if err != nil {
		utils.WriteError(w, http.StatusInternalServerError, "failed to load profile")
		return
	}
	utils.WriteJSON(w, http.StatusOK, map[string]any{"customer": profile})
}

type updatePhoneRequest struct {
	Phone string `json:"phone"`
}

// UpdatePhone handles PUT /api/customer/phone. No OTP verification in v1
// — see the plan's deferred-phone-OTP scope decision.
func (h *AuthHandler) UpdatePhone(w http.ResponseWriter, r *http.Request) {
	var req updatePhoneRequest
	if err := utils.DecodeJSON(r.Body, &req); err != nil {
		utils.WriteError(w, http.StatusBadRequest, "invalid request body")
		return
	}
	if !utils.ValidPhone(req.Phone) {
		utils.WriteError(w, http.StatusBadRequest, "invalid phone number")
		return
	}

	customerID := middleware.GetCustomerID(r.Context())
	before, err := h.customers.GetContactInfo(customerID)
	if err != nil {
		utils.WriteError(w, http.StatusInternalServerError, "failed to load profile")
		return
	}

	if err := h.customers.UpdatePhone(customerID, req.Phone); err != nil {
		utils.WriteError(w, http.StatusInternalServerError, "failed to update phone")
		return
	}
	var oldPhone any
	if before.Phone.Valid {
		oldPhone = before.Phone.String
	}
	h.audit.Log("customer", customerID, "Phone", "update", 0, before.Email,
		map[string]services.FieldChange{"Phone": {From: oldPhone, To: req.Phone}})

	profile, err := h.loadProfile(customerID)
	if err != nil {
		utils.WriteError(w, http.StatusInternalServerError, "failed to load profile")
		return
	}
	utils.WriteJSON(w, http.StatusOK, map[string]any{"customer": profile})
}

type updateNameRequest struct {
	Name string `json:"name"`
}

// UpdateName handles PUT /api/customer/name. Not a verified identity field
// like email/phone, so no OTP gating — same reasoning as UpdatePhone.
func (h *AuthHandler) UpdateName(w http.ResponseWriter, r *http.Request) {
	var req updateNameRequest
	if err := utils.DecodeJSON(r.Body, &req); err != nil {
		utils.WriteError(w, http.StatusBadRequest, "invalid request body")
		return
	}

	customerID := middleware.GetCustomerID(r.Context())
	beforeCustomer, err := h.customers.GetByID(customerID)
	if err != nil {
		utils.WriteError(w, http.StatusInternalServerError, "failed to load profile")
		return
	}
	contact, err := h.customers.GetContactInfo(customerID)
	if err != nil {
		utils.WriteError(w, http.StatusInternalServerError, "failed to load profile")
		return
	}

	if err := h.customers.UpdateName(customerID, req.Name); err != nil {
		utils.WriteError(w, http.StatusInternalServerError, "failed to update name")
		return
	}
	var oldName any
	if beforeCustomer.Name.Valid {
		oldName = beforeCustomer.Name.String
	}
	h.audit.Log("customer", customerID, "Name", "update", 0, contact.Email,
		map[string]services.FieldChange{"Name": {From: oldName, To: req.Name}})

	profile, err := h.loadProfile(customerID)
	if err != nil {
		utils.WriteError(w, http.StatusInternalServerError, "failed to load profile")
		return
	}
	utils.WriteJSON(w, http.StatusOK, map[string]any{"customer": profile})
}
