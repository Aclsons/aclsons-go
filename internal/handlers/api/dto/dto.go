// Package dto holds JSON response shapes for the API, converting the
// database-oriented models (which use sql.NullString/sql.NullInt64) into
// clean JSON-friendly structs shared by the public and admin handlers.
package dto

import (
	"encoding/json"

	"github.com/daisonth/aclsons-go/internal/models"
	"github.com/daisonth/aclsons-go/internal/services"
	"github.com/daisonth/aclsons-go/internal/utils"
)

type Product struct {
	ID            int64   `json:"id"`
	ProductCode   int     `json:"productCode"`
	Title         string  `json:"title"`
	Description   *string `json:"description"`
	PacketSize    *string `json:"packetSize"`
	Price         int     `json:"price"`
	CategoryID    *int64  `json:"categoryId"`
	CategoryName  *string `json:"categoryName"`
	CategorySlug  *string `json:"categorySlug"`
	DisplayOrder  int     `json:"displayOrder"`
	Active        bool    `json:"active"`
	IsFeatured    bool    `json:"isFeatured"`
	FeaturedOrder *int64  `json:"featuredOrder"`
	// SearchTags is an admin-only search aid (alternate/regional names) —
	// the storefront's own product type never includes this field, so it
	// has nothing to accidentally render even though it rides along here.
	SearchTags *string        `json:"searchTags"`
	Images     []ProductImage `json:"images"`
	CreatedAt  string         `json:"createdAt"`
	UpdatedAt  string         `json:"updatedAt"`
}

type ProductImage struct {
	ID           int64  `json:"id"`
	ImageURL     string `json:"imageUrl"`
	DisplayOrder int    `json:"displayOrder"`
}

func FromProduct(p models.Product) Product {
	images := make([]ProductImage, 0, len(p.Images))
	for _, img := range p.Images {
		images = append(images, ProductImage{
			ID:           img.ID,
			ImageURL:     img.ImageURL,
			DisplayOrder: img.DisplayOrder,
		})
	}
	return Product{
		ID:            p.ID,
		ProductCode:   p.ProductCode,
		Title:         p.Title,
		Description:   utils.NullStr(p.Description),
		PacketSize:    utils.NullStr(p.PacketSize),
		Price:         p.Price,
		CategoryID:    utils.NullInt(p.CategoryID),
		CategoryName:  utils.NullStr(p.CategoryName),
		CategorySlug:  utils.NullStr(p.CategorySlug),
		DisplayOrder:  p.DisplayOrder,
		Active:        p.Active,
		IsFeatured:    p.IsFeatured,
		FeaturedOrder: utils.NullInt(p.FeaturedOrder),
		SearchTags:    utils.NullStr(p.SearchTags),
		Images:        images,
		CreatedAt:     p.CreatedAt,
		UpdatedAt:     p.UpdatedAt,
	}
}

func FromProducts(products []models.Product) []Product {
	out := make([]Product, 0, len(products))
	for _, p := range products {
		out = append(out, FromProduct(p))
	}
	return out
}

// CatalogProduct is the shape returned by the public, unauthenticated
// /api/catalog feed — deliberately leaner than Product: no internal
// numeric CategoryID (the slug is the public identifier), no SearchTags
// (an admin-only search aid), no audit/display-order fields, and image
// URLs are absolute (this feed is meant for external consumers who don't
// know our upload path, unlike the storefront which resolves relative
// paths itself).
type CatalogProduct struct {
	ID           int64    `json:"id"`
	ProductCode  int      `json:"productCode"`
	Title        string   `json:"title"`
	Description  *string  `json:"description"`
	PacketSize   *string  `json:"packetSize"`
	Price        int      `json:"price"` // paise
	CategoryName *string  `json:"categoryName"`
	CategorySlug *string  `json:"categorySlug"`
	IsFeatured   bool     `json:"isFeatured"`
	Images       []string `json:"images"`
	UpdatedAt    string   `json:"updatedAt"`
}

func FromCatalogProduct(p models.Product, images []models.ProductImage, baseURL string) CatalogProduct {
	imageURLs := make([]string, 0, len(images))
	for _, img := range images {
		imageURLs = append(imageURLs, baseURL+img.ImageURL)
	}
	return CatalogProduct{
		ID:           p.ID,
		ProductCode:  p.ProductCode,
		Title:        p.Title,
		Description:  utils.NullStr(p.Description),
		PacketSize:   utils.NullStr(p.PacketSize),
		Price:        p.Price,
		CategoryName: utils.NullStr(p.CategoryName),
		CategorySlug: utils.NullStr(p.CategorySlug),
		IsFeatured:   p.IsFeatured,
		Images:       imageURLs,
		UpdatedAt:    p.UpdatedAt,
	}
}

type Category struct {
	ID           int64   `json:"id"`
	Slug         string  `json:"slug"`
	Name         string  `json:"name"`
	Description  *string `json:"description"`
	ImageURL     *string `json:"imageUrl"`
	DisplayOrder int     `json:"displayOrder"`
	IsActive     bool    `json:"isActive"`
}

func FromCategory(c models.Category) Category {
	return Category{
		ID:           c.ID,
		Slug:         c.Slug,
		Name:         c.Name,
		Description:  utils.NullStr(c.Description),
		ImageURL:     utils.NullStr(c.ImageURL),
		DisplayOrder: c.DisplayOrder,
		IsActive:     c.IsActive,
	}
}

func FromCategories(categories []models.Category) []Category {
	out := make([]Category, 0, len(categories))
	for _, c := range categories {
		out = append(out, FromCategory(c))
	}
	return out
}

type HeroSlide struct {
	ID             int64   `json:"id"`
	Title          *string `json:"title"`
	Subtitle       *string `json:"subtitle"`
	ImageURL       *string `json:"imageUrl"`
	VideoURL       *string `json:"videoUrl"`
	MobileVideoURL *string `json:"mobileVideoUrl"`
	LinkURL        *string `json:"linkUrl"`
	LinkText       *string `json:"linkText"`
	DisplayOrder   int     `json:"displayOrder"`
	IsActive       bool    `json:"isActive"`
}

func FromHeroSlide(h models.HeroSlide) HeroSlide {
	return HeroSlide{
		ID:             h.ID,
		Title:          utils.NullStr(h.Title),
		Subtitle:       utils.NullStr(h.Subtitle),
		ImageURL:       utils.NullStr(h.ImageURL),
		VideoURL:       utils.NullStr(h.VideoURL),
		MobileVideoURL: utils.NullStr(h.MobileVideoURL),
		LinkURL:        utils.NullStr(h.LinkURL),
		LinkText:       utils.NullStr(h.LinkText),
		DisplayOrder:   h.DisplayOrder,
		IsActive:       h.IsActive,
	}
}

func FromHeroSlides(slides []models.HeroSlide) []HeroSlide {
	out := make([]HeroSlide, 0, len(slides))
	for _, h := range slides {
		out = append(out, FromHeroSlide(h))
	}
	return out
}

type FAQ struct {
	ID           int64  `json:"id"`
	Question     string `json:"question"`
	Answer       string `json:"answer"`
	DisplayOrder int    `json:"displayOrder"`
	IsActive     bool   `json:"isActive"`
}

func FromFAQ(f models.FAQ) FAQ {
	return FAQ{
		ID:           f.ID,
		Question:     f.Question,
		Answer:       f.Answer,
		DisplayOrder: f.DisplayOrder,
		IsActive:     f.IsActive,
	}
}

func FromFAQs(faqs []models.FAQ) []FAQ {
	out := make([]FAQ, 0, len(faqs))
	for _, f := range faqs {
		out = append(out, FromFAQ(f))
	}
	return out
}

type Testimonial struct {
	ID           int64   `json:"id"`
	Name         string  `json:"name"`
	Content      *string `json:"content"`
	Rating       int     `json:"rating"`
	AvatarURL    *string `json:"avatarUrl"`
	IsActive     bool    `json:"isActive"`
	DisplayOrder int     `json:"displayOrder"`
}

func FromTestimonial(t models.Testimonial) Testimonial {
	return Testimonial{
		ID:           t.ID,
		Name:         t.Name,
		Content:      utils.NullStr(t.Content),
		Rating:       t.Rating,
		AvatarURL:    utils.NullStr(t.AvatarURL),
		IsActive:     t.IsActive,
		DisplayOrder: t.DisplayOrder,
	}
}

func FromTestimonials(testimonials []models.Testimonial) []Testimonial {
	out := make([]Testimonial, 0, len(testimonials))
	for _, t := range testimonials {
		out = append(out, FromTestimonial(t))
	}
	return out
}

type OrderItem struct {
	ID           int64   `json:"id"`
	ProductID    *int64  `json:"productId"`
	ProductTitle string  `json:"productTitle"`
	PacketSize   *string `json:"packetSize"`
	Quantity     int     `json:"quantity"`
	Price        int     `json:"price"`
}

type Order struct {
	ID          int64       `json:"id"`
	OrderNumber string      `json:"orderNumber"`
	OrderType   string      `json:"orderType"`
	OrderStatus string      `json:"orderStatus"`
	ShopperName string      `json:"shopperName"`
	PhoneNumber string      `json:"phoneNumber"`
	Email       *string     `json:"email"`
	Address     *string     `json:"address"`
	City        *string     `json:"city"`
	State       *string     `json:"state"`
	Pincode     *string     `json:"pincode"`
	Subtotal    int         `json:"subtotal"`
	DeliveryFee int         `json:"deliveryFee"`
	Total       int         `json:"total"`
	Notes       *string     `json:"notes"`
	AdminNotes  *string     `json:"adminNotes"`
	Active      bool        `json:"active"`
	OrderDate   string      `json:"orderDate"`
	CreatedAt   string      `json:"createdAt"`
	UpdatedAt   string      `json:"updatedAt"`
	Items       []OrderItem `json:"items"`
}

func FromOrder(o models.Order) Order {
	items := make([]OrderItem, 0, len(o.Items))
	for _, it := range o.Items {
		items = append(items, OrderItem{
			ID:           it.ID,
			ProductID:    utils.NullInt(it.ProductID),
			ProductTitle: it.ProductTitle,
			PacketSize:   utils.NullStr(it.PacketSize),
			Quantity:     it.Quantity,
			Price:        it.Price,
		})
	}
	return Order{
		ID:          o.ID,
		OrderNumber: o.OrderNumber,
		OrderType:   o.OrderType,
		OrderStatus: o.OrderStatus,
		ShopperName: o.ShopperName,
		PhoneNumber: o.PhoneNumber,
		Email:       utils.NullStr(o.Email),
		Address:     utils.NullStr(o.Address),
		City:        utils.NullStr(o.City),
		State:       utils.NullStr(o.State),
		Pincode:     utils.NullStr(o.Pincode),
		Subtotal:    o.Subtotal,
		DeliveryFee: o.DeliveryFee,
		Total:       o.Total,
		Notes:       utils.NullStr(o.Notes),
		AdminNotes:  utils.NullStr(o.AdminNotes),
		Active:      o.Active,
		OrderDate:   o.OrderDate,
		CreatedAt:   o.CreatedAt,
		UpdatedAt:   o.UpdatedAt,
		Items:       items,
	}
}

func FromOrders(orders []models.Order) []Order {
	out := make([]Order, 0, len(orders))
	for _, o := range orders {
		out = append(out, FromOrder(o))
	}
	return out
}

type OrderStatusHistory struct {
	ID         int64   `json:"id"`
	FromStatus *string `json:"fromStatus"`
	ToStatus   string  `json:"toStatus"`
	Notes      *string `json:"notes"`
	CreatedAt  string  `json:"createdAt"`
}

func FromOrderStatusHistory(h models.OrderStatusHistory) OrderStatusHistory {
	return OrderStatusHistory{
		ID:         h.ID,
		FromStatus: utils.NullStr(h.FromStatus),
		ToStatus:   h.ToStatus,
		Notes:      utils.NullStr(h.Notes),
		CreatedAt:  h.CreatedAt,
	}
}

func FromOrderStatusHistories(history []models.OrderStatusHistory) []OrderStatusHistory {
	out := make([]OrderStatusHistory, 0, len(history))
	for _, h := range history {
		out = append(out, FromOrderStatusHistory(h))
	}
	return out
}

// UserPermissions mirrors services.AllFeatures as fixed, always-present
// fields — a plain map would serialize fine too, but a struct keeps the
// JSON shape self-documenting and typo-proof on the frontend.
type UserPermissions struct {
	Dashboard  bool `json:"dashboard"`
	Products   bool `json:"products"`
	Categories bool `json:"categories"`
	Orders     bool `json:"orders"`
	Customers  bool `json:"customers"`
	Contact    bool `json:"contact"`
	CMS        bool `json:"cms"`
}

func FromUserPermissions(p services.UserPermissions) UserPermissions {
	return UserPermissions{
		Dashboard:  p[services.FeatureDashboard],
		Products:   p[services.FeatureProducts],
		Categories: p[services.FeatureCategories],
		Orders:     p[services.FeatureOrders],
		Customers:  p[services.FeatureCustomers],
		Contact:    p[services.FeatureContact],
		CMS:        p[services.FeatureCMS],
	}
}

type NotificationPrefs struct {
	NotifyNewOrder          bool `json:"notifyNewOrder"`
	NotifyContactSubmission bool `json:"notifyContactSubmission"`
	ChannelEmail            bool `json:"channelEmail"`
	ChannelPhone            bool `json:"channelPhone"`
	ChannelWhatsApp         bool `json:"channelWhatsapp"`
	ChannelTelegram         bool `json:"channelTelegram"`
}

func FromNotificationPrefs(p services.NotificationPrefs) NotificationPrefs {
	return NotificationPrefs{
		NotifyNewOrder:          p.NotifyNewOrder,
		NotifyContactSubmission: p.NotifyContactSubmission,
		ChannelEmail:            p.ChannelEmail,
		ChannelPhone:            p.ChannelPhone,
		ChannelWhatsApp:         p.ChannelWhatsApp,
		ChannelTelegram:         p.ChannelTelegram,
	}
}

type AdminUser struct {
	ID                int64           `json:"id"`
	Email             string          `json:"email"`
	Name              string          `json:"name"`
	Role              string          `json:"role"`
	AvatarURL         *string         `json:"avatarUrl"`
	MustResetPassword bool            `json:"mustResetPassword"`
	Permissions       UserPermissions `json:"permissions"`
}

func FromAdminUser(u models.AdminUser, perms services.UserPermissions) AdminUser {
	return AdminUser{
		ID:                u.ID,
		Email:             u.Email,
		Name:              u.Name,
		Role:              u.Role,
		AvatarURL:         utils.NullStr(u.AvatarURL),
		MustResetPassword: u.MustResetPassword,
		Permissions:       FromUserPermissions(perms),
	}
}

// AdminUserSummary is the richer shape for the user-management list — includes
// status/audit fields that /auth/me and /auth/login don't need to expose,
// plus the effective permissions and notification prefs so the list page
// can render both without a per-row detail fetch.
type AdminUserSummary struct {
	ID            int64             `json:"id"`
	Email         string            `json:"email"`
	Name          string            `json:"name"`
	Role          string            `json:"role"`
	IsActive      bool              `json:"isActive"`
	LastLoginAt   *string           `json:"lastLoginAt"`
	InvitedAt     *string           `json:"invitedAt"`
	CreatedAt     string            `json:"createdAt"`
	Permissions   UserPermissions   `json:"permissions"`
	Notifications NotificationPrefs `json:"notifications"`
}

func FromAdminUserSummary(u models.AdminUser, perms services.UserPermissions, notif services.NotificationPrefs) AdminUserSummary {
	return AdminUserSummary{
		ID:            u.ID,
		Email:         u.Email,
		Name:          u.Name,
		Role:          u.Role,
		IsActive:      u.IsActive,
		LastLoginAt:   utils.NullStr(u.LastLoginAt),
		InvitedAt:     utils.NullStr(u.InvitedAt),
		CreatedAt:     u.CreatedAt,
		Permissions:   FromUserPermissions(perms),
		Notifications: FromNotificationPrefs(notif),
	}
}

type ContactSubmission struct {
	ID        int64   `json:"id"`
	Name      string  `json:"name"`
	Email     *string `json:"email"`
	Phone     *string `json:"phone"`
	Message   string  `json:"message"`
	IsRead    bool    `json:"isRead"`
	CreatedAt string  `json:"createdAt"`
}

func FromContactSubmission(c models.ContactSubmission) ContactSubmission {
	return ContactSubmission{
		ID:        c.ID,
		Name:      c.Name,
		Email:     utils.NullStr(c.Email),
		Phone:     utils.NullStr(c.Phone),
		Message:   c.Message,
		IsRead:    c.IsRead,
		CreatedAt: c.CreatedAt,
	}
}

func FromContactSubmissions(submissions []models.ContactSubmission) []ContactSubmission {
	out := make([]ContactSubmission, 0, len(submissions))
	for _, c := range submissions {
		out = append(out, FromContactSubmission(c))
	}
	return out
}

// Paginated wraps any list DTO with pagination metadata, matching the shape
// of ProductListResult/OrderListResult from the services layer.
type Paginated[T any] struct {
	Items      []T `json:"items"`
	Total      int `json:"total"`
	Page       int `json:"page"`
	Limit      int `json:"limit"`
	TotalPages int `json:"totalPages"`
}

func FromProductList(r *services.ProductListResult) Paginated[Product] {
	return Paginated[Product]{
		Items:      FromProducts(r.Products),
		Total:      r.Total,
		Page:       r.Page,
		Limit:      r.Limit,
		TotalPages: r.TotalPages,
	}
}

func FromOrderList(r *services.OrderListResult) Paginated[Order] {
	return Paginated[Order]{
		Items:      FromOrders(r.Orders),
		Total:      r.Total,
		Page:       r.Page,
		Limit:      r.Limit,
		TotalPages: r.TotalPages,
	}
}

// AuditLogEntry is one edit-history event: a create/delete (no field diff)
// or an update (Changes populated, keyed by human-readable field label).
type AuditLogEntry struct {
	ID          int64                           `json:"id"`
	EntityType  string                          `json:"entityType"`
	EntityID    int64                           `json:"entityId"`
	EntityLabel string                          `json:"entityLabel"`
	Action      string                          `json:"action"`
	Changes     map[string]services.FieldChange `json:"changes"`
	ActorName   string                          `json:"actorName"`
	ActorEmail  *string                         `json:"actorEmail"`
	CreatedAt   string                          `json:"createdAt"`
}

func FromAuditLog(a models.AuditLog) AuditLogEntry {
	var changes map[string]services.FieldChange
	if a.Changes.Valid && a.Changes.String != "" {
		_ = json.Unmarshal([]byte(a.Changes.String), &changes)
	}
	return AuditLogEntry{
		ID:          a.ID,
		EntityType:  a.EntityType,
		EntityID:    a.EntityID,
		EntityLabel: a.EntityLabel,
		Action:      a.Action,
		Changes:     changes,
		ActorName:   a.ActorName,
		ActorEmail:  utils.NullStr(a.ActorEmail),
		CreatedAt:   a.CreatedAt,
	}
}

func FromAuditLogs(entries []models.AuditLog) []AuditLogEntry {
	out := make([]AuditLogEntry, 0, len(entries))
	for _, e := range entries {
		out = append(out, FromAuditLog(e))
	}
	return out
}

func FromAuditLogList(r *services.AuditLogListResult) Paginated[AuditLogEntry] {
	return Paginated[AuditLogEntry]{
		Items:      FromAuditLogs(r.Entries),
		Total:      r.Total,
		Page:       r.Page,
		Limit:      r.Limit,
		TotalPages: r.TotalPages,
	}
}

// Customer is the storefront-facing account profile — internal fields
// like status/claimed_at never leave the service layer.
type Customer struct {
	ID          int64   `json:"id"`
	Name        *string `json:"name"`
	Email       string  `json:"email"`
	Phone       *string `json:"phone"`
	MemberSince string  `json:"memberSince"`
}

func FromCustomer(c models.Customer, ci models.ContactInfo) Customer {
	return Customer{
		ID:          c.ID,
		Name:        utils.NullStr(c.Name),
		Email:       ci.Email,
		Phone:       utils.NullStr(ci.Phone),
		MemberSince: c.CreatedAt,
	}
}

type Address struct {
	ID          int64   `json:"id"`
	Label       *string `json:"label"`
	AddressLine string  `json:"addressLine"`
	City        string  `json:"city"`
	State       string  `json:"state"`
	Pincode     string  `json:"pincode"`
	IsDefault   bool    `json:"isDefault"`
}

func FromAddress(a models.Address) Address {
	return Address{
		ID:          a.ID,
		Label:       utils.NullStr(a.Label),
		AddressLine: a.AddressLine,
		City:        a.City,
		State:       a.State,
		Pincode:     a.Pincode,
		IsDefault:   a.IsDefault,
	}
}

func FromAddresses(addresses []models.Address) []Address {
	out := make([]Address, 0, len(addresses))
	for _, a := range addresses {
		out = append(out, FromAddress(a))
	}
	return out
}

// AdminCustomer is the admin-facing customer view — unlike the
// storefront-facing Customer DTO, it deliberately includes internal state
// (status, lastLoginAt, isActive) since admin is exactly who needs to see it.
type AdminCustomer struct {
	ID          int64   `json:"id"`
	Name        *string `json:"name"`
	Email       string  `json:"email"`
	Phone       *string `json:"phone"`
	Status      string  `json:"status"`
	MemberSince string  `json:"memberSince"`
	LastLoginAt *string `json:"lastLoginAt"`
	IsActive    bool    `json:"isActive"`
	OrderCount  int     `json:"orderCount"`
	TotalSpent  int     `json:"totalSpent"`
}

func FromAdminCustomer(c services.CustomerListItem) AdminCustomer {
	return AdminCustomer{
		ID:          c.ID,
		Name:        utils.NullStr(c.Name),
		Email:       c.Email,
		Phone:       utils.NullStr(c.Phone),
		Status:      c.Status,
		MemberSince: c.CreatedAt,
		LastLoginAt: utils.NullStr(c.LastLoginAt),
		IsActive:    c.IsActive,
		OrderCount:  c.OrderCount,
		TotalSpent:  c.TotalSpent,
	}
}

func FromAdminCustomers(customers []services.CustomerListItem) []AdminCustomer {
	out := make([]AdminCustomer, 0, len(customers))
	for _, c := range customers {
		out = append(out, FromAdminCustomer(c))
	}
	return out
}

func FromAdminCustomerList(r *services.CustomerListResult) Paginated[AdminCustomer] {
	return Paginated[AdminCustomer]{
		Items:      FromAdminCustomers(r.Customers),
		Total:      r.Total,
		Page:       r.Page,
		Limit:      r.Limit,
		TotalPages: r.TotalPages,
	}
}

type CartItem struct {
	ProductID  int64   `json:"productId"`
	Title      string  `json:"title"`
	PacketSize *string `json:"packetSize"`
	ImageURL   *string `json:"imageUrl"`
	Price      int     `json:"price"`
	Quantity   int     `json:"quantity"`
}

type Cart struct {
	UpdatedAt *string    `json:"updatedAt"`
	Items     []CartItem `json:"items"`
}

func FromCart(c models.CustomerCart) Cart {
	items := make([]CartItem, 0, len(c.Items))
	for _, it := range c.Items {
		items = append(items, CartItem{
			ProductID:  it.ProductID,
			Title:      it.Title,
			PacketSize: utils.NullStr(it.PacketSize),
			ImageURL:   utils.NullStr(it.ImageURL),
			Price:      it.Price,
			Quantity:   it.Quantity,
		})
	}
	return Cart{UpdatedAt: utils.NullStr(c.UpdatedAt), Items: items}
}
