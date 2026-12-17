import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from "recharts";
import {
  formatCurrency,
  formatDate,
  getGreeting,
  getFormattedToday,
  getCategoryColor,
  getCurrentMonthKey,
  buildMonthlySeries,
  buildCategoryData
} from "../utils/financeUtils";
import {
  WalletIcon,
  TrendUpIcon,
  TrendDownIcon,
  SavingsIcon,
  PlusIcon,
  CategoryIcon,
  EditIcon,
  TrashIcon,
  ChevronRightIcon,
  CalendarIcon,
  SparklesIcon,
  TargetIcon,
  AlertTriangleIcon
} from "./Icons";

export function DashboardView({
  user,
  transactions,
  goals = [],
  insights = null,
  loading,
  theme,
  onAddClick,
  onEditTransaction,
  onDeleteTransaction,
  onNavigate
}) {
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

  const incomeList = transactions.filter((item) => item.type === "income");
  const expenseList = transactions.filter((item) => item.type === "expense");

  const totalIncome = incomeList.reduce(
    (sum, item) => sum + Number(item.amount),
    0
  );
  const totalExpenses = expenseList.reduce(
    (sum, item) => sum + Number(item.amount),
    0
  );
  const balance = totalIncome - totalExpenses;

  const currentMonthKey = getCurrentMonthKey();
  const thisMonthTransactions = transactions.filter(
    (item) => item.date && item.date.startsWith(currentMonthKey)
  );
  const monthlyIncome = thisMonthTransactions
    .filter((item) => item.type === "income")
    .reduce((sum, item) => sum + Number(item.amount), 0);
  const monthlyExpenses = thisMonthTransactions
    .filter((item) => item.type === "expense")
    .reduce((sum, item) => sum + Number(item.amount), 0);
  const monthlySavings = monthlyIncome - monthlyExpenses;
  const monthlySavingsRate =
    monthlyIncome > 0
      ? Math.round((monthlySavings / monthlyIncome) * 100)
      : 0;

  const totalFlow = totalIncome + totalExpenses;
  const incomePercent =
    totalFlow > 0 ? Math.round((totalIncome / totalFlow) * 100) : 0;
  const expensePercent =
    totalFlow > 0 ? Math.round((totalExpenses / totalFlow) * 100) : 0;

  const monthlySeries = buildMonthlySeries(transactions);
  const categoryData = buildCategoryData(transactions);
  const topCategory = categoryData[0] || null;
  const recentTransactions = transactions.slice(0, 5);
  const avgExpense =
    expenseList.length > 0 ? totalExpenses / expenseList.length : 0;

  if (loading) {
    return (
      <div className="dashboard-view page-transition">
        <div className="kpi-grid kpi-grid--4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="summary-card">
              <div className="skeleton-box" style={{ height: 18, width: "50%" }} />
              <div
                className="skeleton-box"
                style={{ height: 34, width: "75%", margin: "16px 0" }}
              />
              <div className="skeleton-box" style={{ height: 14, width: "60%" }} />
            </div>
          ))}
        </div>
        <div className="insights-grid">
          <div className="content-section">
            <div className="skeleton-box" style={{ height: 260, width: "100%" }} />
          </div>
          <div className="content-section">
            <div className="skeleton-box" style={{ height: 260, width: "100%" }} />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard-view page-transition">
      {/* Welcome Banner */}
      <section className="welcome-banner">
        <div>
          <span className="welcome-date">
            <CalendarIcon size={14} />
            <span>{getFormattedToday()}</span>
          </span>
          <h2 className="welcome-title">
            {getGreeting()}, {user.name}
          </h2>
          <p className="welcome-subtitle">
            {transactions.length > 0
              ? `You have ${transactions.length} recorded ${
                  transactions.length === 1 ? "transaction" : "transactions"
                } across your ledger.`
              : "Start by adding your first income or expense to unlock live insights."}
          </p>
        </div>

        <button type="button" className="add-button" onClick={onAddClick}>
          <PlusIcon size={16} />
          <span>Quick Add Transaction</span>
        </button>
      </section>

      {/* 4 KPI Summary Cards */}
      <section className="kpi-grid kpi-grid--4" aria-label="Financial summary">
        <div className="summary-card balance">
          <div className="card-top">
            <p>Total Balance</p>
            <span className="card-icon card-icon--emerald">
              <WalletIcon size={19} />
            </span>
          </div>
          <h2>{formatCurrency(balance)}</h2>
          <div className="card-footer">
            <span className="card-meta">Net available</span>
            <span
              className={`status-badge ${
                balance >= 0 ? "status-badge--positive" : "status-badge--negative"
              }`}
            >
              {balance >= 0 ? "Positive" : "Deficit"}
            </span>
          </div>
        </div>

        <div className="summary-card">
          <div className="card-top">
            <p>Total Income</p>
            <span className="card-icon card-icon--income">
              <TrendUpIcon size={19} />
            </span>
          </div>
          <h2>{formatCurrency(totalIncome)}</h2>
          <div className="card-footer">
            <span className="positive">↑ Income received</span>
            <span className="count-pill">{incomeList.length} entries</span>
          </div>
        </div>

        <div className="summary-card">
          <div className="card-top">
            <p>Total Expenses</p>
            <span className="card-icon card-icon--expense">
              <TrendDownIcon size={19} />
            </span>
          </div>
          <h2>{formatCurrency(totalExpenses)}</h2>
          <div className="card-footer">
            <span className="negative">↓ Money spent</span>
            <span className="count-pill">{expenseList.length} entries</span>
          </div>
        </div>

        <div className="summary-card">
          <div className="card-top">
            <p>Monthly Savings</p>
            <span className="card-icon card-icon--info">
              <SavingsIcon size={19} />
            </span>
          </div>
          <h2>{formatCurrency(monthlySavings)}</h2>
          <div className="card-footer">
            <span className={monthlySavings >= 0 ? "positive" : "negative"}>
              {monthlyIncome > 0
                ? `${monthlySavingsRate}% savings rate`
                : "This month"}
            </span>
            <span className="count-pill">
              {thisMonthTransactions.length} this mo
            </span>
          </div>
        </div>
      </section>

      {/* Trend & Category Charts */}
      <div className="insights-grid">
        <section className="content-section insight-card">
          <div className="insight-header">
            <div>
              <h3>Monthly Spending Trend</h3>
              <p>Income vs expenses across recorded months</p>
            </div>
            <button
              type="button"
              className="link-btn"
              onClick={() => onNavigate("analytics")}
            >
              <span>Full Analytics</span>
              <ChevronRightIcon size={14} />
            </button>
          </div>

          {monthlySeries.length > 0 ? (
            <div className="chart-wrapper">
              <ResponsiveContainer width="100%" height={260}>
                <AreaChart
                  data={monthlySeries}
                  margin={{ top: 16, right: 12, left: 0, bottom: 4 }}
                >
                  <defs>
                    <linearGradient id="incomeGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="expenseGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#f43f5e" stopOpacity={0} />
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
                      name === "income" ? "Income" : "Expenses"
                    ]}
                    contentStyle={tooltipStyle}
                  />
                  <Area
                    type="monotone"
                    dataKey="income"
                    stroke="#10b981"
                    strokeWidth={2.2}
                    fillOpacity={1}
                    fill="url(#incomeGrad)"
                  />
                  <Area
                    type="monotone"
                    dataKey="expenses"
                    stroke="#f43f5e"
                    strokeWidth={2.2}
                    fillOpacity={1}
                    fill="url(#expenseGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="empty-state empty-state--chart">
              <p>Add transactions to visualize monthly income &amp; spending trends.</p>
            </div>
          )}
        </section>

        <section className="content-section insight-card">
          <div className="insight-header">
            <div>
              <h3>Category Breakdown</h3>
              <p>Where your expenses are distributed</p>
            </div>
            {totalExpenses > 0 && (
              <span className="count-pill">{formatCurrency(totalExpenses)}</span>
            )}
          </div>

          {categoryData.length > 0 ? (
            <div className="category-donut-layout">
              <div className="donut-box">
                <ResponsiveContainer width="100%" height={220}>
                  <PieChart>
                    <Pie
                      data={categoryData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={56}
                      outerRadius={86}
                      paddingAngle={4}
                      cornerRadius={5}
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
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="breakdown-list">
                {categoryData.slice(0, 5).map((cat) => {
                  const share =
                    totalExpenses > 0
                      ? Math.round((cat.value / totalExpenses) * 100)
                      : 0;
                  const color = getCategoryColor(cat.name);

                  return (
                    <div className="breakdown-row" key={cat.name}>
                      <div className="breakdown-meta">
                        <span className="breakdown-name">
                          <span
                            className="breakdown-dot"
                            style={{ backgroundColor: color }}
                          />
                          {cat.name}
                        </span>
                        <span className="breakdown-values">
                          {formatCurrency(cat.value)} · {share}%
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
            </div>
          ) : (
            <div className="empty-state empty-state--chart">
              <p>No expense data available yet.</p>
            </div>
          )}
        </section>
      </div>

      {/* Smart Spending Insights & Savings Goals Preview */}
      <div className="insights-grid">
        <section className="content-section">
          <div className="insight-header">
            <div>
              <div className="section-title-row">
                <SparklesIcon size={18} />
                <h3>Smart Spending Insights</h3>
              </div>
              <p>Rule-based analysis from your actual spending patterns</p>
            </div>
            <button
              type="button"
              className="link-btn"
              onClick={() => onNavigate("analytics")}
            >
              <span>Details</span>
              <ChevronRightIcon size={14} />
            </button>
          </div>

          <div className="insights-stats">
            <div className="insight-stat-box">
              <span>Top Category</span>
              <strong>{topCategory ? topCategory.name : "—"}</strong>
              <small>
                {topCategory
                  ? formatCurrency(topCategory.value)
                  : "No expenses yet"}
              </small>
            </div>

            <div className="insight-stat-box">
              <span>Average Expense</span>
              <strong>{formatCurrency(avgExpense)}</strong>
              <small>Across {expenseList.length} entries</small>
            </div>

            <div className="insight-stat-box">
              <span>Unusual Flags</span>
              <strong>
                {insights ? insights.unusualExpenses.length : 0}
              </strong>
              <small>Outlier transactions</small>
            </div>
          </div>

          {insights && insights.suggestions.length > 0 && (
            <div className="insight-tip-box">
              <AlertTriangleIcon size={16} />
              <div>
                <strong>{insights.suggestions[0].title}:</strong>{" "}
                <span>{insights.suggestions[0].detail}</span>
              </div>
            </div>
          )}

          <div className="overview">
            <div className="overview-item">
              <div className="overview-label-row">
                <span>Income vs Expenses Ratio</span>
                <strong>
                  {incomePercent}% / {expensePercent}%
                </strong>
              </div>
              <div className="progress">
                <div
                  className="income-bar"
                  style={{ width: `${incomePercent}%` }}
                />
              </div>
            </div>
          </div>
        </section>

        <section className="content-section">
          <div className="insight-header">
            <div>
              <div className="section-title-row">
                <TargetIcon size={18} />
                <h3>Savings Goals</h3>
              </div>
              <p>Progress toward your active financial targets</p>
            </div>
            <button
              type="button"
              className="link-btn"
              onClick={() => onNavigate("goals")}
            >
              <span>Manage Goals</span>
              <ChevronRightIcon size={14} />
            </button>
          </div>

          {goals.length === 0 ? (
            <div className="empty-state" style={{ padding: "24px 12px" }}>
              <p>No savings goals created yet.</p>
              <button
                type="button"
                className="cancel-button"
                onClick={() => onNavigate("goals")}
              >
                Create a Goal
              </button>
            </div>
          ) : (
            <div className="breakdown-list" style={{ marginTop: 18 }}>
              {goals.slice(0, 3).map((goal) => {
                const pct =
                  goal.targetAmount > 0
                    ? Math.min(
                        100,
                        Math.round(
                          (goal.currentAmount / goal.targetAmount) * 100
                        )
                      )
                    : 0;
                return (
                  <div className="breakdown-row" key={goal.id}>
                    <div className="breakdown-meta">
                      <span className="breakdown-name">{goal.name}</span>
                      <span className="breakdown-values">
                        {formatCurrency(goal.currentAmount)} /{" "}
                        {formatCurrency(goal.targetAmount)} ({pct}%)
                      </span>
                    </div>
                    <div className="progress" style={{ marginTop: 2 }}>
                      <div
                        className="income-bar"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Recent Transactions Preview */}
      <section className="content-section">
        <div className="section-heading">
          <div>
            <h3>Recent Transactions</h3>
            <p>Latest activity from your account</p>
          </div>

          <button
            type="button"
            className="link-btn"
            onClick={() => onNavigate("transactions")}
          >
            <span>View All ({transactions.length})</span>
            <ChevronRightIcon size={14} />
          </button>
        </div>

        {recentTransactions.length === 0 ? (
          <div className="empty-state">
            <p>
              No transactions recorded yet. Click Quick Add Transaction to get
              started.
            </p>
          </div>
        ) : (
          <div className="transaction-table">
            <div className="table-header">
              <span>Transaction</span>
              <span>Category</span>
              <span>Date</span>
              <span>Amount</span>
              <span className="text-right">Actions</span>
            </div>

            {recentTransactions.map((item) => {
              const catColor = getCategoryColor(item.category);
              return (
                <div className="transaction-row" key={item.id}>
                  <div className="tx-name-cell">
                    <span
                      className="tx-category-icon"
                      style={{
                        color: catColor,
                        backgroundColor: `${catColor}1f`,
                        borderColor: `${catColor}38`
                      }}
                    >
                      <CategoryIcon category={item.category} size={16} />
                    </span>
                    <div className="tx-name-meta">
                      <strong>{item.name}</strong>
                      <span className={`tx-type-tag ${item.type}`}>
                        {item.type === "income" ? "Income" : "Expense"} ·{" "}
                        {item.paymentMethod || "Unspecified"}
                      </span>
                    </div>
                  </div>

                  <div className="tx-category-cell">
                    <span className="category-pill">{item.category}</span>
                  </div>

                  <div className="tx-date-cell">
                    <span>{formatDate(item.date)}</span>
                  </div>

                  <div className="tx-amount-cell">
                    <strong className={`amount-badge ${item.type}`}>
                      <span>{item.type === "income" ? "↑" : "↓"}</span>
                      {item.type === "income" ? "+" : "-"}
                      {formatCurrency(item.amount)}
                    </strong>
                  </div>

                  <div className="action-buttons">
                    <button
                      type="button"
                      className="edit-button"
                      onClick={() => onEditTransaction(item)}
                      aria-label={`Edit ${item.name}`}
                    >
                      <EditIcon size={13} />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      className="delete-button"
                      onClick={() => onDeleteTransaction(item)}
                      aria-label={`Delete ${item.name}`}
                    >
                      <TrashIcon size={13} />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
