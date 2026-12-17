import { useState } from "react";
import { getUserInitials } from "../utils/financeUtils";
import {
  SunIcon,
  MoonIcon,
  LogoutIcon,
  CheckCircleIcon,
  UserIcon,
  LockIcon,
  EyeIcon,
  EyeOffIcon
} from "./Icons";

export function SettingsView({
  user,
  theme,
  onSetTheme,
  preferences,
  onUpdatePreferences,
  onUpdateProfileName,
  onChangePassword,
  transactionCount,
  onLogout
}) {
  const [profileName, setProfileName] = useState(user.name || "");
  const [savingName, setSavingName] = useState(false);
  const [nameError, setNameError] = useState("");

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPasswords, setShowPasswords] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [pwError, setPwError] = useState("");

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    const trimmed = profileName.trim();
    if (trimmed.length < 2) {
      setNameError("Name must be at least 2 characters.");
      return;
    }
    setNameError("");
    setSavingName(true);
    try {
      await onUpdateProfileName(trimmed);
    } catch (err) {
      setNameError(err.message || "Failed to update name.");
    } finally {
      setSavingName(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    if (!currentPassword) {
      setPwError("Please enter your current password.");
      return;
    }
    if (newPassword.length < 8) {
      setPwError("New password must be at least 8 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwError("New password and confirmation do not match.");
      return;
    }

    setPwError("");
    setSavingPassword(true);
    try {
      await onChangePassword({ currentPassword, newPassword });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      setPwError(err.message || "Unable to update password.");
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div className="settings-view page-transition">
      <div className="insights-grid">
        {/* Profile Management */}
        <section className="content-section">
          <div className="section-title-row">
            <UserIcon size={18} />
            <h2>Profile &amp; Account</h2>
          </div>
          <p>Update your display name and review your account status.</p>

          <div className="settings-profile-card">
            <div className="profile-avatar profile-avatar--lg">
              {getUserInitials(user.name)}
            </div>
            <div>
              <h3>{user.name}</h3>
              <p>{user.email || "Registered member"}</p>
            </div>
          </div>

          <form className="modal-form" onSubmit={handleProfileSubmit} noValidate>
            <div className="form-field">
              <label htmlFor="settings-name">Full Name</label>
              <div className="inline-input-action">
                <input
                  id="settings-name"
                  type="text"
                  value={profileName}
                  onChange={(e) => setProfileName(e.target.value)}
                  minLength={2}
                  required
                />
                <button
                  type="submit"
                  className="add-button"
                  disabled={savingName || profileName.trim() === user.name}
                >
                  {savingName ? "Saving..." : "Update"}
                </button>
              </div>
            </div>
            {nameError && (
              <p className="inline-error" role="alert">
                {nameError}
              </p>
            )}
          </form>

          <div className="settings-list" style={{ marginTop: 16 }}>
            <div className="settings-row">
              <span>Session Security</span>
              <strong className="income">JWT Authenticated</strong>
            </div>
            <div className="settings-row">
              <span>Synced Transactions</span>
              <strong>{transactionCount} records</strong>
            </div>
            <div className="settings-row">
              <span>Currency</span>
              <strong>INR (₹)</strong>
            </div>
          </div>
        </section>

        {/* Change Password */}
        <section className="content-section">
          <div className="section-title-row">
            <LockIcon size={18} />
            <h2>Change Password</h2>
          </div>
          <p>Verify your current password to set a new 8+ character password.</p>

          <form
            className="modal-form"
            style={{ marginTop: 18 }}
            onSubmit={handlePasswordSubmit}
            noValidate
          >
            <div className="form-field">
              <label htmlFor="pw-current">Current Password</label>
              <div className="password-input-wrapper">
                <input
                  id="pw-current"
                  type={showPasswords ? "text" : "password"}
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Enter current password"
                  required
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPasswords((prev) => !prev)}
                  aria-label={showPasswords ? "Hide passwords" : "Show passwords"}
                >
                  {showPasswords ? <EyeOffIcon /> : <EyeIcon />}
                </button>
              </div>
            </div>

            <div className="form-field">
              <label htmlFor="pw-new">New Password</label>
              <input
                id="pw-new"
                type={showPasswords ? "text" : "password"}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Minimum 8 characters"
                minLength={8}
                required
              />
            </div>

            <div className="form-field">
              <label htmlFor="pw-confirm">Confirm New Password</label>
              <input
                id="pw-confirm"
                type={showPasswords ? "text" : "password"}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter new password"
                minLength={8}
                required
              />
            </div>

            {pwError && (
              <p className="inline-error" role="alert">
                {pwError}
              </p>
            )}

            <div className="modal-actions">
              <button
                type="submit"
                className="add-button"
                disabled={savingPassword}
              >
                {savingPassword ? "Updating..." : "Change Password"}
              </button>
            </div>
          </form>
        </section>
      </div>

      {/* Theme & Application Preferences */}
      <div className="insights-grid">
        <section className="content-section">
          <h2>Theme Preferences</h2>
          <p>Switch between Dark Mode and Light Mode, synced to your account.</p>

          <div className="theme-options-grid">
            <button
              type="button"
              className={`theme-option-card ${theme === "dark" ? "active" : ""}`}
              onClick={() => onSetTheme("dark")}
            >
              <div className="theme-preview theme-preview--dark">
                <MoonIcon size={20} />
              </div>
              <div className="theme-option-info">
                <strong>Dark Mode</strong>
                <span>Deep navy surfaces with emerald accents</span>
              </div>
              {theme === "dark" && (
                <span className="theme-selected-check">
                  <CheckCircleIcon size={17} />
                </span>
              )}
            </button>

            <button
              type="button"
              className={`theme-option-card ${theme === "light" ? "active" : ""}`}
              onClick={() => onSetTheme("light")}
            >
              <div className="theme-preview theme-preview--light">
                <SunIcon size={20} />
              </div>
              <div className="theme-option-info">
                <strong>Light Mode</strong>
                <span>Crisp white cards with high-contrast slate text</span>
              </div>
              {theme === "light" && (
                <span className="theme-selected-check">
                  <CheckCircleIcon size={17} />
                </span>
              )}
            </button>
          </div>
        </section>

        <section className="content-section">
          <h2>Application Preferences</h2>
          <p>Preferences are saved to your MongoDB profile.</p>

          <div className="prefs-grid">
            <div className="pref-row">
              <div>
                <strong>Default Landing Section</strong>
                <span>Section shown immediately after signing in</span>
              </div>
              <select
                value={preferences.defaultSection}
                onChange={(e) =>
                  onUpdatePreferences({ defaultSection: e.target.value })
                }
                aria-label="Default landing section"
              >
                <option value="dashboard">Dashboard</option>
                <option value="transactions">Transactions</option>
                <option value="budgets">Budgets</option>
                <option value="goals">Savings Goals</option>
                <option value="recurring">Recurring</option>
                <option value="analytics">Analytics</option>
                <option value="reports">Reports</option>
              </select>
            </div>

            <div className="pref-row">
              <div>
                <strong>Compact Transaction Rows</strong>
                <span>Show tighter vertical spacing in the transactions table</span>
              </div>
              <label className="toggle-switch">
                <input
                  type="checkbox"
                  checked={preferences.compactMode}
                  onChange={(e) =>
                    onUpdatePreferences({ compactMode: e.target.checked })
                  }
                />
                <span className="toggle-slider" />
              </label>
            </div>
          </div>

          <div className="settings-logout-bar">
            <div>
              <strong>Sign out of ExpenseEase</strong>
              <span>Clears your local JWT session on this browser.</span>
            </div>
            <button
              type="button"
              className="logout-button"
              onClick={onLogout}
            >
              <LogoutIcon size={15} />
              <span>Logout</span>
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
