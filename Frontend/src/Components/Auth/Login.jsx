import { useState, useContext, useRef } from "react";
import api from "../../api";
import { GoogleLogin, GoogleOAuthProvider } from "@react-oauth/google";
import { useLocation, useNavigate } from "react-router-dom";
import { AuthContext } from "../../PrivateRouter/AuthContext";
import { toast } from "react-hot-toast";
import {
  ArrowRight,
  Eye,
  EyeOff,
  Loader2,
  LockKeyhole,
  UserRound,
} from "lucide-react";
import AuthLayout from "./AuthLayout";

const REMEMBERED_IDENTIFIER_KEY = "fashionhub_remembered_identifier";
const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID?.trim();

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
  const loginRequestInFlight = useRef(false);

  const savedIdentifier = localStorage.getItem(REMEMBERED_IDENTIFIER_KEY) || "";
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(Boolean(savedIdentifier));
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGoogleSubmitting, setIsGoogleSubmitting] = useState(false);

  const [form, setForm] = useState({
    identifier: location.state?.identifier || savedIdentifier,
    password: "",
  });

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleForgotPassword = () => {
    toast("Contact Fashion Hub studio support or your admin to reset your password.", {
      icon: "🔒",
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loginRequestInFlight.current) return;

    const formData = new FormData(e.currentTarget);
    const rawIdentifier = String(formData.get("identifier") || "").trim();
    const submittedForm = {
      identifier: rawIdentifier.includes("@") ? rawIdentifier.toLowerCase() : rawIdentifier,
      password: String(formData.get("password") || ""),
    };

    loginRequestInFlight.current = true;
    setIsSubmitting(true);
    try {
      const res = await api.post("/auth/login", submittedForm);
      if (!res.data?.user || typeof res.data.token !== "string" || !res.data.token) {
        throw new Error("The server returned an invalid sign-in response.");
      }

      if (rememberMe && submittedForm.identifier.trim()) {
        localStorage.setItem(REMEMBERED_IDENTIFIER_KEY, submittedForm.identifier.trim());
      } else {
        localStorage.removeItem(REMEMBERED_IDENTIFIER_KEY);
      }

      login(res.data.user, res.data.token);
      toast.success("Welcome back! Login successful.");
      navigate(getPostLoginPath(res.data.user.role), { replace: true });
    } catch (error) {
      console.error("Login Error:", error);
      toast.error(
        error.response?.data?.message ||
        (error.response
          ? "Unable to sign in. Please try again."
          : error.request
            ? "Unable to connect to the server. Check your connection and try again."
            : error.message || "Unable to sign in. Please try again."),
      );
    } finally {
      loginRequestInFlight.current = false;
      setIsSubmitting(false);
    }
  };

  const handleGoogleSuccess = async (credentialResponse) => {
    if (!credentialResponse.credential || loginRequestInFlight.current) {
      if (!credentialResponse.credential) toast.error("Google did not return a sign-in credential.");
      return;
    }

    loginRequestInFlight.current = true;
    setIsGoogleSubmitting(true);
    try {
      const { data } = await api.post("/auth/google-login", {
        credential: credentialResponse.credential,
      });
      if (!data?.user || typeof data.token !== "string" || !data.token) {
        throw new Error("The server returned an invalid sign-in response.");
      }

      login(data.user, data.token);
      toast.success(data.created ? "Your Google account is ready." : "Welcome back! Google sign-in successful.");
      navigate(getPostLoginPath(data.user.role), { replace: true });
    } catch (error) {
      console.error("Google Login Error:", error);
      toast.error(error.response?.data?.message || error.message || "Google sign-in failed. Please try again.");
    } finally {
      loginRequestInFlight.current = false;
      setIsGoogleSubmitting(false);
    }
  };

  return (
    <AuthLayout
      alternatePrompt="New to Fashion Hub?"
      alternateLabel="Create account"
      alternateTo="/register"
      title="Welcome Back"
      subtitle="Sign in with your email or mobile number to continue."
      splitLayout
    >
      <form onSubmit={handleSubmit} className="mx-auto w-full max-w-[380px] space-y-3.5">
        {/* Email / Mobile Number */}
        <div>
          <label
            htmlFor="login-identifier"
            className="mb-1 block text-xs font-semibold text-[var(--brand-text)]"
          >
            Email or Mobile Number
          </label>
          <div className="group relative">
            <UserRound
              size={17}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--brand-muted)] transition-colors group-focus-within:text-[var(--brand-primary)]"
            />
            <input
              id="login-identifier"
              name="identifier"
              type="text"
              autoComplete="username"
              placeholder="you@example.com or 9876543210"
              value={form.identifier}
              onChange={handleChange}
              className="w-full rounded-xl border border-[#E5D7C6] bg-[#FCF9F4] py-2.5 pl-10 pr-4 text-sm font-medium text-[var(--brand-text)] outline-none transition-all placeholder:text-[var(--brand-muted)]/70 hover:border-[var(--brand-primary)]/40 focus:border-[var(--brand-primary)] focus:bg-[var(--brand-surface)] focus:ring-3 focus:ring-[var(--brand-primary)]/10"
              required
            />
          </div>
        </div>

        {/* Password */}
        <div>
          <div className="mb-1 flex items-center justify-between">
            <label
              htmlFor="login-password"
              className="block text-xs font-semibold text-[var(--brand-text)]"
            >
              Password
            </label>
            <button
              type="button"
              onClick={handleForgotPassword}
              className="text-xs font-semibold text-[var(--brand-primary)] transition-colors hover:text-[var(--brand-primary-dark)] hover:underline"
            >
              Forgot password?
            </button>
          </div>
          <div className="group relative">
            <LockKeyhole
              size={17}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--brand-muted)] transition-colors group-focus-within:text-[var(--brand-primary)]"
            />
            <input
              id="login-password"
              type={showPassword ? "text" : "password"}
              name="password"
              autoComplete="current-password"
              placeholder="Enter your password"
              value={form.password}
              onChange={handleChange}
              className="w-full rounded-xl border border-[#E5D7C6] bg-[#FCF9F4] py-2.5 pl-10 pr-10 text-sm font-medium text-[var(--brand-text)] outline-none transition-all placeholder:text-[var(--brand-muted)]/70 hover:border-[var(--brand-primary)]/40 focus:border-[var(--brand-primary)] focus:bg-[var(--brand-surface)] focus:ring-3 focus:ring-[var(--brand-primary)]/10"
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-[var(--brand-muted)] transition-colors hover:text-[var(--brand-primary)]"
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </div>

        {/* Remember Me */}
        <label className="group inline-flex cursor-pointer items-center gap-2 pt-0.5 select-none">
          <input
            type="checkbox"
            checked={rememberMe}
            onChange={(e) => setRememberMe(e.target.checked)}
            className="h-4 w-4 rounded border-[var(--brand-border)] accent-[var(--brand-primary)]"
          />
          <span className="text-xs font-medium text-[var(--brand-muted)] transition-colors group-hover:text-[var(--brand-text)]">
            Remember my email or mobile
          </span>
        </label>

        {/* Submit Button */}
        <button
          type="submit"
          disabled={isSubmitting || isGoogleSubmitting}
          className="group relative flex w-full items-center justify-center gap-2 overflow-hidden rounded-xl bg-gradient-to-r from-[var(--brand-primary-dark)] via-[var(--brand-primary)] to-[var(--brand-accent)] py-3 text-sm font-semibold tracking-wide text-[var(--brand-surface)] shadow-[0_10px_24px_-6px_rgba(122,31,92,0.5)] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_14px_28px_-6px_rgba(122,31,92,0.6)] active:translate-y-0 disabled:translate-y-0 disabled:opacity-75"
        >
          <span className="relative z-10 flex items-center gap-2">
            {isSubmitting ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                Signing in...
              </>
            ) : (
              <>
                Sign In
                <ArrowRight
                  size={15}
                  className="transition-transform duration-300 group-hover:translate-x-1"
                />
              </>
            )}
          </span>
          <div
            aria-hidden="true"
            className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-[var(--brand-gold-light)]/20 to-transparent transition-transform duration-700 group-hover:translate-x-full"
          />
        </button>
        {googleClientId && (
          <>
            <div className="flex items-center gap-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--brand-muted)]">
              <span className="h-px flex-1 bg-[var(--brand-border)]" />
              or continue with
              <span className="h-px flex-1 bg-[var(--brand-border)]" />
            </div>
            <div className="flex justify-center">
              <GoogleOAuthProvider clientId={googleClientId}>
                <GoogleLogin
                  onSuccess={handleGoogleSuccess}
                  onError={() => toast.error("Google sign-in was cancelled or failed.")}
                  text="signin_with"
                  shape="pill"
                  logo_alignment="center"
                  width="340"
                />
              </GoogleOAuthProvider>
            </div>
          </>
        )}
      </form>
    </AuthLayout>
  );
}

export default Login;
