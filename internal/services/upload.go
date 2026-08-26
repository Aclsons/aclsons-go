package services

import (
	"fmt"
	"io"
	"mime/multipart"
	"net/http"
	"os"
	"path/filepath"
	"strings"
	"time"
)

type UploadService struct {
	uploadDir string
}

func NewUploadService(uploadDir string) *UploadService {
	return &UploadService{uploadDir: uploadDir}
}

var allowedMIME = map[string]bool{
	"image/jpeg":    true,
	"image/png":     true,
	"image/webp":    true,
	"image/gif":     true,
	"image/svg+xml": true,
	"video/mp4":     true,
	"video/webm":    true,
}

const maxFileSize = 5 * 1024 * 1024 // 5MB

// Upload saves a file to the specified subdirectory and returns the public URL path.
func (s *UploadService) Upload(file multipart.File, header *multipart.FileHeader, subdir string) (string, error) {
	if header.Size > maxFileSize {
		return "", fmt.Errorf("file too large (max 5MB)")
	}

	// Read first 512 bytes to detect MIME type
	buf := make([]byte, 512)
	n, err := file.Read(buf)
	if err != nil && err != io.EOF {
		return "", fmt.Errorf("failed to read file")
	}
	mimeType := http.DetectContentType(buf[:n])

	if !allowedMIME[mimeType] {
		return "", fmt.Errorf("file type not allowed: %s", mimeType)
	}

	// Seek back to beginning
	if seeker, ok := file.(io.Seeker); ok {
		seeker.Seek(0, io.SeekStart)
	}

	// Generate unique filename
	ext := filepath.Ext(header.Filename)
	if ext == "" {
		ext = extFromMIME(mimeType)
	}
	filename := fmt.Sprintf("%d%s", time.Now().UnixNano(), ext)

	// Ensure subdir exists
	destDir := filepath.Join(s.uploadDir, subdir)
	if err := os.MkdirAll(destDir, 0755); err != nil {
		return "", fmt.Errorf("failed to create directory")
	}

	destPath := filepath.Join(destDir, filename)
	dst, err := os.Create(destPath)
	if err != nil {
		return "", fmt.Errorf("failed to create file")
	}
	defer dst.Close()

	if _, err := io.Copy(dst, file); err != nil {
		os.Remove(destPath)
		return "", fmt.Errorf("failed to save file")
	}

	// Return public URL path
	publicURL := fmt.Sprintf("/uploads/%s/%s", subdir, filename)
	return publicURL, nil
}

// Delete removes a file by its public URL path.
func (s *UploadService) Delete(publicURL string) error {
	// Validate path to prevent directory traversal
	cleaned := filepath.Clean(publicURL)
	if !strings.HasPrefix(cleaned, "/uploads/") {
		return fmt.Errorf("invalid file path")
	}

	relativePath := strings.TrimPrefix(cleaned, "/uploads/")
	fullPath := filepath.Join(s.uploadDir, relativePath)

	// Verify the resolved path is still within upload dir
	absUpload, _ := filepath.Abs(s.uploadDir)
	absFile, _ := filepath.Abs(fullPath)
	if !strings.HasPrefix(absFile, absUpload) {
		return fmt.Errorf("invalid file path")
	}

	return os.Remove(fullPath)
}

func extFromMIME(mime string) string {
	switch mime {
	case "image/jpeg":
		return ".jpg"
	case "image/png":
		return ".png"
	case "image/webp":
		return ".webp"
	case "image/gif":
		return ".gif"
	case "image/svg+xml":
		return ".svg"
	case "video/mp4":
		return ".mp4"
	case "video/webm":
		return ".webm"
	default:
		return ""
	}
}
