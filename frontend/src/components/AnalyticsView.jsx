import {
  BarChart,
  Bar,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend
} from "recharts";
import {
  PAYMENT_METHOD_COLORS,
  formatCurrency,
  formatDate,
  getCategoryColor,
  getCurrentMonthKey,
  getPreviousMonthKey,
  formatMonthLabel,
  buildMonthlySeries,
  buildCategoryData
} from "../utils/financeUtils";
import {
  WalletIcon,
  TrendUpIcon,
  TrendDownIcon,
  AnalyticsIcon,
  SparklesIcon,
  AlertTriangleIcon,
  CheckCircleIcon,
  CreditCardIcon
} from "./Icons";

export function AnalyticsView({ transactions, insights, loading, theme }) {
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
    color: isDark ? "#f8fafc" : "#0f172a",
    boxShadow: "0 12px 24px rgba(0, 0, 0, 0.2)"
  };

  const totalIncome = transactions
    .filter((i) => i.type === "income")
    .reduce((sum, i) => sum + Number(i.amount), 0);
  const totalExpenses = transactions
    .filter((i) => i.type === "expense")
    .reduce((sum, i) => sum + Number(i.amount), 0);

  const monthlySeries = buildMonthlySeries(transactions);
  const categoryData = buildCategoryData(transactions);
  const highestCategory = categoryData[0] || null;
  const avgMonthlyExpense =
    monthlySeries.length > 0 ? totalExpenses / monthlySeries.length : 0;

  // Payment method distribution for expenses
  const paymentBreakdown = transactions
    .filter((i) => i.type === "expense")
    .reduce((acc, item) => {
      const method = item.paymentMethod || "Unspecified";
      const existing = acc.find((p) => p.name === method);
      if (existing) {
        existing.value += Number(item.amount);
        existing.count += 1;
      } else {
        acc.push({ name: method, value: Number(item.amount), count: 1 });
      }
      return acc;
    }, [])
    .sort((a, b) => b.value - a.value);

  const currentKey = getCurrentMonthKey();
  const prevKey = getPreviousMonthKey(currentKey);

  const sumForMonth = (monthKey, type) =>
    transactions
      .filter(
        (item) =>
          item.type === type && item.date && item.date.startsWith(monthKey)
      )
      .reduce((sum, item) => sum + Number(item.amount), 0);

  const curIncome = sumForMonth(currentKey, "income");
  const curExpense = sumForMonth(currentKey, "expense");
  const prevIncome = sumForMonth(prevKey, "income");
  const prevExpense = sumForMonth(prevKey, "expense");

  const expenseDeltaPct =
    prevExpense > 0
      ? Math.round(((curExpense - prevExpense) / prevExpense) * 100)
      : null;

  if (loading) {
    return (
      <div className="analytics-view page-transition">
        <div className="kpi-grid kpi-grid--4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="summary-card">
              <div className="skeleton-box" style={{ height: 76, width: "100%" }} />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="analytics-view page-transition">
      {/* Financial Summary Cards */}
      <section className="kpi-grid kpi-grid--4" aria-label="Analytics highlights">
        <div className="summary-card">
          <div className="card-top">
            <p>Net Cashflow</p>
            <span className="card-icon card-icon--emerald">
              <WalletIcon size={18} />
            </span>
          </div>
          <h2>{formatCurrency(totalIncome - totalExpenses)}</h2>
          <div className="card-footer">
            <span className="card-meta">All-time net</span>
          </div>
        </div>

        <div className="summary-card">
          <div className="card-top">
            <p>Highest Spending</p>
            <span className="card-icon card-icon--expense">
              <TrendDownIcon size={18} />
            </span>
          </div>
          <h2>{highestCategory ? highestCategory.name : "—"}</h2>
          <div className="card-footer">
            <span className="negative">
              {highestCategory
                ? formatCurrency(highestCategory.value)
                : "No expense data"}
            </span>
          </div>
        </div>

        <div className="summary-card">
          <div className="card-top">
            <p>Avg Monthly Spend</p>
            <span className="card-icon card-icon--info">
              <AnalyticsIcon size={18} />
            </span>
          </div>
          <h2>{formatCurrency(avgMonthlyExpense)}</h2>
          <div className="card-footer">
            <span className="card-meta">
              Across {monthlySeries.length}{" "}
              {monthlySeries.length === 1 ? "month" : "months"}
            </span>
          </div>
        </div>

        <div className="summary-card">
          <div className="card-top">
            <p>Month-over-Month</p>
            <span className="card-icon card-icon--income">
              <TrendUpIcon size={18} />
            </span>
          </div>
          <h2>
            {expenseDeltaPct === null
              ? "—"
              : `${expenseDeltaPct > 0 ? "+" : ""}${expenseDeltaPct}%`}
          </h2>
          <div className="card-footer">
            <span className="card-meta">
              {expenseDeltaPct === null
                ? "Need prior month data"
                : "Expense change vs last month"}
            </span>
          </div>
        </div>
      </section>

      {/* Smart Spending Insights (Unusual Expenses & Saving Suggestions) */}
      <div className="insights-grid">
        <section className="content-section insight-card">
          <div className="insight-header">
            <div>
              <div className="section-title-row">
                <AlertTriangleIcon size={18} />
                <h2>Unusual Expense Detection</h2>
              </div>
              <p>Rule-based flags for expenses significantly above your baseline</p>
            </div>
          </div>

          {!insights || insights.unusualExpenses.length === 0 ? (
            <div className="empty-state" style={{ padding: "24px 12px" }}>
              <CheckCircleIcon size={22} />
              <p className="empty-state-title">No unusual spikes detected</p>
              <p>Your expenses align with your typical category spending averages.</p>
            </div>
          ) : (
            <div className="history-list" style={{ marginTop: 16 }}>
              {insights.unusualExpenses.map((item) => (
                <div className="insight-alert-card" key={item.id}>
                  <div className="insight-alert-top">
                    <strong>{item.title}</strong>
                    <span className="expense" style={{ fontWeight: 700 }}>
                      {formatCurrency(item.amount)}
                    </span>
                  </div>
                  <p>{item.reason}</p>
                  <small>
                    {item.category} · {formatDate(item.date)}
                  </small>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="content-section insight-card">
          <div className="insight-header">
            <div>
              <div className="section-title-row">
                <SparklesIcon size={18} />
                <h2>Saving Suggestions</h2>
              </div>
              <p>Personalized recommendations based on your live ledger</p>
            </div>
          </div>

          {!insights || insights.suggestions.length === 0 ? (
            <div className="empty-state" style={{ padding: "24px 12px" }}>
              <p className="empty-state-title">Keep recording transactions</p>
              <p>
                Add more income, expenses, or budgets to generate personalized
                saving tips.
              </p>
            </div>
          ) : (
            <div className="history-list" style={{ marginTop: 16 }}>
              {insights.suggestions.map((tip) => (
                <div className="suggestion-card" key={tip.id}>
                  <strong>{tip.title}</strong>
                  <p>{tip.detail}</p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Income vs Expenses Bar Chart & Monthly Spending Trends Area Chart */}
      <div className="insights-grid">
        <section className="analytics-card insight-card">
          <div className="insight-header">
            <div>
              <h2>Income vs Expenses</h2>
              <p>Side-by-side monthly comparison</p>
            </div>
          </div>

          {monthlySeries.length > 0 ? (
            <div className="chart-wrapper">
              <ResponsiveContainer width="100%" height={300}>
                <BarChart
                  data={monthlySeries}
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
                    formatter={(value, name) => [
                      formatCurrency(value),
                      name === "income" ? "Income" : "Expenses"
                    ]}
                    contentStyle={tooltipStyle}
                  />
                  <Legend
                    wrapperStyle={{ fontSize: "13px", paddingTop: "10px" }}
                  />
                  <Bar
                    dataKey="income"
                    name="Income"
                    fill="#10b981"
                    radius={[6, 6, 0, 0]}
                  />
                  <Bar
                    dataKey="expenses"
                    name="Expenses"
                    fill="#f43f5e"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="empty-state empty-state--chart">
              <p>No transactions available for monthly comparison.</p>
            </div>
          )}
        </section>

        <section className="analytics-card insight-card">
          <div className="insight-header">
            <div>
              <h2>Monthly Spending Trends</h2>
              <p>Expense &amp; net savings trajectory</p>
            </div>
          </div>

          {monthlySeries.length > 0 ? (
            <div className="chart-wrapper">
              <ResponsiveContainer width="100%" height={300}>
                <AreaChart
                  data={monthlySeries}
                  margin={{ top: 18, right: 12, left: 0, bottom: 4 }}
                >
                  <defs>
                    <linearGradient id="trendExp" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#f43f5e" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="trendSav" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#14b8a6" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#14b8a6" stopOpacity={0} />
                    </linearGradient>
                  </defs>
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
                    formatter={(value, name) => [
                      formatCurrency(value),
                      name === "expenses" ? "Expenses" : "Net Savings"
                    ]}
                    contentStyle={tooltipStyle}
                  />
                  <Legend
                    wrapperStyle={{ fontSize: "13px", paddingTop: "10px" }}
                  />
                  <Area
                    type="monotone"
                    dataKey="expenses"
                    name="Expenses"
                    stroke="#f43f5e"
                    strokeWidth={2.2}
                    fillOpacity={1}
                    fill="url(#trendExp)"
                  />
                  <Area
                    type="monotone"
                    dataKey="savings"
                    name="Net Savings"
                    stroke="#14b8a6"
                    strokeWidth={2.2}
                    fillOpacity={1}
                    fill="url(#trendSav)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="empty-state empty-state--chart">
              <p>No spending trend data available yet.</p>
            </div>
          )}
        </section>
      </div>

      {/* Category Pie Chart + Payment Method & Monthly Comparison */}
      <div className="insights-grid">
        <section className="analytics-card insight-card">
          <div className="insight-header">
            <div>
              <h2>Category-wise Expense Chart</h2>
              <p>Share of total expenses by category</p>
            </div>
          </div>

          {categoryData.length > 0 ? (
            <div className="chart-wrapper">
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={categoryData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="48%"
                    innerRadius={64}
                    outerRadius={100}
                    paddingAngle={4}
                    cornerRadius={6}
                    stroke="none"
                  >
                    {categoryData.map((entry) => (
                      <Cell
                        key={entry.name}
                        fill={getCategoryColor(entry.name)}
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value) => [formatCurrency(value), "Spent"]}
                    contentStyle={tooltipStyle}
                  />
                  <Legend
                    verticalAlign="bottom"
                    iconType="circle"
                    iconSize={8}
                    wrapperStyle={{ fontSize: "13px", paddingTop: "10px" }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="empty-state empty-state--chart">
              <p>No expense data available yet.</p>
            </div>
          )}
        </section>

        <section className="content-section insight-card">
          <div className="insight-header">
            <div>
              <div className="section-title-row">
                <CreditCardIcon size={18} />
                <h2>Payment Methods &amp; Monthly Comparison</h2>
              </div>
              <p>Expense split by payment channel and month-over-month totals</p>
            </div>
          </div>

          {paymentBreakdown.length > 0 ? (
            <div className="breakdown-list" style={{ marginTop: 18 }}>
              {paymentBreakdown.map((pm) => {
                const share =
                  totalExpenses > 0
                    ? Math.round((pm.value / totalExpenses) * 100)
                    : 0;
                const color = PAYMENT_METHOD_COLORS[pm.name] || "#94a3b8";

                return (
                  <div className="breakdown-row" key={pm.name}>
                    <div className="breakdown-meta">
                      <span className="breakdown-name">
                        <span
                          className="breakdown-dot"
                          style={{ backgroundColor: color }}
                        />
                        {pm.name} ({pm.count})
                      </span>
                      <span className="breakdown-values">
                        {formatCurrency(pm.value)} ({share}%)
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
          ) : (
            <div className="empty-state">
              <p>No payment method breakdown yet.</p>
            </div>
          )}

          <div className="monthly-compare-box">
            <div className="compare-col">
              <span className="compare-month">{formatMonthLabel(prevKey)}</span>
              <div className="compare-line">
                <span>Income</span>
                <strong className="income">{formatCurrency(prevIncome)}</strong>
              </div>
              <div className="compare-line">
                <span>Expenses</span>
                <strong className="expense">{formatCurrency(prevExpense)}</strong>
              </div>
            </div>

            <div className="compare-col">
              <span className="compare-month">{formatMonthLabel(currentKey)}</span>
              <div className="compare-line">
                <span>Income</span>
                <strong className="income">{formatCurrency(curIncome)}</strong>
              </div>
              <div className="compare-line">
                <span>Expenses</span>
                <strong className="expense">{formatCurrency(curExpense)}</strong>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
