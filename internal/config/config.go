package config

import (
	"os"
	"strings"

	"github.com/joho/godotenv"
)

type Config struct {
	Port         string
	DatabasePath string
	UploadDir    string
	BaseURL      string
	AdminURL     string // admin panel frontend origin, used in invite/notification email links

	// CORS — comma-separated list of allowed frontend origins
	CORSAllowedOrigins []string

	// Auth
	JWTSecret string

	// Notifications
	ResendAPIKey       string
	TwilioAccountSID   string
	TwilioAuthToken    string
	TwilioWhatsAppFrom string

	// Seed
	AdminSeedEmail    string
	AdminSeedPassword string
}

func Load() *Config {
	_ = godotenv.Load()

	return &Config{
		Port:         getEnv("PORT", "8080"),
		DatabasePath: getEnv("DATABASE_PATH", "./data/aclsons.db"),
		UploadDir:    getEnv("UPLOAD_DIR", "./uploads"),
		BaseURL:      getEnv("BASE_URL", "http://localhost:8080"),
		AdminURL:     getEnv("ADMIN_URL", "http://localhost:5173"),

		JWTSecret: getEnv("JWT_SECRET", "dev-secret-change-me"),

		ResendAPIKey:       getEnv("RESEND_API_KEY", ""),
		TwilioAccountSID:   getEnv("TWILIO_ACCOUNT_SID", ""),
		TwilioAuthToken:    getEnv("TWILIO_AUTH_TOKEN", ""),
		TwilioWhatsAppFrom: getEnv("TWILIO_WHATSAPP_FROM", ""),

		AdminSeedEmail:    getEnv("ADMIN_SEED_EMAIL", "admin@aclsons.com"),
		AdminSeedPassword: getEnv("ADMIN_SEED_PASSWORD", "changeme"),

		CORSAllowedOrigins: splitCSV(getEnv("CORS_ALLOWED_ORIGINS", "http://localhost:4321,http://localhost:5173")),
	}
}

func splitCSV(s string) []string {
	var out []string
	for _, part := range strings.Split(s, ",") {
		part = strings.TrimSpace(part)
		if part != "" {
			out = append(out, part)
		}
	}
	return out
}

func getEnv(key, fallback string) string {
	if v := os.Getenv(key); v != "" {
		return v
	}
	return fallback
}
