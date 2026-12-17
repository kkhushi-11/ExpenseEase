import { useState, useEffect } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend
} from "recharts";
import { getReportSummary, downloadReportCsv } from "../services/api";
import {
  PAYMENT_METHODS,
  formatCurrency,
  formatDate,
  formatMonthLabel,
  getCategoryColor,
  getCurrentMonthKey
} from "../utils/financeUtils";
import { DownloadIcon, PrinterIcon, FileTextIcon } from "./Icons";

const escapeHtml = (str) =>
  String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

export function ReportsView({ user, theme, onNotify }) {
  const [period, setPeriod] = useState("monthly");
  const [month, setMonth] = useState(getCurrentMonthKey);
  const [year, setYear] = useState(() => String(new Date().getFullYear()));
  const [paymentMethod, setPaymentMethod] = useState("All");
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  const isDark = theme === "dark";
  const gridColor = isDark
    ? "rgba(148, 163, 184, 0.12)"
    : "rgba(15, 23, 42, 0.08)";
  const tickColor = isDark ? "#94a3b8" : "#64748b";
  const tooltipStyle = {
    backgroundColor: isDark ? "#0f172a" : "#ffffff",
    border: `1px solid ${
      isDark ? "rgba(148, 163, 184, 0.22)" : "rgba(15, 23, 42, 0.12)"
    }`,
    borderRadius: "10px",
    color: isDark ? "#f8fafc" : "#0f172a"
  };

  useEffect(() => {
    let isMounted = true;

    getReportSummary({ period, month, year, paymentMethod })
      .then((data) => {
        if (isMounted) setReport(data);
      })
      .catch((err) => {
        if (isMounted) {
          onNotify(err.message || "Unable to load financial report.", "error");
        }
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [period, month, year, paymentMethod, onNotify]);

  const handlePeriodChange = (nextPeriod) => {
    setLoading(true);
    setPeriod(nextPeriod);
  };

  const handleMonthChange = (e) => {
    setLoading(true);
    setMonth(e.target.value);
  };

  const handleYearChange = (e) => {
    setLoading(true);
    setYear(e.target.value);
  };

  const handlePaymentChange = (e) => {
    setLoading(true);
    setPaymentMethod(e.target.value);
  };

  const handleExportCsv = async () => {
    try {
      setExporting(true);
      await downloadReportCsv({ period, month, year, paymentMethod });
      onNotify("CSV financial report downloaded.", "success");
    } catch (err) {
      onNotify(err.message || "Failed to export CSV.", "error");
    } finally {
      setExporting(false);
    }
  };

  const handlePrintPdf = () => {
    if (!report) return;
    const printWin = window.open("", "_blank", "width=920,height=720");
    if (!printWin) {
      onNotify("Please allow pop-ups to generate the PDF report.", "error");
      return;
    }

    const periodTitle =
      period === "yearly" ? `Year ${year}` : formatMonthLabel(month);

    const txRowsHtml = report.transactions
      .map(
        (t) => `
        <tr>
          <td>${escapeHtml(formatDate(t.date ? t.date.split("T")[0] : ""))}</td>
          <td>${escapeHtml(t.title)}</td>
          <td>${escapeHtml(t.category)}</td>
          <td>${escapeHtml(t.paymentMethod || "Unspecified")}</td>
          <td>${escapeHtml(t.type)}</td>
          <td style="text-align:right;font-weight:600;color:${
            t.type === "income" ? "#059669" : "#e11d48"
          }">${t.type === "income" ? "+" : "-"}${escapeHtml(
          formatCurrency(t.amount)
        )}</td>
        </tr>`
      )
      .join("");

    const catRowsHtml = report.categoryBreakdown
      .map(
        (c) => `
        <tr>
          <td>${escapeHtml(c.category)}</td>
          <td>${escapeHtml(c.type)}</td>
          <td>${c.count}</td>
          <td style="text-align:right;font-weight:600;">${escapeHtml(
            formatCurrency(c.amount)
          )}</td>
        </tr>`
      )
      .join("");

    printWin.document.write(`<!doctype html>
<html>
<head>
  <title>ExpenseEase Financial Report — ${escapeHtml(periodTitle)}</title>
  <style>
    body { font-family: Arial, sans-serif; color: #0f172a; padding: 32px; line-height: 1.5; }
    h1 { margin: 0 0 4px; font-size: 22px; }
    .meta { color: #475569; font-size: 13px; margin-bottom: 24px; }
    .grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 24px; }
    .card { border: 1px solid #cbd5e1; border-radius: 10px; padding: 12px; }
    .card small { display: block; color: #64748b; font-size: 12px; }
    .card strong { font-size: 18px; }
    h2 { font-size: 16px; margin: 22px 0 10px; border-bottom: 1px solid #e2e8f0; padding-bottom: 6px; }
    table { width: 100%; border-collapse: collapse; font-size: 12px; }
    th, td { padding: 8px 6px; border-bottom: 1px solid #e2e8f0; text-align: left; }
    th { background: #f8fafc; color: #475569; font-weight: 700; }
    @media print { body { padding: 12px; } }
  </style>
</head>
<body>
  <h1>ExpenseEase Financial Report</h1>
  <div class="meta">Account: ${escapeHtml(user.name)} · Period: ${escapeHtml(
      periodTitle
    )} · Payment Method: ${escapeHtml(paymentMethod)}</div>
  <div class="grid">
    <div class="card"><small>Total Income</small><strong style="color:#059669">${escapeHtml(
      formatCurrency(report.totalIncome)
    )}</strong></div>
    <div class="card"><small>Total Expenses</small><strong style="color:#e11d48">${escapeHtml(
      formatCurrency(report.totalExpenses)
    )}</strong></div>
    <div class="card"><small>Net Savings</small><strong>${escapeHtml(
      formatCurrency(report.netSavings)
    )}</strong></div>
    <div class="card"><small>Savings Rate</small><strong>${
      report.savingsRate
    }%</strong></div>
  </div>
  <h2>Category Breakdown</h2>
  <table>
    <thead><tr><th>Category</th><th>Type</th><th>Entries</th><th style="text-align:right">Total</th></tr></thead>
    <tbody>${
      catRowsHtml || '<tr><td colspan="4">No transactions for this period.</td></tr>'
    }</tbody>
  </table>
  <h2>Transactions (${report.transactionCount})</h2>
  <table>
    <thead><tr><th>Date</th><th>Title</th><th>Category</th><th>Method</th><th>Type</th><th style="text-align:right">Amount</th></tr></thead>
    <tbody>${
      txRowsHtml || '<tr><td colspan="6">No transactions for this period.</td></tr>'
    }</tbody>
  </table>
</body>
</html>`);
    printWin.document.close();
    printWin.focus();
    setTimeout(() => printWin.print(), 250);
  };

  const expenseCats = report
    ? report.categoryBreakdown.filter((c) => c.type === "expense")
    : [];

  return (
    <div className="reports-view page-transition">
      <section className="content-section">
        <div className="section-heading">
          <div>
            <div className="section-title-row">
              <h2>Financial Reports</h2>
              <span className="count-badge">
                {report ? report.transactionCount : 0} entries
              </span>
            </div>
            <p>
              Generate monthly and yearly summaries, inspect payment methods, and
              export CSV or PDF statements.
            </p>
          </div>

          <div className="report-export-actions">
            <button
              type="button"
              className="cancel-button icon-btn"
              onClick={handleExportCsv}
              disabled={exporting || loading}
            >
              <DownloadIcon size={15} />
              <span>{exporting ? "Exporting..." : "Export CSV"}</span>
            </button>
            <button
              type="button"
              className="add-button"
              onClick={handlePrintPdf}
              disabled={loading || !report}
            >
              <PrinterIcon size={15} />
              <span>PDF Report</span>
            </button>
          </div>
        </div>

        <div className="report-controls">
          <div className="type-switcher" role="group" aria-label="Report period">
            <button
              type="button"
              className={`type-pill ${period === "monthly" ? "active income" : ""}`}
              onClick={() => handlePeriodChange("monthly")}
            >
              Monthly Report
            </button>
            <button
              type="button"
              className={`type-pill ${period === "yearly" ? "active income" : ""}`}
              onClick={() => handlePeriodChange("yearly")}
            >
              Yearly Report
            </button>
          </div>

          {period === "monthly" ? (
            <input
              type="month"
              className="month-picker-input"
              value={month}
              onChange={handleMonthChange}
              aria-label="Select report month"
            />
          ) : (
            <select
              className="month-picker-input"
              value={year}
              onChange={handleYearChange}
              aria-label="Select report year"
            >
              {[0, 1, 2, 3, 4].map((offset) => {
                const y = String(new Date().getFullYear() - offset);
                return (
                  <option key={y} value={y}>
                    {y}
                  </option>
                );
              })}
            </select>
          )}

          <select
            className="month-picker-input"
            value={paymentMethod}
            onChange={handlePaymentChange}
            aria-label="Filter report by payment method"
          >
            <option value="All">All Payment Methods</option>
            {PAYMENT_METHODS.map((pm) => (
              <option key={pm} value={pm}>
                {pm}
              </option>
            ))}
          </select>
        </div>
      </section>

      {loading ? (
        <div className="kpi-grid kpi-grid--4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="summary-card">
              <div className="skeleton-box" style={{ height: 84, width: "100%" }} />
            </div>
          ))}
        </div>
      ) : report ? (
        <>
          <section className="kpi-grid kpi-grid--4">
            <div className="summary-card">
              <p>Period Income</p>
              <h2 className="income">{formatCurrency(report.totalIncome)}</h2>
              <span className="card-meta">
                {period === "yearly" ? year : formatMonthLabel(month)}
              </span>
            </div>

            <div className="summary-card">
              <p>Period Expenses</p>
              <h2 className="expense">{formatCurrency(report.totalExpenses)}</h2>
              <span className="card-meta">
                {report.transactionCount} transactions
              </span>
            </div>

            <div className="summary-card">
              <p>Net Savings</p>
              <h2 className={report.netSavings >= 0 ? "income" : "expense"}>
                {formatCurrency(report.netSavings)}
              </h2>
              <span className="card-meta">Income minus expenses</span>
            </div>

            <div className="summary-card">
              <p>Savings Rate</p>
              <h2>{report.savingsRate}%</h2>
              <span className="card-meta">Share of income retained</span>
            </div>
          </section>

          {period === "yearly" && report.monthlyBreakdown.length > 0 && (
            <section className="analytics-card">
              <h2>Monthly Income vs Expenses ({year})</h2>
              <p>Month-by-month breakdown for the selected year</p>
              <div className="chart-wrapper">
                <ResponsiveContainer width="100%" height={290}>
                  <BarChart
                    data={report.monthlyBreakdown.map((m) => ({
                      ...m,
                      label: formatMonthLabel(m.month)
                    }))}
                    margin={{ top: 18, right: 12, left: 0, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                    <XAxis
                      dataKey="label"
                      stroke={tickColor}
                      tick={{ fill: tickColor, fontSize: 12 }}
                    />
                    <YAxis
                      stroke={tickColor}
                      tick={{ fill: tickColor, fontSize: 12 }}
                      tickFormatter={(v) =>
                        `₹${v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}`
                      }
                    />
                    <Tooltip
                      formatter={(val, name) => [
                        formatCurrency(val),
                        name === "income" ? "Income" : "Expenses"
                      ]}
                      contentStyle={tooltipStyle}
                    />
                    <Legend />
                    <Bar dataKey="income" name="Income" fill="#10b981" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="expenses" name="Expenses" fill="#f43f5e" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>
          )}

          <div className="insights-grid">
            <section className="content-section">
              <div className="insight-header">
                <div>
                  <h3>Expense Category Breakdown</h3>
                  <p>Spending totals grouped by category</p>
                </div>
                <FileTextIcon size={18} />
              </div>

              {expenseCats.length === 0 ? (
                <div className="empty-state">
                  <p>No expenses recorded for this period.</p>
                </div>
              ) : (
                <div className="breakdown-list" style={{ marginTop: 18 }}>
                  {expenseCats.map((cat) => {
                    const share =
                      report.totalExpenses > 0
                        ? Math.round((cat.amount / report.totalExpenses) * 100)
                        : 0;
                    const color = getCategoryColor(cat.category);

                    return (
                      <div className="breakdown-row" key={cat.category}>
                        <div className="breakdown-meta">
                          <span className="breakdown-name">
                            <span
                              className="breakdown-dot"
                              style={{ backgroundColor: color }}
                            />
                            {cat.category} ({cat.count})
                          </span>
                          <span className="breakdown-values">
                            {formatCurrency(cat.amount)} · {share}%
                          </span>
                        </div>
                        <div className="breakdown-track">
                          <div
                            className="breakdown-fill"
                            style={{ width: `${share}%`, backgroundColor: color }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            <section className="content-section">
              <div className="insight-header">
                <div>
                  <h3>Payment Method Breakdown</h3>
                  <p>Volume across Cash, UPI, Bank Transfer, and Card</p>
                </div>
              </div>

              {report.paymentMethodBreakdown.length === 0 ? (
                <div className="empty-state">
                  <p>No payment method data for this period.</p>
                </div>
              ) : (
                <div className="history-list" style={{ marginTop: 18 }}>
                  {report.paymentMethodBreakdown.map((pm) => (
                    <div className="settings-row" key={pm.paymentMethod}>
                      <div>
                        <strong>{pm.paymentMethod}</strong>
                        <span style={{ display: "block", fontSize: 12 }}>
                          {pm.count} {pm.count === 1 ? "entry" : "entries"}
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="income" style={{ display: "block" }}>
                          +{formatCurrency(pm.income)}
                        </span>
                        <span className="expense" style={{ display: "block" }}>
                          -{formatCurrency(pm.expenses)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </>
      ) : null}
    </div>
  );
}
