using System.Globalization;
using System.Net;
using System.Text;
using MtkApi.Application.Abstractions;
using MtkApi.Application.DTOs;

namespace MtkApi.Infrastructure.Reporting;

/// <summary>
/// Strategy Pattern: xuất hóa đơn định dạng HTML (dễ mở rộng thêm PDF renderer mà không sửa AdminService).
/// </summary>
public sealed class HtmlInvoiceRenderer : IInvoiceRenderer
{
    private static readonly CultureInfo ViCulture = new("vi-VN");

    public string RenderHtml(IDictionary<string, object> order, IReadOnlyList<IDictionary<string, object>> items)
    {
        static string Encode(object? v) => WebUtility.HtmlEncode(v?.ToString() ?? string.Empty);
        static string Money(object v) => string.Format(ViCulture, "{0:N0} đ", v);

        var sb = new StringBuilder("<!doctype html><meta charset=utf-8><title>Hóa đơn</title>")
            .Append("<style>body{font-family:sans-serif;max-width:700px;margin:24px auto}table{width:100%;border-collapse:collapse}")
            .Append("td,th{border:1px solid #999;padding:6px}.r{text-align:right}</style>")
            .Append($"<h2>SECONDHAND MTK — HÓA ĐƠN {Encode(order["order_code"])}</h2>")
            .Append($"<p>Ngày: {((DateTime)order["created_at"]).ToLocalTime():dd/MM/yyyy HH:mm}<br>")
            .Append($"Người nhận: {Encode(order["receiver_name"])} — {Encode(order["receiver_phone"])}<br>")
            .Append($"Địa chỉ: {Encode(order["shipping_address"])}<br>")
            .Append($"Trạng thái: {Encode(order["order_status"])}</p>")
            .Append("<table><tr><th>Sản phẩm</th><th>SL</th><th>Đơn giá</th><th>Thành tiền</th></tr>");

        foreach (var item in items)
        {
            sb.Append($"<tr><td>{Encode(item["product_name"])}</td><td class=r>{item["quantity"]}</td>")
              .Append($"<td class=r>{Money(item["unit_price"])}</td><td class=r>{Money(item["line_total"])}</td></tr>");
        }

        sb.Append($"<tr><th colspan=3 class=r>Tổng cộng</th><th class=r>{Money(order["total_amount"])}</th></tr></table>");
        return sb.ToString();
    }
}

/// <summary>
/// Strategy Pattern: xuất báo cáo doanh thu định dạng CSV (mở bằng Excel).
/// </summary>
public sealed class CsvSalesReportExporter : ISalesReportExporter
{
    public string Format => "csv";

    public SalesReportResult Export(IReadOnlyList<IDictionary<string, object>> rows)
    {
        var sb = new StringBuilder("Mã đơn,Ngày,Người nhận,Trạng thái,Tổng tiền\n");
        foreach (var r in rows)
        {
            sb.Append($"{r["order_code"]},{((DateTime)r["created_at"]).ToLocalTime():yyyy-MM-dd HH:mm},\"{r["receiver_name"]}\",{r["order_status"]},{r["total_amount"]:0}\n");
        }

        var bytes = Encoding.UTF8.GetPreamble().Concat(Encoding.UTF8.GetBytes(sb.ToString())).ToArray();
        return new SalesReportResult(bytes, "text/csv", "bao-cao-doanh-thu.csv");
    }
}
