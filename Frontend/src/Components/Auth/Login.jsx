import { useState, useContext } from "react";
import api from "../../api";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { AuthContext } from "../../PrivateRouter/AuthContext";
import { toast } from "react-hot-toast";
import {
  ArrowRight,
  Eye,
  EyeOff,
  Loader2,
  LockKeyhole,
  Sparkles,
  UserRound,
} from "lucide-react";
import AuthLayout from "./AuthLayout";

const REMEMBERED_IDENTIFIER_KEY = "fashionhub_remembered_identifier";

const getPostLoginPath = (role) => {
  const normalizedRole = String(role || "").trim().toLowerCase();
  if (normalizedRole === "superadmin") return "/superadmin";
  if (normalizedRole === "admin") return "/admin";
  return "/";
};

function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useContext(AuthContext);

  const savedIdentifier = localStorage.getItem(REMEMBERED_IDENTIFIER_KEY) || "";
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(Boolean(savedIdentifier));
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [resetHintOpen, setResetHintOpen] = useState(false);

  const [form, setForm] = useState({
    identifier: location.state?.identifier || savedIdentifier,
    password: "",
  });

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    setIsSubmitting(true);
    try {
      const res = await api.post("/auth/login", form);
      if (rememberMe && form.identifier.trim()) {
        localStorage.setItem(REMEMBERED_IDENTIFIER_KEY, form.identifier.trim());
      } else {
        localStorage.removeItem(REMEMBERED_IDENTIFIER_KEY);
      }

      login(res.data.user, res.data.token);
      toast.success("Welcome back! Login successful.");
      navigate(getPostLoginPath(res.data.user.role));
    } catch (error) {
      console.error("Login Error:", error);
      toast.error(error.response?.data?.message || "Invalid credentials. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthLayout
      alternatePrompt="New to Fashion Hub?"
      alternateLabel="Create an account"
      alternateTo="/register"
      contentClassName="flex flex-col items-center justify-center"
      splitLayout
      fixedHeight
      hideHeader
    >
      <div className="relative mx-auto w-full max-w-[420px] overflow-hidden rounded-3xl border border-[var(--brand-border)] bg-[var(--brand-surface)]/95 p-6 shadow-[0_22px_55px_-16px_rgba(74,15,53,0.14)] backdrop-blur-xl sm:p-7">
        {/* Top Ornamental Shimmer Line */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-8 top-0 h-[2px] bg-gradient-to-r from-transparent via-[var(--brand-gold)] to-transparent"
        />

        {/* Header */}
        <div className="mb-5 text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--brand-gold)]/35 bg-[var(--brand-gold)]/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--brand-gold-dark)]">
            <Sparkles size={11} className="text-[var(--brand-gold)]" />
            Welcome Back
          </span>
          <h1 className="mt-2.5 font-serif text-2xl font-bold tracking-tight text-[var(--brand-primary-dark)] sm:text-[28px]">
            Sign In to Your Studio
          </h1>
          <p className="mt-1 text-xs leading-relaxed text-[var(--brand-muted)] sm:text-sm">
            Access your orders, saved looks, or Fashion Hub dashboard.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Email / Mobile Number */}
          <div>
            <label
              htmlFor="login-identifier"
              className="mb-1.5 ml-0.5 block text-xs font-semibold uppercase tracking-[0.08em] text-[var(--brand-text)]/85"
            >
              Email or Mobile Number
            </label>
            <div className="group relative">
              <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5">
                <UserRound
                  size={18}
                  className="text-[var(--brand-muted)] transition-colors group-focus-within:text-[var(--brand-primary)]"
                />
              </div>
              <input
                id="login-identifier"
                name="identifier"
                type="text"
                autoComplete="username"
                placeholder="you@example.com or 9876543210"
                value={form.identifier}
                onChange={handleChange}
                className="w-full rounded-xl border border-[var(--brand-border)] bg-[var(--brand-background)]/60 py-3 pl-11 pr-4 text-sm font-medium text-[var(--brand-text)] outline-none transition-all placeholder:text-[var(--brand-muted)]/70 hover:border-[var(--brand-primary)]/40 focus:border-[var(--brand-primary)] focus:bg-[var(--brand-surface)] focus:ring-4 focus:ring-[var(--brand-primary)]/10"
                required
              />
            </div>
          </div>

          {/* Password */}
          <div>
            <div className="mb-1.5 flex items-center justify-between px-0.5">
              <label
                htmlFor="login-password"
                className="block text-xs font-semibold uppercase tracking-[0.08em] text-[var(--brand-text)]/85"
              >
                Password
              </label>
              <button
                type="button"
                onClick={() => setResetHintOpen((prev) => !prev)}
                className="text-xs font-semibold text-[var(--brand-primary)] transition-colors hover:text-[var(--brand-primary-dark)] hover:underline"
              >
                Forgot password?
              </button>
            </div>
            <div className="group relative">
              <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5">
                <LockKeyhole
                  size={18}
                  className="text-[var(--brand-muted)] transition-colors group-focus-within:text-[var(--brand-primary)]"
                />
              </div>
              <input
                id="login-password"
                type={showPassword ? "text" : "password"}
                name="password"
                autoComplete="current-password"
                placeholder="Enter your password"
                value={form.password}
                onChange={handleChange}
                className="w-full rounded-xl border border-[var(--brand-border)] bg-[var(--brand-background)]/60 py-3 pl-11 pr-11 text-sm font-medium text-[var(--brand-text)] outline-none transition-all placeholder:text-[var(--brand-muted)]/70 hover:border-[var(--brand-primary)]/40 focus:border-[var(--brand-primary)] focus:bg-[var(--brand-surface)] focus:ring-4 focus:ring-[var(--brand-primary)]/10"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-[var(--brand-muted)] transition-colors hover:bg-[var(--brand-primary)]/5 hover:text-[var(--brand-primary)]"
              >
                {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>
          </div>

          {resetHintOpen && (
            <div className="rounded-xl border border-[var(--brand-gold)]/40 bg-[var(--brand-gold)]/10 px-3.5 py-2.5 text-xs leading-relaxed text-[var(--brand-text)]">
              Please contact the <span className="font-semibold text-[var(--brand-primary-dark)]">Fashion Hub studio support</span> or your administrator to reset your password.
            </div>
          )}

          {/* Remember Me */}
          <div className="flex items-center justify-between pt-0.5">
            <label className="group inline-flex cursor-pointer items-center gap-2.5 select-none">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="h-4 w-4 rounded border-[var(--brand-border)] accent-[var(--brand-primary)]"
              />
              <span className="text-xs font-medium text-[var(--brand-muted)] transition-colors group-hover:text-[var(--brand-text)] sm:text-[13px]">
                Remember my email or mobile
              </span>
            </label>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={isSubmitting}
            className="group relative flex w-full items-center justify-center gap-2 overflow-hidden rounded-xl bg-gradient-to-r from-[var(--brand-primary-dark)] via-[var(--brand-primary)] to-[var(--brand-accent)] py-3.5 text-sm font-semibold tracking-wide text-[var(--brand-surface)] shadow-[0_12px_28px_-8px_rgba(122,31,92,0.5)] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_16px_32px_-8px_rgba(122,31,92,0.6)] active:translate-y-0 disabled:translate-y-0 disabled:opacity-75"
          >
            <span className="relative z-10 flex items-center gap-2">
              {isSubmitting ? (
                <>
                  <Loader2 size={17} className="animate-spin" />
                  Signing in...
                </>
              ) : (
                <>
                  Sign In
                  <ArrowRight
                    size={16}
                    className="transition-transform duration-300 group-hover:translate-x-1"
                  />
                </>
              )}
            </span>
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-r from-transparent via-[var(--brand-gold-light)]/20 to-transparent -translate-x-full transition-transform duration-700 group-hover:translate-x-full"
            />
          </button>

          {/* Divider + Secondary Action */}
          <div className="pt-1">
            <div className="relative flex items-center py-2">
              <div className="flex-grow border-t border-[var(--brand-border)]" />
              <span className="mx-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--brand-muted)]">
                New Here?
              </span>
              <div className="flex-grow border-t border-[var(--brand-border)]" />
            </div>

            <Link
              to="/register"
              className="flex w-full items-center justify-center rounded-xl border border-[var(--brand-border)] bg-[var(--brand-background)]/70 py-2.5 text-xs font-semibold text-[var(--brand-primary-dark)] transition-all hover:border-[var(--brand-primary)]/40 hover:bg-[var(--brand-primary)]/5 sm:text-sm"
            >
              Create a Fashion Hub Account
            </Link>
          </div>
        </form>
      </div>
    </AuthLayout>
  );
}

export default Login;
