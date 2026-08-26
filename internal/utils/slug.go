package utils

import (
	"regexp"
	"strings"
)

var (
	nonAlphanumeric = regexp.MustCompile(`[^a-z0-9]+`)
	leadTrailDash   = regexp.MustCompile(`^-+|-+$`)
)

// Slugify converts a string to a URL-safe slug.
func Slugify(s string) string {
	slug := strings.ToLower(s)
	slug = nonAlphanumeric.ReplaceAllString(slug, "-")
	slug = leadTrailDash.ReplaceAllString(slug, "")
	return slug
}
