// Package assets embeds small static files (the shop logo used in emails)
// directly into the binary, so they're served without depending on the
// working directory or an uploads volume at deploy time.
package assets

import "embed"

//go:embed logo.png
var Files embed.FS
