import { useState } from "react";
import { signupUser, loginUser } from "./services/api";
import {
  LogoIcon,
  EyeIcon,
  EyeOffIcon,
  SunIcon,
  MoonIcon
} from "./components/Icons";
import "./Auth.css";

function Auth({ onLogin, theme = "dark", onToggleTheme }) {
  const [isLogin, setIsLogin] = useState(true);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [isSuccess, setIsSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  const validateForm = () => {
    if (!isLogin && name.trim().length < 2) {
      return "Please enter your full name (at least 2 characters).";
    }
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailPattern.test(email.trim())) {
      return "Please enter a valid email address.";
    }
    if (password.length < 8) {
      return "Password must be at least 8 characters long.";
    }
    return "";
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationMessage = validateForm();
    if (validationMessage) {
      setIsSuccess(false);
      setError(validationMessage);
      return;
    }

    setError("");
    setIsSuccess(false);
    setLoading(true);

    try {
      if (isLogin) {
        const data = await loginUser({
          email: email.trim(),
          password
        });
        onLogin(data.user);
      } else {
        await signupUser({
          name: name.trim(),
          email: email.trim(),
          password
        });
        setIsLogin(true);
        setPassword("");
        setIsSuccess(true);
        setError("Account created! Please login.");
      }
    } catch (err) {
      setIsSuccess(false);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSwitchMode = () => {
    setIsLogin(!isLogin);
    setError("");
    setIsSuccess(false);
  };

  return (
    <div className="auth-container">
      <div className="auth-backdrop-glow" aria-hidden="true" />

      {onToggleTheme && (
        <button
          type="button"
          className="auth-theme-toggle"
          onClick={onToggleTheme}
          aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
          title={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
        >
          {theme === "dark" ? <SunIcon size={17} /> : <MoonIcon size={17} />}
          <span>{theme === "dark" ? "Light Mode" : "Dark Mode"}</span>
        </button>
      )}

      <form className="auth-card page-transition" onSubmit={handleSubmit} noValidate>
        <div className="auth-brand">
          <div className="auth-logo-badge">
            <LogoIcon size={22} />
          </div>
          <div>
            <span className="auth-brand-name">ExpenseEase</span>
            <span className="auth-brand-tag">Personal Finance OS</span>
          </div>
        </div>

        <div className="auth-header">
          <h2>{isLogin ? "Welcome back" : "Create your account"}</h2>
          <p className="auth-subtitle">
            {isLogin
              ? "Sign in to access your financial dashboard"
              : "Start tracking income, expenses, budgets, and analytics"}
          </p>
        </div>

        <div className="auth-fields">
          {!isLogin && (
            <div className="auth-field">
              <label htmlFor="auth-name">Full Name</label>
              <input
                id="auth-name"
                type="text"
                placeholder="Alex Morgan"
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoComplete="name"
                required
              />
            </div>
          )}

          <div className="auth-field">
            <label htmlFor="auth-email">Email Address</label>
            <input
              id="auth-email"
              type="email"
              placeholder="name@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              required
            />
          </div>

          <div className="auth-field">
            <label htmlFor="auth-password">Password</label>
            <div className="password-input-wrapper">
              <input
                id="auth-password"
                type={showPassword ? "text" : "password"}
                placeholder="Minimum 8 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete={isLogin ? "current-password" : "new-password"}
                minLength={8}
                required
              />
              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOffIcon /> : <EyeIcon />}
              </button>
            </div>
          </div>
        </div>

        {error && (
          <p
            className={`auth-message ${isSuccess ? "auth-message--success" : ""}`}
            role="alert"
          >
            {error}
          </p>
        )}

        <button className="auth-submit-btn" type="submit" disabled={loading}>
          {loading
            ? isLogin
              ? "Signing in..."
              : "Creating account..."
            : isLogin
            ? "Sign In"
            : "Create Account"}
        </button>

        <p className="auth-switch">
          {isLogin ? "Don't have an account?" : "Already have an account?"}
          <button
            type="button"
            className="auth-switch-btn"
            onClick={handleSwitchMode}
          >
            {isLogin ? "Sign Up" : "Sign In"}
          </button>
        </p>
      </form>
    </div>
  );
}

export default Auth;
