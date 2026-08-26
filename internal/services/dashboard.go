package services

import "database/sql"

type DashboardService struct {
	db *sql.DB
}

func NewDashboardService(db *sql.DB) *DashboardService {
	return &DashboardService{db: db}
}

type DashboardStats struct {
	TotalOrdersToday int `json:"totalOrdersToday"`
	TotalOrdersWeek  int `json:"totalOrdersWeek"`
	TotalOrdersMonth int `json:"totalOrdersMonth"`
	RevenueToday     int `json:"revenueToday"` // paise
	RevenueWeek      int `json:"revenueWeek"`  // paise
	RevenueMonth     int `json:"revenueMonth"` // paise
	PendingOrders    int `json:"pendingOrders"`
	ActiveProducts   int `json:"activeProducts"`
}

func (s *DashboardService) GetStats() (*DashboardStats, error) {
	var stats DashboardStats

	s.db.QueryRow(`
		SELECT COALESCE(COUNT(*), 0), COALESCE(SUM(total), 0)
		FROM orders
		WHERE active = 1 AND date(order_date) = date('now')
	`).Scan(&stats.TotalOrdersToday, &stats.RevenueToday)

	s.db.QueryRow(`
		SELECT COALESCE(COUNT(*), 0), COALESCE(SUM(total), 0)
		FROM orders
		WHERE active = 1 AND order_date >= datetime('now', '-7 days')
	`).Scan(&stats.TotalOrdersWeek, &stats.RevenueWeek)

	s.db.QueryRow(`
		SELECT COALESCE(COUNT(*), 0), COALESCE(SUM(total), 0)
		FROM orders
		WHERE active = 1 AND order_date >= datetime('now', 'start of month')
	`).Scan(&stats.TotalOrdersMonth, &stats.RevenueMonth)

	s.db.QueryRow(`
		SELECT COALESCE(COUNT(*), 0) FROM orders
		WHERE active = 1 AND order_status = 'pending'
	`).Scan(&stats.PendingOrders)

	s.db.QueryRow(`
		SELECT COALESCE(COUNT(*), 0) FROM products WHERE active = 1
	`).Scan(&stats.ActiveProducts)

	return &stats, nil
}

type TopProduct struct {
	ProductID     int64  `json:"productId"`
	ProductCode   int    `json:"productCode"`
	Title         string `json:"title"`
	TotalQuantity int    `json:"totalQuantity"`
	OrderCount    int    `json:"orderCount"`
	TotalRevenue  int    `json:"totalRevenue"` // paise
	ImageURL      string `json:"imageUrl"`
}

func (s *DashboardService) GetTopProducts(limit int) ([]TopProduct, error) {
	if limit <= 0 {
		limit = 10
	}

	rows, err := s.db.Query(`
		SELECT oi.product_id, p.product_code, oi.product_title,
		       SUM(oi.quantity) as total_quantity,
		       COUNT(DISTINCT oi.order_id) as order_count,
		       SUM(oi.price * oi.quantity) as total_revenue,
		       COALESCE((SELECT image_url FROM product_images WHERE product_id = oi.product_id ORDER BY display_order LIMIT 1), '') as image_url
		FROM order_items oi
		JOIN orders o ON oi.order_id = o.id
		LEFT JOIN products p ON oi.product_id = p.id
		WHERE o.active = 1
		GROUP BY oi.product_id
		ORDER BY total_quantity DESC
		LIMIT ?
	`, limit)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var products []TopProduct
	for rows.Next() {
		var p TopProduct
		var productID sql.NullInt64
		var productCode sql.NullInt64
		if err := rows.Scan(&productID, &productCode, &p.Title,
			&p.TotalQuantity, &p.OrderCount, &p.TotalRevenue, &p.ImageURL); err != nil {
			return nil, err
		}
		if productID.Valid {
			p.ProductID = productID.Int64
		}
		if productCode.Valid {
			p.ProductCode = int(productCode.Int64)
		}
		products = append(products, p)
	}
	return products, rows.Err()
}

func (s *DashboardService) GetLatestOrders(limit int) ([]LatestOrder, error) {
	if limit <= 0 {
		limit = 10
	}

	rows, err := s.db.Query(`
		SELECT id, order_number, order_type, order_status, shopper_name,
		       total, created_at
		FROM orders
		WHERE active = 1
		ORDER BY created_at DESC
		LIMIT ?
	`, limit)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var orders []LatestOrder
	for rows.Next() {
		var o LatestOrder
		if err := rows.Scan(&o.ID, &o.OrderNumber, &o.OrderType, &o.OrderStatus,
			&o.ShopperName, &o.Total, &o.CreatedAt); err != nil {
			return nil, err
		}
		orders = append(orders, o)
	}
	return orders, rows.Err()
}

type LatestOrder struct {
	ID          int64  `json:"id"`
	OrderNumber string `json:"orderNumber"`
	OrderType   string `json:"orderType"`
	OrderStatus string `json:"orderStatus"`
	ShopperName string `json:"shopperName"`
	Total       int    `json:"total"` // paise
	CreatedAt   string `json:"createdAt"`
}
