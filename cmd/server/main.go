package main

import (
	"fmt"
	"log"
	"net/http"
	"os"
	"path/filepath"
	"time"

	"github.com/daisonth/aclsons-go/internal/assets"
	"github.com/daisonth/aclsons-go/internal/config"
	"github.com/daisonth/aclsons-go/internal/database"
	apiAdmin "github.com/daisonth/aclsons-go/internal/handlers/api/admin"
	apiCustomer "github.com/daisonth/aclsons-go/internal/handlers/api/customer"
	apiPublic "github.com/daisonth/aclsons-go/internal/handlers/api/public"
	"github.com/daisonth/aclsons-go/internal/middleware"
	"github.com/daisonth/aclsons-go/internal/services"
	"github.com/daisonth/aclsons-go/internal/utils"
	"github.com/go-chi/chi/v5"
	chiMiddleware "github.com/go-chi/chi/v5/middleware"
	"github.com/go-chi/cors"
	"github.com/go-chi/httprate"
)

func main() {
	cfg := config.Load()

	// Open database
	db, err := database.Open(cfg.DatabasePath)
	if err != nil {
		log.Fatalf("failed to open database: %v", err)
	}
	defer db.Close()

	// Run migrations
	migrationsDir := "migrations"
	if _, err := os.Stat(migrationsDir); os.IsNotExist(err) {
		execPath, _ := os.Executable()
		migrationsDir = filepath.Join(filepath.Dir(execPath), "migrations")
	}
	if err := database.Migrate(db, migrationsDir); err != nil {
		log.Fatalf("failed to run migrations: %v", err)
	}

	// Ensure upload directories exist
	uploadDirs := []string{
		filepath.Join(cfg.UploadDir, "products"),
		filepath.Join(cfg.UploadDir, "hero-images"),
		filepath.Join(cfg.UploadDir, "videos", "hero"),
		filepath.Join(cfg.UploadDir, "avatars"),
		filepath.Join(cfg.UploadDir, "categories"),
	}
	for _, dir := range uploadDirs {
		os.MkdirAll(dir, 0755)
	}

	// Services
	productSvc := services.NewProductService(db)
	categorySvc := services.NewCategoryService(db)
	customerSvc := services.NewCustomerService(db)
	addressSvc := services.NewAddressService(db)
	cartSvc := services.NewCartService(db)
	orderSvc := services.NewOrderService(db, customerSvc, addressSvc)
	cmsSvc := services.NewCMSService(db)
	contactSvc := services.NewContactService(db)
	dashboardSvc := services.NewDashboardService(db)
	authSvc := services.NewAuthService(db, cfg.JWTSecret)
	if err := authSvc.SeedAdmin(cfg.AdminSeedEmail, cfg.AdminSeedPassword); err != nil {
		log.Fatalf("failed to seed admin user: %v", err)
	}
	customerAuthSvc := services.NewCustomerAuthService(db, cfg.JWTSecret)
	customerOTPSvc := services.NewCustomerOTPService(db)
	emailSvc := services.NewEmailService(cfg.ResendAPIKey, cfg.AdminURL, cfg.BaseURL+"/static/logo.png")
	whatsappSvc := services.NewWhatsAppService(cfg.TwilioAccountSID, cfg.TwilioAuthToken, cfg.TwilioWhatsAppFrom)
	adminNotifSvc := services.NewAdminNotificationService(db)
	notificationSvc := services.NewNotificationService(db, emailSvc, whatsappSvc, adminNotifSvc)
	uploadSvc := services.NewUploadService(cfg.UploadDir)
	auditSvc := services.NewAuditService(db)
	permSvc := services.NewPermissionService(db)

	// Public API handlers
	homeH := apiPublic.NewHomeHandler(productSvc, categorySvc, cmsSvc)
	publicProductsH := apiPublic.NewProductsHandler(productSvc, categorySvc)
	publicCategoriesH := apiPublic.NewCategoriesHandler(categorySvc)
	checkoutH := apiPublic.NewCheckoutHandler(orderSvc, notificationSvc)
	publicContactH := apiPublic.NewContactHandler(contactSvc, notificationSvc)
	catalogH := apiPublic.NewCatalogHandler(productSvc, cfg.BaseURL)

	// Customer API handlers
	customerAuthH := apiCustomer.NewAuthHandler(customerAuthSvc, customerSvc, customerOTPSvc, emailSvc, auditSvc)
	customerAddressH := apiCustomer.NewAddressHandler(addressSvc, customerSvc, auditSvc)
	customerOrdersH := apiCustomer.NewOrdersHandler(orderSvc)
	customerCartH := apiCustomer.NewCartHandler(cartSvc)

	// Admin API handlers
	authH := apiAdmin.NewAuthHandler(authSvc, permSvc)
	dashboardH := apiAdmin.NewDashboardHandler(dashboardSvc)
	adminProductsH := apiAdmin.NewProductsHandler(productSvc, categorySvc, auditSvc)
	adminOrdersH := apiAdmin.NewOrdersHandler(orderSvc, auditSvc)
	adminCustomersH := apiAdmin.NewCustomersHandler(customerSvc, orderSvc, cartSvc, addressSvc)
	adminCategoriesH := apiAdmin.NewCategoriesHandler(categorySvc, auditSvc)
	adminCMSH := apiAdmin.NewCMSHandler(cmsSvc, auditSvc)
	adminContactH := apiAdmin.NewContactHandler(contactSvc)
	uploadH := apiAdmin.NewUploadHandler(uploadSvc)
	usersH := apiAdmin.NewUsersHandler(authSvc, emailSvc, auditSvc, permSvc, adminNotifSvc)
	auditH := apiAdmin.NewAuditHandler(auditSvc)

	// Router
	r := chi.NewRouter()
	r.Use(chiMiddleware.Logger)
	r.Use(chiMiddleware.Recoverer)
	r.Use(chiMiddleware.RealIP)
	r.Use(middleware.SecurityHeaders)
	r.Use(middleware.Gzip)
	r.Use(cors.Handler(cors.Options{
		AllowedOrigins:   cfg.CORSAllowedOrigins,
		AllowedMethods:   []string{"GET", "POST", "PUT", "DELETE", "OPTIONS"},
		AllowedHeaders:   []string{"Content-Type", "X-CSRF-Token"},
		AllowCredentials: true,
		MaxAge:           300,
	}))

	// 404
	r.NotFound(func(w http.ResponseWriter, r *http.Request) {
		utils.WriteError(w, http.StatusNotFound, "not found")
	})

	// Health
	r.Get("/health", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "text/plain")
		w.Write([]byte("ok"))
	})

	// Uploaded files (product/hero/category/avatar images) — served from local disk
	fileServer(r, "/uploads", http.Dir(cfg.UploadDir))

	// Static assets embedded in the binary (e.g. the logo used in emails)
	fileServer(r, "/static", http.FS(assets.Files))

	// Public API
	r.Route("/api", func(r chi.Router) {
		r.Get("/home", homeH.ServeHTTP)
		r.Get("/products", publicProductsH.List)
		r.Get("/products/{id}", publicProductsH.Get)
		r.Get("/categories", publicCategoriesH.List)
		r.With(middleware.OptionalCustomerAuth(customerAuthSvc)).Post("/checkout", checkoutH.Submit)
		r.Post("/contact", publicContactH.Submit)

		// Full, unpaginated product catalog for external integrations
		// (e.g. AI agents/LLM tools fetching it directly server-side) —
		// separate from /products (which is what the storefront itself
		// uses). No CORS considerations here: CORS only governs
		// browser-JS callers, and these are server-to-server fetches, so
		// the standard credentialed CORS policy above (scoped to our own
		// frontend origins) has no bearing on them either way. Public and
		// unauthenticated by design, so it's rate-limited instead — 1
		// request per 3 seconds per client IP, to keep it from being
		// scraped/hammered; RealIP (registered globally above) resolves the
		// real client IP behind Caddy's reverse proxy for the rate limiter's key.
		r.With(httprate.Limit(
			1, 3*time.Second,
			httprate.WithKeyFuncs(httprate.KeyByIP),
			httprate.WithLimitHandler(func(w http.ResponseWriter, r *http.Request) {
				utils.WriteError(w, http.StatusTooManyRequests, "rate limit exceeded — max 1 request per 3 seconds")
			}),
		)).Get("/catalog", catalogH.List)

		// Customer API — storefront accounts (login/signup/addresses/order
		// history). CSRF is only applied inside the already-authenticated
		// group, mirroring admin's pattern (see /admin/auth/login below):
		// applying it to the public pre-auth routes would reject a
		// visitor's very first request, since the CSRF cookie is minted
		// and validated in the same round-trip.
		r.Route("/customer", func(r chi.Router) {
			r.Post("/auth/signup/request-otp", customerAuthH.SignupRequestOTP)
			r.Post("/auth/signup/verify", customerAuthH.SignupVerify)
			r.Post("/auth/login", customerAuthH.Login)
			r.Post("/auth/password-reset/request", customerAuthH.RequestPasswordReset)
			r.Post("/auth/password-reset/confirm", customerAuthH.ConfirmPasswordReset)

			r.Group(func(r chi.Router) {
				r.Use(middleware.RequireCustomerAuth(customerAuthSvc))
				r.Use(middleware.NewCSRF(cfg.CookieDomain))

				r.Post("/auth/logout", customerAuthH.Logout)
				r.Get("/auth/me", customerAuthH.Me)
				r.Post("/email-change/request", customerAuthH.RequestEmailChange)
				r.Post("/email-change/confirm", customerAuthH.ConfirmEmailChange)
				r.Put("/phone", customerAuthH.UpdatePhone)
				r.Put("/name", customerAuthH.UpdateName)

				r.Get("/addresses", customerAddressH.List)
				r.Post("/addresses", customerAddressH.Create)
				r.Put("/addresses/{id}", customerAddressH.Update)
				r.Delete("/addresses/{id}", customerAddressH.Delete)
				r.Post("/addresses/{id}/default", customerAddressH.SetDefault)

				r.Get("/orders", customerOrdersH.List)
				r.Get("/orders/{orderNumber}", customerOrdersH.Get)

				r.Put("/cart", customerCartH.Sync)
			})
		})

		// Admin API
		r.Route("/admin", func(r chi.Router) {
			r.Post("/auth/login", authH.Login)

			r.Group(func(r chi.Router) {
				r.Use(middleware.RequireAuth(authSvc))
				r.Use(middleware.NewCSRF(cfg.CookieDomain))

				// Always available once logged in, even mid password-reset
				r.Post("/auth/logout", authH.Logout)
				r.Get("/auth/me", authH.Me)
				r.Post("/auth/set-initial-password", authH.SetInitialPassword)
				r.Post("/auth/change-password", authH.ChangePassword)
				r.Put("/auth/update-name", authH.UpdateName)

				r.Group(func(r chi.Router) {
					r.Use(middleware.RequirePasswordSet)

					// Operational admin: dashboard, catalog, orders, contact inbox.
					// Each resource gets its own RequirePermission wrap on top of
					// the shared role check, so a per-user permission override
					// (see services.PermissionService) can narrow within it —
					// e.g. an admin who shouldn't see Orders.
					r.Group(func(r chi.Router) {
						r.Use(middleware.RequireRole(services.RoleSuperAdmin, services.RoleAdmin))

						r.Group(func(r chi.Router) {
							r.Use(middleware.RequirePermission(permSvc, services.FeatureDashboard))
							r.Get("/dashboard", dashboardH.Get)
						})

						r.Group(func(r chi.Router) {
							r.Use(middleware.RequirePermission(permSvc, services.FeatureProducts))
							r.Get("/products", adminProductsH.List)
							r.Get("/products/export", adminProductsH.Export)
							r.Post("/products", adminProductsH.Create)
							r.Get("/products/{id}", adminProductsH.Get)
							r.Put("/products/{id}", adminProductsH.Update)
							r.Delete("/products/{id}", adminProductsH.Delete)
							r.Post("/products/{id}/toggle-featured", adminProductsH.ToggleFeatured)
							r.Post("/products/{id}/images", adminProductsH.AddImage)
							r.Delete("/products/{id}/images/{imageId}", adminProductsH.DeleteImage)
							r.Put("/products/{id}/images/reorder", adminProductsH.ReorderImages)
						})

						r.Group(func(r chi.Router) {
							r.Use(middleware.RequirePermission(permSvc, services.FeatureCategories))
							r.Get("/categories", adminCategoriesH.List)
							r.Post("/categories", adminCategoriesH.Create)
							r.Get("/categories/{id}", adminCategoriesH.Get)
							r.Put("/categories/{id}", adminCategoriesH.Update)
							r.Delete("/categories/{id}", adminCategoriesH.Delete)
							r.Put("/categories/{id}/order", adminCategoriesH.UpdateOrder)
						})

						r.Group(func(r chi.Router) {
							r.Use(middleware.RequirePermission(permSvc, services.FeatureOrders))
							r.Get("/orders", adminOrdersH.List)
							r.Get("/orders/export", adminOrdersH.Export)
							r.Get("/orders/{id}", adminOrdersH.Get)
							r.Post("/orders/{id}/status", adminOrdersH.UpdateStatus)
							r.Put("/orders/{id}/notes", adminOrdersH.UpdateNotes)
							r.Delete("/orders/{id}", adminOrdersH.Delete)
						})

						r.Group(func(r chi.Router) {
							r.Use(middleware.RequirePermission(permSvc, services.FeatureCustomers))
							r.Get("/customers", adminCustomersH.List)
							r.Get("/customers/{id}", adminCustomersH.Get)
							r.Get("/customers/{id}/orders", adminCustomersH.Orders)
							r.Get("/customers/{id}/cart", adminCustomersH.Cart)
							r.Get("/customers/{id}/addresses", adminCustomersH.Addresses)
						})

						r.Group(func(r chi.Router) {
							r.Use(middleware.RequirePermission(permSvc, services.FeatureContact))
							r.Get("/contact-submissions", adminContactH.List)
							r.Put("/contact-submissions/{id}/read", adminContactH.MarkRead)
						})
					})

					// CMS content: super admin, admin, and CMS-only editors
					r.Group(func(r chi.Router) {
						r.Use(middleware.RequireRole(services.RoleSuperAdmin, services.RoleAdmin, services.RoleEditor))
						r.Use(middleware.RequirePermission(permSvc, services.FeatureCMS))

						r.Get("/cms/hero", adminCMSH.HeroList)
						r.Post("/cms/hero", adminCMSH.HeroCreate)
						r.Get("/cms/hero/{id}", adminCMSH.HeroGet)
						r.Put("/cms/hero/{id}", adminCMSH.HeroUpdate)
						r.Delete("/cms/hero/{id}", adminCMSH.HeroDelete)
						r.Put("/cms/hero/{id}/order", adminCMSH.HeroUpdateOrder)

						r.Get("/cms/faq", adminCMSH.FAQList)
						r.Post("/cms/faq", adminCMSH.FAQCreate)
						r.Get("/cms/faq/{id}", adminCMSH.FAQGet)
						r.Put("/cms/faq/{id}", adminCMSH.FAQUpdate)
						r.Delete("/cms/faq/{id}", adminCMSH.FAQDelete)
						r.Put("/cms/faq/{id}/order", adminCMSH.FAQUpdateOrder)

						r.Get("/cms/testimonials", adminCMSH.TestimonialsList)
						r.Post("/cms/testimonials", adminCMSH.TestimonialCreate)
						r.Get("/cms/testimonials/{id}", adminCMSH.TestimonialGet)
						r.Put("/cms/testimonials/{id}", adminCMSH.TestimonialUpdate)
						r.Delete("/cms/testimonials/{id}", adminCMSH.TestimonialDelete)
						r.Put("/cms/testimonials/{id}/order", adminCMSH.TestimonialUpdateOrder)

						// Generic upload utility — editors need it for CMS images too
						r.Post("/uploads", uploadH.Upload)
						r.Delete("/uploads", uploadH.Delete)
					})

					// User & role management, incl. per-user feature/notification
					// settings: super admin only. Not itself a togglable feature —
					// only a super admin can ever reach this group, and letting
					// permissions gate access to the permission editor would be
					// a lockout risk.
					r.Group(func(r chi.Router) {
						r.Use(middleware.RequireRole(services.RoleSuperAdmin))

						r.Get("/users", usersH.List)
						r.Post("/users/invite", usersH.Invite)
						r.Get("/users/{id}", usersH.Get)
						r.Put("/users/{id}/role", usersH.UpdateRole)
						r.Post("/users/{id}/deactivate", usersH.Deactivate)
						r.Post("/users/{id}/reactivate", usersH.Reactivate)
						r.Put("/users/{id}/permissions", usersH.UpdatePermissions)
						r.Put("/users/{id}/notifications", usersH.UpdateNotifications)
					})

					// Edit history — read access follows the broadest existing
					// tier; which entities a role can actually reach in the UI
					// already gates what's practically visible here.
					r.Group(func(r chi.Router) {
						r.Use(middleware.RequireRole(services.RoleSuperAdmin, services.RoleAdmin, services.RoleEditor))

						r.Get("/audit", auditH.List)
						r.Get("/audit/fields", auditH.Fields)
					})
				})
			})
		})
	})

	addr := fmt.Sprintf(":%s", cfg.Port)
	log.Printf("api server starting on %s", addr)
	if err := http.ListenAndServe(addr, r); err != nil {
		log.Fatalf("server failed: %v", err)
	}
}

func fileServer(r chi.Router, path string, root http.FileSystem) {
	fs := http.StripPrefix(path, http.FileServer(root))
	r.Get(path+"/*", func(w http.ResponseWriter, r *http.Request) {
		fs.ServeHTTP(w, r)
	})
}
