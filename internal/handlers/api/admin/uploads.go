package admin

import (
	"net/http"

	"github.com/daisonth/aclsons-go/internal/services"
	"github.com/daisonth/aclsons-go/internal/utils"
)

type UploadHandler struct {
	uploads *services.UploadService
}

func NewUploadHandler(uploads *services.UploadService) *UploadHandler {
	return &UploadHandler{uploads: uploads}
}

// Upload handles POST /api/admin/uploads — multipart form fields "file" + "subdir".
func (h *UploadHandler) Upload(w http.ResponseWriter, r *http.Request) {
	if err := r.ParseMultipartForm(5 << 20); err != nil {
		utils.WriteError(w, http.StatusBadRequest, "file too large")
		return
	}

	file, header, err := r.FormFile("file")
	if err != nil {
		utils.WriteError(w, http.StatusBadRequest, "no file provided")
		return
	}
	defer file.Close()

	subdir := r.FormValue("subdir")
	if subdir == "" {
		subdir = "misc"
	}

	url, err := h.uploads.Upload(file, header, subdir)
	if err != nil {
		utils.WriteError(w, http.StatusBadRequest, err.Error())
		return
	}

	utils.WriteJSON(w, http.StatusCreated, map[string]string{"url": url})
}

// Delete handles DELETE /api/admin/uploads. Body: {"url": "/uploads/..."}
func (h *UploadHandler) Delete(w http.ResponseWriter, r *http.Request) {
	var body struct {
		URL string `json:"url"`
	}
	if err := utils.DecodeJSON(r.Body, &body); err != nil || body.URL == "" {
		utils.WriteError(w, http.StatusBadRequest, "invalid request")
		return
	}

	if err := h.uploads.Delete(body.URL); err != nil {
		utils.WriteError(w, http.StatusBadRequest, err.Error())
		return
	}

	utils.WriteJSON(w, http.StatusOK, map[string]bool{"success": true})
}
