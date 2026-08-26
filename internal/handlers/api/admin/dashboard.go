package admin

import (
	"net/http"

	"github.com/daisonth/aclsons-go/internal/services"
	"github.com/daisonth/aclsons-go/internal/utils"
)

type DashboardHandler struct {
	dashboard *services.DashboardService
}

func NewDashboardHandler(dashboard *services.DashboardService) *DashboardHandler {
	return &DashboardHandler{dashboard: dashboard}
}

type dashboardResponse struct {
	Stats        *services.DashboardStats `json:"stats"`
	LatestOrders []services.LatestOrder   `json:"latestOrders"`
	TopProducts  []services.TopProduct    `json:"topProducts"`
}

// Get handles GET /api/admin/dashboard.
func (h *DashboardHandler) Get(w http.ResponseWriter, r *http.Request) {
	stats, err := h.dashboard.GetStats()
	if err != nil {
		utils.WriteError(w, http.StatusInternalServerError, "failed to load dashboard stats")
		return
	}
	latestOrders, _ := h.dashboard.GetLatestOrders(10)
	if latestOrders == nil {
		latestOrders = []services.LatestOrder{}
	}
	topProducts, _ := h.dashboard.GetTopProducts(10)
	if topProducts == nil {
		topProducts = []services.TopProduct{}
	}

	utils.WriteJSON(w, http.StatusOK, dashboardResponse{
		Stats:        stats,
		LatestOrders: latestOrders,
		TopProducts:  topProducts,
	})
}
