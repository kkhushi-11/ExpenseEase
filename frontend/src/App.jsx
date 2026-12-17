import { useState, useEffect, useCallback } from "react";
import "./App.css";

import Auth from "./Auth";
import {
  getTransactions,
  addTransaction,
  updateTransaction,
  deleteTransaction,
  getGoals,
  createGoal,
  updateGoal,
  contributeToGoal,
  deleteGoal,
  getBudgets,
  createBudget,
  updateBudget,
  deleteBudget,
  getRecurringTransactions,
  createRecurringTransaction,
  updateRecurringTransaction,
  toggleRecurringTransaction,
  deleteRecurringTransaction,
  getSpendingInsights,
  getUserProfile,
  updateUserProfile,
  changeUserPassword,
  logoutUser
} from "./services/api";
import { getUserInitials } from "./utils/financeUtils";
import {
  LogoIcon,
  DashboardIcon,
  TransactionsIcon,
  BudgetsIcon,
  TargetIcon,
  RepeatIcon,
  AnalyticsIcon,
  FileTextIcon,
  SettingsIcon,
  HelpIcon,
  SunIcon,
  MoonIcon,
  LogoutIcon,
  MenuIcon,
  CloseIcon,
  ChevronLeftIcon,
  ChevronRightIcon
} from "./components/Icons";
import { ToastContainer } from "./components/Toast";
import { ConfirmModal } from "./components/ConfirmModal";
import { TransactionModal } from "./components/TransactionModal";
import { DashboardView } from "./components/DashboardView";
import { TransactionsView } from "./components/TransactionsView";
import { BudgetsView } from "./components/BudgetsView";
import { GoalsView } from "./components/GoalsView";
import { RecurringView } from "./components/RecurringView";
import { AnalyticsView } from "./components/AnalyticsView";
import { ReportsView } from "./components/ReportsView";
import { SettingsView } from "./components/SettingsView";

const PAGE_META = {
  dashboard: {
    title: "Dashboard",
    subtitle: "Your financial snapshot, goals, insights, and recent activity."
  },
  transactions: {
    title: "Transactions",
    subtitle: "Search, filter by payment method or date, and manage entries."
  },
  budgets: {
    title: "Budgets",
    subtitle: "Monthly and category limits with 75%, 90%, and overspending alerts."
  },
  goals: {
    title: "Savings Goals",
    subtitle: "Track targets, add contributions, and hit your milestones."
  },
  recurring: {
    title: "Recurring",
    subtitle: "Automate weekly, monthly, and yearly income or bills."
  },
  analytics: {
    title: "Analytics",
    subtitle: "Smart spending insights, unusual flags, and visual breakdowns."
  },
  reports: {
    title: "Financial Reports",
    subtitle: "Monthly and yearly statements with CSV & PDF export."
  },
  settings: {
    title: "Settings",
    subtitle: "Manage your profile, password, theme, and preferences."
  }
};

const getInitialTheme = () => {
  try {
    const saved = localStorage.getItem("expenseease-theme");
    return saved === "light" || saved === "dark" ? saved : "dark";
  } catch {
    return "dark";
  }
};

const getPreferencesFromUser = (userObj) => ({
  defaultSection: userObj?.preferences?.defaultSection || "dashboard",
  compactMode: Boolean(userObj?.preferences?.compactMode),
  theme: userObj?.preferences?.theme || getInitialTheme()
});

function App() {
  const [theme, setTheme] = useState(getInitialTheme);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    document.documentElement.style.colorScheme = theme;
    try {
      localStorage.setItem("expenseease-theme", theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  const [user, setUser] = useState(() => {
    const token = localStorage.getItem("token");
    const savedUser = localStorage.getItem("user");

    if (token && savedUser) {
      try {
        return JSON.parse(savedUser);
      } catch {
        return null;
      }
    }

    return null;
  });

  const [preferences, setPreferences] = useState(() =>
    getPreferencesFromUser(user)
  );
  const [activeSection, setActiveSection] = useState(
    () => getPreferencesFromUser(user).defaultSection
  );

  const [sidebarCollapsed, setSidebarCollapsed] = useState(
    () =>
      typeof window !== "undefined" &&
      window.innerWidth >= 768 &&
      window.innerWidth < 1024
  );
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleResize = () => {
      const w = window.innerWidth;
      if (w >= 768) {
        setMobileMenuOpen(false);
      }
      if (w >= 768 && w < 1024) {
        setSidebarCollapsed(true);
      } else if (w >= 1024) {
        setSidebarCollapsed(false);
      }
    };

    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);
  const [helpOpen, setHelpOpen] = useState(false);

  const [transactions, setTransactions] = useState([]);
  const [goals, setGoals] = useState([]);
  const [budgets, setBudgets] = useState([]);
  const [recurringRules, setRecurringRules] = useState([]);
  const [insights, setInsights] = useState(null);

  const [loading, setLoading] = useState(() =>
    Boolean(localStorage.getItem("token"))
  );
  const [error, setError] = useState("");

  // Transaction Modal state
  const [showTxModal, setShowTxModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [savingTx, setSavingTx] = useState(false);
  const [formData, setFormData] = useState(() => ({
    name: "",
    category: "Food",
    paymentMethod: "UPI",
    date: new Date().toISOString().split("T")[0],
    amount: "",
    type: "expense",
    description: ""
  }));

  // Delete Transaction Confirmation state
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deletingTx, setDeletingTx] = useState(false);

  // Toast notifications
  const [toasts, setToasts] = useState([]);

  const addToast = useCallback((message, type = "success") => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3800);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const handleLogout = useCallback(() => {
    logoutUser();
    setUser(null);
    setTransactions([]);
    setGoals([]);
    setBudgets([]);
    setRecurringRules([]);
    setInsights(null);
    setError("");
    setShowTxModal(false);
    setDeleteTarget(null);
    setHelpOpen(false);
    setMobileMenuOpen(false);
  }, []);

  const handleApiError = useCallback(
    (err, fallback) => {
      if (err?.status === 401) {
        handleLogout();
        addToast("Your session expired. Please sign in again.", "error");
        return;
      }
      addToast(err?.message || fallback, "error");
    },
    [handleLogout, addToast]
  );

  const refreshInsights = useCallback(async () => {
    try {
      const data = await getSpendingInsights();
      setInsights(data);
    } catch {
      // non-fatal background insights refresh
    }
  }, []);

  // Load all user data from MongoDB on login / refresh
  useEffect(() => {
    if (!user) return;

    let isMounted = true;

    const loadAllUserData = async () => {
      try {
        setLoading(true);
        // Process due recurring transactions before fetching transactions
        const recResult = await getRecurringTransactions().catch(() => ({
          rules: [],
          generatedCount: 0
        }));

        const [txData, goalsData, budgetsData, insightsData, profileData] =
          await Promise.all([
            getTransactions(),
            getGoals().catch(() => []),
            getBudgets().catch(() => []),
            getSpendingInsights().catch(() => null),
            getUserProfile().catch(() => null)
          ]);

        if (!isMounted) return;

        setTransactions(txData);
        setGoals(goalsData);
        setBudgets(budgetsData);
        setRecurringRules(recResult.rules || []);
        setInsights(insightsData);
        setError("");

        if (profileData) {
          setPreferences(getPreferencesFromUser(profileData));
          if (profileData.preferences?.theme) {
            setTheme(profileData.preferences.theme);
          }
        }

        if (recResult.generatedCount > 0) {
          addToast(
            `Generated ${recResult.generatedCount} due recurring ${
              recResult.generatedCount === 1 ? "transaction" : "transactions"
            }.`,
            "info"
          );
        }
      } catch (err) {
        console.error("Error loading user data:", err);
        if (!isMounted) return;
        if (err?.status === 401) {
          handleLogout();
          addToast("Session expired. Please login again.", "error");
        } else {
          setError(
            "Unable to load your data. Please check your login and backend."
          );
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    loadAllUserData();

    return () => {
      isMounted = false;
    };
    // Only re-run when user ID changes (not on name/preference update)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === "dark" ? "light" : "dark";
      if (user) {
        updateUserProfile({ preferences: { theme: next } }).catch(() => {});
      }
      return next;
    });
  }, [user]);

  const handleSetTheme = useCallback(
    (nextTheme) => {
      setTheme(nextTheme);
      if (user) {
        updateUserProfile({ preferences: { theme: nextTheme } }).catch(
          () => {}
        );
      }
    },
    [user]
  );

  const handleLoginSuccess = (loggedInUser) => {
    const prefs = getPreferencesFromUser(loggedInUser);
    setPreferences(prefs);
    setActiveSection(prefs.defaultSection);
    if (loggedInUser.preferences?.theme) {
      setTheme(loggedInUser.preferences.theme);
    }
    setUser(loggedInUser);
    addToast(`Welcome back, ${loggedInUser.name}!`, "success");
  };

  // ================= TRANSACTION HANDLERS =================

  const handleChange = (e) => {
    setFormData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value
    }));
  };

  const openAddTransactionModal = () => {
    setEditingId(null);
    setFormData({
      name: "",
      category: "Food",
      paymentMethod: "UPI",
      date: new Date().toISOString().split("T")[0],
      amount: "",
      type: "expense",
      description: ""
    });
    setShowTxModal(true);
  };

  const openEditTransactionModal = (item) => {
    setEditingId(item.id);
    setFormData({
      name: item.name,
      category: item.category,
      paymentMethod:
        item.paymentMethod && item.paymentMethod !== "Unspecified"
          ? item.paymentMethod
          : "UPI",
      date: item.date,
      amount: String(item.amount),
      type: item.type,
      description: item.description || ""
    });
    setShowTxModal(true);
  };

  const closeTransactionModal = () => {
    setShowTxModal(false);
    setEditingId(null);
  };

  const handleSaveTransaction = async () => {
    const transactionData = {
      ...formData,
      name: formData.name.trim(),
      amount: Number(formData.amount),
      description: (formData.description || "").trim()
    };

    setSavingTx(true);
    try {
      if (editingId !== null) {
        const updated = await updateTransaction(editingId, transactionData);
        setTransactions((prev) =>
          prev.map((item) => (item.id === editingId ? updated : item))
        );
        addToast("Transaction updated successfully.", "success");
      } else {
        const saved = await addTransaction(transactionData);
        setTransactions((prev) => [saved, ...prev]);
        addToast("Transaction added successfully.", "success");
      }
      setError("");
      closeTransactionModal();
      refreshInsights();
    } catch (err) {
      handleApiError(err, "Unable to save transaction.");
    } finally {
      setSavingTx(false);
    }
  };

  const handleConfirmDeleteTransaction = async () => {
    if (!deleteTarget) return;
    setDeletingTx(true);
    try {
      await deleteTransaction(deleteTarget.id);
      setTransactions((prev) =>
        prev.filter((item) => item.id !== deleteTarget.id)
      );
      setError("");
      addToast(`Deleted "${deleteTarget.name}".`, "info");
      setDeleteTarget(null);
      refreshInsights();
    } catch (err) {
      handleApiError(err, "Unable to delete transaction.");
    } finally {
      setDeletingTx(false);
    }
  };

  // ================= GOALS HANDLERS =================

  const handleCreateGoal = async (payload) => {
    const created = await createGoal(payload);
    setGoals((prev) => [...prev, created]);
    addToast(`Created goal "${created.name}".`, "success");
  };

  const handleUpdateGoal = async (id, payload) => {
    const updated = await updateGoal(id, payload);
    setGoals((prev) => prev.map((g) => (g.id === id ? updated : g)));
    addToast(`Updated goal "${updated.name}".`, "success");
  };

  const handleContributeGoal = async (id, amount) => {
    const updated = await contributeToGoal(id, amount);
    setGoals((prev) => prev.map((g) => (g.id === id ? updated : g)));
    addToast(`Added ₹${amount.toLocaleString("en-IN")} to "${updated.name}".`, "success");
  };

  const handleDeleteGoal = async (id, name) => {
    try {
      await deleteGoal(id);
      setGoals((prev) => prev.filter((g) => g.id !== id));
      addToast(`Deleted goal "${name}".`, "info");
    } catch (err) {
      handleApiError(err, "Unable to delete goal.");
    }
  };

  // ================= BUDGETS HANDLERS =================

  const handleCreateBudget = async (payload) => {
    const created = await createBudget(payload);
    setBudgets((prev) => [...prev, created]);
    addToast(`Budget saved for ${created.category}.`, "success");
    refreshInsights();
  };

  const handleUpdateBudget = async (id, payload) => {
    const updated = await updateBudget(id, payload);
    setBudgets((prev) => prev.map((b) => (b.id === id ? updated : b)));
    addToast(`Updated ${updated.category} budget.`, "success");
    refreshInsights();
  };

  const handleDeleteBudget = async (id, category) => {
    try {
      await deleteBudget(id);
      setBudgets((prev) => prev.filter((b) => b.id !== id));
      addToast(`Removed ${category} budget.`, "info");
      refreshInsights();
    } catch (err) {
      handleApiError(err, "Unable to delete budget.");
    }
  };

  // ================= RECURRING HANDLERS =================

  const handleCreateRecurring = async (payload) => {
    const result = await createRecurringTransaction(payload);
    setRecurringRules((prev) => [result.rule, ...prev]);
    if (result.generatedCount > 0) {
      const freshTx = await getTransactions();
      setTransactions(freshTx);
      refreshInsights();
      addToast(
        `Schedule created & generated ${result.generatedCount} due entry.`,
        "success"
      );
    } else {
      addToast(`Scheduled "${result.rule.title}".`, "success");
    }
  };

  const handleUpdateRecurring = async (id, payload) => {
    const updated = await updateRecurringTransaction(id, payload);
    setRecurringRules((prev) => prev.map((r) => (r.id === id ? updated : r)));
    addToast(`Updated "${updated.title}".`, "success");
  };

  const handleToggleRecurring = async (id) => {
    try {
      const updated = await toggleRecurringTransaction(id);
      setRecurringRules((prev) => prev.map((r) => (r.id === id ? updated : r)));
      addToast(
        `"${updated.title}" ${updated.isActive ? "resumed" : "paused"}.`,
        "info"
      );
    } catch (err) {
      handleApiError(err, "Unable to update schedule status.");
    }
  };

  const handleDeleteRecurring = async (id, title) => {
    try {
      await deleteRecurringTransaction(id);
      setRecurringRules((prev) => prev.filter((r) => r.id !== id));
      addToast(`Deleted recurring schedule "${title}".`, "info");
    } catch (err) {
      handleApiError(err, "Unable to delete recurring schedule.");
    }
  };

  // ================= PROFILE & PREFERENCES HANDLERS =================

  const handleUpdateProfileName = async (name) => {
    const updatedUser = await updateUserProfile({ name });
    setUser(updatedUser);
    addToast("Profile name updated.", "success");
  };

  const handleChangePassword = async ({ currentPassword, newPassword }) => {
    await changeUserPassword({ currentPassword, newPassword });
    addToast("Password changed successfully.", "success");
  };

  const handleUpdatePreferences = async (updates) => {
    const next = { ...preferences, ...updates };
    setPreferences(next);
    try {
      const updatedUser = await updateUserProfile({ preferences: next });
      setUser(updatedUser);
      addToast("Preferences saved.", "success");
    } catch (err) {
      handleApiError(err, "Failed to save preferences.");
    }
  };

  const navigateTo = (section) => {
    setActiveSection(section);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  if (!user) {
    return (
      <>
        <Auth
          onLogin={handleLoginSuccess}
          theme={theme}
          onToggleTheme={toggleTheme}
        />
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  const pageInfo = PAGE_META[activeSection] || PAGE_META.dashboard;

  return (
    <div className="app">
      {/* Mobile Drawer Backdrop */}
      {mobileMenuOpen && (
        <div
          className="sidebar-backdrop"
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`sidebar ${sidebarCollapsed ? "sidebar--collapsed" : ""} ${
          mobileMenuOpen ? "sidebar--open" : ""
        }`}
      >
        <div className="sidebar-header">
          <div className="logo">
            <span className="logo-icon">
              <LogoIcon size={20} />
            </span>
            {!sidebarCollapsed && (
              <div>
                <span className="logo-text">ExpenseEase</span>
                <span className="logo-tag">Finance OS</span>
              </div>
            )}
          </div>

          <button
            type="button"
            className="sidebar-collapse-btn"
            onClick={() => setSidebarCollapsed((prev) => !prev)}
            aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            title={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {sidebarCollapsed ? (
              <ChevronRightIcon size={16} />
            ) : (
              <ChevronLeftIcon size={16} />
            )}
          </button>

          <button
            type="button"
            className="sidebar-close-btn"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close navigation menu"
          >
            <CloseIcon size={18} />
          </button>
        </div>

        {!sidebarCollapsed && <p className="menu-title">MENU</p>}

        <nav aria-label="Main navigation">
          <button
            type="button"
            className={`nav-item ${activeSection === "dashboard" ? "active" : ""}`}
            onClick={() => navigateTo("dashboard")}
            title="Dashboard"
          >
            <DashboardIcon />
            {!sidebarCollapsed && <span>Dashboard</span>}
          </button>
          <button
            type="button"
            className={`nav-item ${activeSection === "transactions" ? "active" : ""}`}
            onClick={() => navigateTo("transactions")}
            title="Transactions"
          >
            <TransactionsIcon />
            {!sidebarCollapsed && <span>Transactions</span>}
          </button>
          <button
            type="button"
            className={`nav-item ${activeSection === "budgets" ? "active" : ""}`}
            onClick={() => navigateTo("budgets")}
            title="Budgets"
          >
            <BudgetsIcon />
            {!sidebarCollapsed && <span>Budgets</span>}
          </button>
          <button
            type="button"
            className={`nav-item ${activeSection === "goals" ? "active" : ""}`}
            onClick={() => navigateTo("goals")}
            title="Savings Goals"
          >
            <TargetIcon />
            {!sidebarCollapsed && <span>Savings Goals</span>}
          </button>
          <button
            type="button"
            className={`nav-item ${activeSection === "recurring" ? "active" : ""}`}
            onClick={() => navigateTo("recurring")}
            title="Recurring"
          >
            <RepeatIcon />
            {!sidebarCollapsed && <span>Recurring</span>}
          </button>
          <button
            type="button"
            className={`nav-item ${activeSection === "analytics" ? "active" : ""}`}
            onClick={() => navigateTo("analytics")}
            title="Analytics"
          >
            <AnalyticsIcon />
            {!sidebarCollapsed && <span>Analytics</span>}
          </button>
          <button
            type="button"
            className={`nav-item ${activeSection === "reports" ? "active" : ""}`}
            onClick={() => navigateTo("reports")}
            title="Reports"
          >
            <FileTextIcon />
            {!sidebarCollapsed && <span>Reports</span>}
          </button>
        </nav>

        <div className="sidebar-bottom">
          {!sidebarCollapsed && <p className="menu-title">PREFERENCES</p>}
          <button
            type="button"
            className={`nav-item ${activeSection === "settings" ? "active" : ""}`}
            onClick={() => navigateTo("settings")}
            title="Settings"
          >
            <SettingsIcon />
            {!sidebarCollapsed && <span>Settings</span>}
          </button>
          <button
            type="button"
            className={`nav-item ${helpOpen ? "active" : ""}`}
            onClick={() => {
              setMobileMenuOpen(false);
              setHelpOpen(true);
            }}
            title="Help"
          >
            <HelpIcon />
            {!sidebarCollapsed && <span>Help</span>}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="main-content">
        <header className="topbar">
          <div className="topbar-mobile-bar">
            <div className="topbar-mobile-left">
              <button
                type="button"
                className="mobile-menu-btn"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open navigation menu"
              >
                <MenuIcon size={19} />
              </button>

              <div className="mobile-brand">
                <span className="mobile-brand-icon">
                  <LogoIcon size={16} />
                </span>
                <span className="mobile-brand-text">ExpenseEase</span>
              </div>
            </div>

            <div className="topbar-actions">
              <button
                type="button"
                className="theme-toggle-btn"
                onClick={toggleTheme}
                aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
                title={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
              >
                {theme === "dark" ? (
                  <SunIcon size={17} />
                ) : (
                  <MoonIcon size={17} />
                )}
                <span className="theme-toggle-label">
                  {theme === "dark" ? "Light" : "Dark"}
                </span>
              </button>

              <div className="profile">
                <div className="profile-info">
                  <div className="profile-avatar" aria-hidden="true">
                    {getUserInitials(user.name)}
                  </div>
                  <div className="profile-details">
                    <span className="profile-name">{user.name}</span>
                    {user.email && (
                      <span className="profile-email">{user.email}</span>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  className="logout-button"
                  onClick={handleLogout}
                  aria-label="Logout"
                  title="Logout"
                >
                  <LogoutIcon size={15} />
                  <span className="logout-label">Logout</span>
                </button>
              </div>
            </div>
          </div>

          <div className="topbar-heading">
            <h1>{pageInfo.title}</h1>
            <p>{pageInfo.subtitle}</p>
          </div>
        </header>

        {error && (
          <div className="error-message" role="alert">
            <span>{error}</span>
            <button
              type="button"
              className="error-dismiss"
              onClick={() => setError("")}
              aria-label="Dismiss error"
            >
              <CloseIcon size={14} />
            </button>
          </div>
        )}

        {activeSection === "dashboard" && (
          <DashboardView
            user={user}
            transactions={transactions}
            goals={goals}
            insights={insights}
            loading={loading}
            theme={theme}
            onAddClick={openAddTransactionModal}
            onEditTransaction={openEditTransactionModal}
            onDeleteTransaction={setDeleteTarget}
            onNavigate={navigateTo}
          />
        )}

        {activeSection === "transactions" && (
          <TransactionsView
            transactions={transactions}
            loading={loading}
            compactMode={preferences.compactMode}
            onAddClick={openAddTransactionModal}
            onEditTransaction={openEditTransactionModal}
            onDeleteTransaction={setDeleteTarget}
          />
        )}

        {activeSection === "budgets" && (
          <BudgetsView
            budgets={budgets}
            loading={loading}
            transactions={transactions}
            onCreateBudget={handleCreateBudget}
            onUpdateBudget={handleUpdateBudget}
            onDeleteBudget={handleDeleteBudget}
          />
        )}

        {activeSection === "goals" && (
          <GoalsView
            goals={goals}
            loading={loading}
            onCreateGoal={handleCreateGoal}
            onUpdateGoal={handleUpdateGoal}
            onContributeGoal={handleContributeGoal}
            onDeleteGoal={handleDeleteGoal}
          />
        )}

        {activeSection === "recurring" && (
          <RecurringView
            rules={recurringRules}
            loading={loading}
            onCreateRule={handleCreateRecurring}
            onUpdateRule={handleUpdateRecurring}
            onToggleRule={handleToggleRecurring}
            onDeleteRule={handleDeleteRecurring}
          />
        )}

        {activeSection === "analytics" && (
          <AnalyticsView
            transactions={transactions}
            insights={insights}
            loading={loading}
            theme={theme}
          />
        )}

        {activeSection === "reports" && (
          <ReportsView user={user} theme={theme} onNotify={addToast} />
        )}

        {activeSection === "settings" && (
          <SettingsView
            user={user}
            theme={theme}
            onSetTheme={handleSetTheme}
            preferences={preferences}
            onUpdatePreferences={handleUpdatePreferences}
            onUpdateProfileName={handleUpdateProfileName}
            onChangePassword={handleChangePassword}
            transactionCount={transactions.length}
            onLogout={handleLogout}
          />
        )}
      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="mobile-bottom-nav" aria-label="Mobile navigation">
        <button
          type="button"
          className={activeSection === "dashboard" ? "active" : ""}
          onClick={() => navigateTo("dashboard")}
        >
          <DashboardIcon size={18} />
          <span>Home</span>
        </button>
        <button
          type="button"
          className={activeSection === "transactions" ? "active" : ""}
          onClick={() => navigateTo("transactions")}
        >
          <TransactionsIcon size={18} />
          <span>Txns</span>
        </button>
        <button
          type="button"
          className={activeSection === "budgets" ? "active" : ""}
          onClick={() => navigateTo("budgets")}
        >
          <BudgetsIcon size={18} />
          <span>Budgets</span>
        </button>
        <button
          type="button"
          className={activeSection === "goals" ? "active" : ""}
          onClick={() => navigateTo("goals")}
        >
          <TargetIcon size={18} />
          <span>Goals</span>
        </button>
        <button
          type="button"
          className={activeSection === "reports" ? "active" : ""}
          onClick={() => navigateTo("reports")}
        >
          <FileTextIcon size={18} />
          <span>Reports</span>
        </button>
      </nav>

      {/* Add / Edit Transaction Modal */}
      <TransactionModal
        open={showTxModal}
        editingId={editingId}
        formData={formData}
        saving={savingTx}
        onChange={handleChange}
        onSubmit={handleSaveTransaction}
        onClose={closeTransactionModal}
      />

      {/* Delete Transaction Confirmation Modal */}
      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Transaction"
        message={
          deleteTarget
            ? `Are you sure you want to delete "${deleteTarget.name}"? This action cannot be undone.`
            : ""
        }
        confirmText="Delete"
        loading={deletingTx}
        onConfirm={handleConfirmDeleteTransaction}
        onCancel={() => setDeleteTarget(null)}
      />

      {/* Help Modal */}
      {helpOpen && (
        <div
          className="modal-overlay"
          onClick={() => setHelpOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="help-modal-title"
        >
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 id="help-modal-title">Help &amp; Quick Guide</h2>
              <button
                type="button"
                className="form-close-btn"
                onClick={() => setHelpOpen(false)}
                aria-label="Close help modal"
              >
                <CloseIcon size={16} />
              </button>
            </div>

            <div className="help-list">
              <div className="help-item">
                <h3>Transactions &amp; Payment Methods</h3>
                <p>
                  Record Cash, UPI, Bank Transfer, or Card transactions with
                  optional notes. Click any transaction row to view full
                  details.
                </p>
              </div>
              <div className="help-item">
                <h3>Goals, Budgets &amp; Recurring</h3>
                <p>
                  All Savings Goals, Monthly/Category Budgets (with 75%, 90%,
                  and exceeded alerts), and Recurring Schedules persist in
                  MongoDB under your account.
                </p>
              </div>
              <div className="help-item">
                <h3>Reports &amp; Smart Insights</h3>
                <p>
                  Export monthly or yearly CSV and PDF statements in{" "}
                  <strong>Reports</strong>, and review unusual expense flags &amp;
                  saving tips in <strong>Analytics</strong>.
                </p>
              </div>
            </div>

            <div className="modal-actions">
              <button
                type="button"
                className="add-button"
                onClick={() => setHelpOpen(false)}
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}

export default App;
