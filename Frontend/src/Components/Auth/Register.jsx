import { useState } from "react";
import api from "../../api";
import { useNavigate } from "react-router-dom";
import { toast } from "react-hot-toast";
import {
  ArrowRight,
  Eye,
  EyeOff,
  Loader2,
  LockKeyhole,
  Mail,
  Phone,
  UserRound,
} from "lucide-react";
import AuthLayout from "./AuthLayout";

function Register() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    username: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    if (form.password !== form.confirmPassword) {
      return toast.error("Passwords do not match");
    }

    setIsSubmitting(true);
    try {
      await api.post("/auth/register", {
        username: form.username.trim(),
        email: form.email.trim().toLowerCase(),
        phone: form.phone.trim(),
        status: "Active",
        password: form.password,
      });
      toast.success("Registration successful! Please sign in.");
      navigate("/login", {
        state: { identifier: form.email.trim() || form.phone.trim() },
      });
    } catch (error) {
      toast.error(error.response?.data?.message || "Registration failed");
    } finally {
      setIsSubmitting(false);
    }
  };

  const inputClassName =
    "w-full rounded-xl border border-[#E5D7C6] bg-[#FCF9F4] py-2.5 pl-10 pr-4 text-sm font-medium text-[var(--brand-text)] outline-none transition-all placeholder:text-[var(--brand-muted)]/70 hover:border-[var(--brand-primary)]/40 focus:border-[var(--brand-primary)] focus:bg-[var(--brand-surface)] focus:ring-3 focus:ring-[var(--brand-primary)]/10";

  return (
    <AuthLayout
      alternatePrompt="Already have an account?"
      alternateLabel="Sign in"
      alternateTo="/login"
      title="Create Your Account"
      subtitle="Join Fashion Hub & Dress Studio for curated styles and seamless orders."
      showcaseBadge="Studio Membership"
      showcaseHeadingPrefix="Curated fashion for"
      showcaseHeadingHighlight="your signature look."
      showcaseDescription="Save your favorite silhouettes, track orders effortlessly, and explore fresh studio arrivals."
      splitLayout
    >
      <form onSubmit={handleSubmit} className="mx-auto w-full max-w-[420px] space-y-3">
        {/* Full Name */}
        <div>
          <label
            htmlFor="register-username"
            className="mb-1 block text-xs font-semibold text-[var(--brand-text)]"
          >
            Full Name
          </label>
          <div className="group relative">
            <UserRound
              size={16}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--brand-muted)] transition-colors group-focus-within:text-[var(--brand-primary)]"
            />
            <input
              id="register-username"
              name="username"
              type="text"
              autoComplete="name"
              placeholder="Enter your full name"
              value={form.username}
              onChange={handleChange}
              className={inputClassName}
              required
            />
          </div>
        </div>

        {/* Email & Mobile Number */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label
              htmlFor="register-email"
              className="mb-1 block text-xs font-semibold text-[var(--brand-text)]"
            >
              Email Address
            </label>
            <div className="group relative">
              <Mail
                size={16}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--brand-muted)] transition-colors group-focus-within:text-[var(--brand-primary)]"
              />
              <input
                id="register-email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                value={form.email}
                onChange={handleChange}
                className={inputClassName}
                required
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="register-phone"
              className="mb-1 block text-xs font-semibold text-[var(--brand-text)]"
            >
              Mobile Number
            </label>
            <div className="group relative">
              <Phone
                size={16}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--brand-muted)] transition-colors group-focus-within:text-[var(--brand-primary)]"
              />
              <input
                id="register-phone"
                name="phone"
                type="tel"
                autoComplete="tel"
                placeholder="9876543210"
                value={form.phone}
                onChange={handleChange}
                className={inputClassName}
                required
              />
            </div>
          </div>
        </div>

        {/* Password & Confirm Password */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label
              htmlFor="register-password"
              className="mb-1 block text-xs font-semibold text-[var(--brand-text)]"
            >
              Password
            </label>
            <div className="group relative">
              <LockKeyhole
                size={16}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--brand-muted)] transition-colors group-focus-within:text-[var(--brand-primary)]"
              />
              <input
                id="register-password"
                type={showPassword ? "text" : "password"}
                name="password"
                autoComplete="new-password"
                placeholder="Create password"
                value={form.password}
                onChange={handleChange}
                className={`${inputClassName} pr-10`}
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-[var(--brand-muted)] transition-colors hover:text-[var(--brand-primary)]"
              >
                {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
          </div>

          <div>
            <label
              htmlFor="register-confirm-password"
              className="mb-1 block text-xs font-semibold text-[var(--brand-text)]"
            >
              Confirm Password
            </label>
            <div className="group relative">
              <LockKeyhole
                size={16}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--brand-muted)] transition-colors group-focus-within:text-[var(--brand-primary)]"
              />
              <input
                id="register-confirm-password"
                type={showConfirmPassword ? "text" : "password"}
                name="confirmPassword"
                autoComplete="new-password"
                placeholder="Repeat password"
                value={form.confirmPassword}
                onChange={handleChange}
                className={`${inputClassName} pr-10`}
                required
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword((prev) => !prev)}
                aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-[var(--brand-muted)] transition-colors hover:text-[var(--brand-primary)]"
              >
                {showConfirmPassword ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
          </div>
        </div>

        {/* Create Account Button */}
        <button
          type="submit"
          disabled={isSubmitting}
          className="group relative mt-1 flex w-full items-center justify-center gap-2 overflow-hidden rounded-xl bg-gradient-to-r from-[var(--brand-primary-dark)] via-[var(--brand-primary)] to-[var(--brand-accent)] py-3 text-sm font-semibold tracking-wide text-[var(--brand-surface)] shadow-[0_10px_24px_-6px_rgba(122,31,92,0.5)] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_14px_28px_-6px_rgba(122,31,92,0.6)] active:translate-y-0 disabled:translate-y-0 disabled:opacity-75"
        >
          <span className="relative z-10 flex items-center gap-2">
            {isSubmitting ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                Creating account...
              </>
            ) : (
              <>
                Create Account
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
      </form>
    </AuthLayout>
  );
}

export default Register;
