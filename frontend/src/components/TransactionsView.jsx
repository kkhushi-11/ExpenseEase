import { useState, useMemo } from "react";
import {
  CATEGORIES,
  PAYMENT_METHODS,
  formatCurrency,
  formatDate,
  getCategoryColor
} from "../utils/financeUtils";
import {
  PlusIcon,
  SearchIcon,
  EditIcon,
  TrashIcon,
  CategoryIcon,
  CreditCardIcon,
  CloseIcon
} from "./Icons";

export function TransactionsView({
  transactions,
  loading,
  compactMode = false,
  onAddClick,
  onEditTransaction,
  onDeleteTransaction
}) {
  const [searchTerm, setSearchTerm] = useState("");
  const [typeFilter, setTypeFilter] = useState("All");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [paymentFilter, setPaymentFilter] = useState("All");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [sortBy, setSortBy] = useState("date-desc");
  const [detailTarget, setDetailTarget] = useState(null);

  const hasActiveFilters =
    searchTerm.trim() !== "" ||
    typeFilter !== "All" ||
    categoryFilter !== "All" ||
    paymentFilter !== "All" ||
    startDate !== "" ||
    endDate !== "" ||
    sortBy !== "date-desc";

  const clearFilters = () => {
    setSearchTerm("");
    setTypeFilter("All");
    setCategoryFilter("All");
    setPaymentFilter("All");
    setStartDate("");
    setEndDate("");
    setSortBy("date-desc");
  };

  const filteredTransactions = useMemo(() => {
    const query = searchTerm.toLowerCase();
    const filtered = transactions.filter((item) => {
      const matchesSearch =
        item.name.toLowerCase().includes(query) ||
        (item.description && item.description.toLowerCase().includes(query)) ||
        item.category.toLowerCase().includes(query);

      const matchesType =
        typeFilter === "All" || item.type === typeFilter.toLowerCase();

      const matchesCategory =
        categoryFilter === "All" || item.category === categoryFilter;

      const matchesPayment =
        paymentFilter === "All" || item.paymentMethod === paymentFilter;

      const matchesStart = !startDate || (item.date && item.date >= startDate);
      const matchesEnd = !endDate || (item.date && item.date <= endDate);

      return (
        matchesSearch &&
        matchesType &&
        matchesCategory &&
        matchesPayment &&
        matchesStart &&
        matchesEnd
      );
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === "date-desc") return (b.date || "").localeCompare(a.date || "");
      if (sortBy === "date-asc") return (a.date || "").localeCompare(b.date || "");
      if (sortBy === "amount-desc") return Number(b.amount) - Number(a.amount);
      if (sortBy === "amount-asc") return Number(a.amount) - Number(b.amount);
      return 0;
    });
  }, [
    transactions,
    searchTerm,
    typeFilter,
    categoryFilter,
    paymentFilter,
    startDate,
    endDate,
    sortBy
  ]);

  const filteredIncome = filteredTransactions
    .filter((i) => i.type === "income")
    .reduce((sum, i) => sum + Number(i.amount), 0);

  const filteredExpense = filteredTransactions
    .filter((i) => i.type === "expense")
    .reduce((sum, i) => sum + Number(i.amount), 0);

  return (
    <div className="transactions-view page-transition">
      <section className="content-section">
        <div className="section-heading">
          <div>
            <div className="section-title-row">
              <h2>All Transactions</h2>
              <span className="count-badge">{filteredTransactions.length}</span>
            </div>
            <p>
              Search titles &amp; notes, filter by payment method or category, and
              inspect transaction details.
            </p>
          </div>

          <button type="button" className="add-button" onClick={onAddClick}>
            <PlusIcon size={16} />
            <span>Add Transaction</span>
          </button>
        </div>

        {/* Filter & Sort Controls */}
        <div className="filter-panel">
          <div className="filter-row-main filter-row-main--5">
            <div className="search-input-wrap">
              <span className="search-icon">
                <SearchIcon size={16} />
              </span>
              <input
                type="text"
                placeholder="Search name, category, or notes..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                aria-label="Search transactions"
              />
            </div>

            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              aria-label="Filter by type"
            >
              <option value="All">All Types</option>
              <option value="Income">Income</option>
              <option value="Expense">Expense</option>
            </select>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              aria-label="Filter by category"
            >
              <option value="All">All Categories</option>
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>

            <select
              value={paymentFilter}
              onChange={(e) => setPaymentFilter(e.target.value)}
              aria-label="Filter by payment method"
            >
              <option value="All">All Payment Methods</option>
              {PAYMENT_METHODS.map((pm) => (
                <option key={pm} value={pm}>
                  {pm}
                </option>
              ))}
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label="Sort transactions"
            >
              <option value="date-desc">Newest First</option>
              <option value="date-asc">Oldest First</option>
              <option value="amount-desc">Amount: High to Low</option>
              <option value="amount-asc">Amount: Low to High</option>
            </select>
          </div>

          <div className="filter-row-dates">
            <div className="date-filter-field">
              <label htmlFor="filter-start-date">From</label>
              <input
                id="filter-start-date"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>

            <div className="date-filter-field">
              <label htmlFor="filter-end-date">To</label>
              <input
                id="filter-end-date"
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                className="clear-filters-btn"
                onClick={clearFilters}
              >
                Clear Filters
              </button>
            )}
          </div>
        </div>

        {/* Filtered Totals Strip */}
        <div className="filtered-summary-strip">
          <span>
            Showing <strong>{filteredTransactions.length}</strong> of{" "}
            {transactions.length} transactions
          </span>
          <div className="filtered-summary-values">
            <span className="income">
              Income: <strong>+{formatCurrency(filteredIncome)}</strong>
            </span>
            <span className="expense">
              Expenses: <strong>-{formatCurrency(filteredExpense)}</strong>
            </span>
          </div>
        </div>

        {/* Transaction List */}
        {loading ? (
          <div className="skeleton-list">
            {[1, 2, 3, 4, 5].map((n) => (
              <div
                key={n}
                className="skeleton-box"
                style={{ height: 58, width: "100%" }}
              />
            ))}
          </div>
        ) : filteredTransactions.length === 0 ? (
          <div className="empty-state">
            <p className="empty-state-title">
              {hasActiveFilters
                ? "No transactions match your filters"
                : "No transactions yet"}
            </p>
            <p>
              {hasActiveFilters
                ? "Try adjusting your search, category, payment method, or date range."
                : "Click Add Transaction to record your first income or expense."}
            </p>
            {hasActiveFilters ? (
              <button
                type="button"
                className="cancel-button"
                onClick={clearFilters}
              >
                Clear Filters
              </button>
            ) : (
              <button
                type="button"
                className="add-button"
                onClick={onAddClick}
              >
                <PlusIcon size={16} />
                <span>Add First Transaction</span>
              </button>
            )}
          </div>
        ) : (
          <div className={`transaction-table ${compactMode ? "transaction-table--compact" : ""}`}>
            <div className="table-header table-header--6">
              <span>Transaction</span>
              <span>Category</span>
              <span>Method</span>
              <span>Date</span>
              <span>Amount</span>
              <span className="text-right">Actions</span>
            </div>

            {filteredTransactions.map((item) => {
              const catColor = getCategoryColor(item.category);
              return (
                <div
                  className="transaction-row transaction-row--6"
                  key={item.id}
                >
                  <button
                    type="button"
                    className="tx-name-cell tx-name-btn"
                    onClick={() => setDetailTarget(item)}
                    title="View transaction details"
                  >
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
                      <span className="tx-note-preview">
                        {item.description
                          ? item.description
                          : item.type === "income"
                          ? "Income"
                          : "Expense"}
                      </span>
                    </div>
                  </button>

                  <div className="tx-category-cell">
                    <span className="category-pill">{item.category}</span>
                  </div>

                  <div className="tx-method-cell">
                    <span className="method-pill">
                      <CreditCardIcon size={12} />
                      <span>{item.paymentMethod || "Unspecified"}</span>
                    </span>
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

      {/* Transaction Details Modal */}
      {detailTarget && (
        <div
          className="modal-overlay"
          onClick={() => setDetailTarget(null)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="tx-detail-title"
        >
          <div
            className="modal-card modal-card--sm"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <h2 id="tx-detail-title">Transaction Details</h2>
              <button
                type="button"
                className="form-close-btn"
                onClick={() => setDetailTarget(null)}
                aria-label="Close transaction details"
              >
                <CloseIcon size={16} />
              </button>
            </div>

            <div className="settings-list" style={{ marginBottom: 18 }}>
              <div className="settings-row">
                <span>Title</span>
                <strong>{detailTarget.name}</strong>
              </div>
              <div className="settings-row">
                <span>Amount</span>
                <strong className={detailTarget.type}>
                  {detailTarget.type === "income" ? "+" : "-"}
                  {formatCurrency(detailTarget.amount)}
                </strong>
              </div>
              <div className="settings-row">
                <span>Type</span>
                <strong style={{ textTransform: "capitalize" }}>
                  {detailTarget.type}
                </strong>
              </div>
              <div className="settings-row">
                <span>Category</span>
                <strong>{detailTarget.category}</strong>
              </div>
              <div className="settings-row">
                <span>Payment Method</span>
                <strong>{detailTarget.paymentMethod || "Unspecified"}</strong>
              </div>
              <div className="settings-row">
                <span>Date</span>
                <strong>{formatDate(detailTarget.date)}</strong>
              </div>
              {detailTarget.recurringId && (
                <div className="settings-row">
                  <span>Source</span>
                  <strong className="income">Auto-generated Recurring</strong>
                </div>
              )}
              <div className="help-item">
                <h3>Notes / Description</h3>
                <p>
                  {detailTarget.description
                    ? detailTarget.description
                    : "No notes added for this transaction."}
                </p>
              </div>
            </div>

            <div className="modal-actions">
              <button
                type="button"
                className="edit-button"
                onClick={() => {
                  const target = detailTarget;
                  setDetailTarget(null);
                  onEditTransaction(target);
                }}
              >
                <EditIcon size={14} />
                <span>Edit</span>
              </button>
              <button
                type="button"
                className="cancel-button"
                onClick={() => setDetailTarget(null)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
