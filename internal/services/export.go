package services

import (
	"database/sql"

	"github.com/daisonth/aclsons-go/internal/models"
	"github.com/xuri/excelize/v2"
)

func nullStrOrEmpty(s sql.NullString) string {
	if !s.Valid {
		return ""
	}
	return s.String
}

func yesNo(b bool) string {
	if b {
		return "Yes"
	}
	return "No"
}

func headerStyle(f *excelize.File) int {
	id, _ := f.NewStyle(&excelize.Style{
		Font: &excelize.Font{Bold: true},
		Fill: excelize.Fill{Type: "pattern", Pattern: 1, Color: []string{"#F3F4F6"}},
	})
	return id
}

// freezeHeaderRow keeps row 1 visible while scrolling — standard spreadsheet ergonomics for a data export.
func freezeHeaderRow(f *excelize.File, sheet string) {
	f.SetPanes(sheet, &excelize.Panes{Freeze: true, YSplit: 1, TopLeftCell: "A2", ActivePane: "bottomLeft"})
}

// BuildProductsExcel renders one row per product — whatever ProductService.ListForExport
// returned already reflects the caller's search/category/sort/active filters.
func BuildProductsExcel(products []models.Product) (*excelize.File, error) {
	f := excelize.NewFile()
	sheet := "Products"
	f.SetSheetName("Sheet1", sheet)

	headers := []interface{}{
		"Sl. No", "Code", "Title", "Description", "Packet Size", "Category",
		"Price (Rs)", "Active", "Featured", "Created At",
	}
	if err := f.SetSheetRow(sheet, "A1", &headers); err != nil {
		return nil, err
	}
	style := headerStyle(f)
	f.SetCellStyle(sheet, "A1", "J1", style)

	for i, p := range products {
		cell, _ := excelize.CoordinatesToCellName(1, i+2)
		row := []interface{}{
			i + 1,
			p.ProductCode,
			p.Title,
			nullStrOrEmpty(p.Description),
			nullStrOrEmpty(p.PacketSize),
			nullStrOrEmpty(p.CategoryName),
			float64(p.Price) / 100,
			yesNo(p.Active),
			yesNo(p.IsFeatured),
			p.CreatedAt,
		}
		if err := f.SetSheetRow(sheet, cell, &row); err != nil {
			return nil, err
		}
	}

	widths := map[string]float64{"A": 7, "B": 10, "C": 30, "D": 40, "E": 14, "F": 16, "G": 12, "H": 9, "I": 9, "J": 19}
	for col, w := range widths {
		f.SetColWidth(sheet, col, col, w)
	}
	freezeHeaderRow(f, sheet)
	f.SetActiveSheet(0)

	return f, nil
}

// BuildOrdersExcel renders one row per order (order-level summary, not line items).
func BuildOrdersExcel(orders []models.Order) (*excelize.File, error) {
	f := excelize.NewFile()
	sheet := "Orders"
	f.SetSheetName("Sheet1", sheet)

	headers := []interface{}{
		"Sl. No", "Order #", "Date", "Type", "Status", "Customer", "Phone", "Email",
		"Address", "City", "State", "Pincode",
		"Subtotal (Rs)", "Delivery Fee (Rs)", "Total (Rs)",
		"Customer Notes", "Admin Notes",
	}
	if err := f.SetSheetRow(sheet, "A1", &headers); err != nil {
		return nil, err
	}
	style := headerStyle(f)
	f.SetCellStyle(sheet, "A1", "Q1", style)

	for i, o := range orders {
		cell, _ := excelize.CoordinatesToCellName(1, i+2)
		row := []interface{}{
			i + 1,
			o.OrderNumber,
			o.CreatedAt,
			o.OrderType,
			o.OrderStatus,
			o.ShopperName,
			o.PhoneNumber,
			nullStrOrEmpty(o.Email),
			nullStrOrEmpty(o.Address),
			nullStrOrEmpty(o.City),
			nullStrOrEmpty(o.State),
			nullStrOrEmpty(o.Pincode),
			float64(o.Subtotal) / 100,
			float64(o.DeliveryFee) / 100,
			float64(o.Total) / 100,
			nullStrOrEmpty(o.Notes),
			nullStrOrEmpty(o.AdminNotes),
		}
		if err := f.SetSheetRow(sheet, cell, &row); err != nil {
			return nil, err
		}
	}

	widths := map[string]float64{
		"A": 7, "B": 20, "C": 19, "D": 10, "E": 12, "F": 20, "G": 14,
		"H": 30, "I": 14, "J": 14, "K": 10,
		"L": 13, "M": 15, "N": 12, "O": 30, "P": 30,
	}
	for col, w := range widths {
		f.SetColWidth(sheet, col, col, w)
	}
	freezeHeaderRow(f, sheet)
	f.SetActiveSheet(0)

	return f, nil
}
