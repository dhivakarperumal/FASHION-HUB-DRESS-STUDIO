import { useState, useContext } from "react";
import api from "../../api";
import { useLocation, useNavigate } from "react-router-dom";
import { AuthContext } from "../../PrivateRouter/AuthContext";
import { toast } from "react-hot-toast";
import { Eye, EyeOff } from "lucide-react";
import AuthLayout from "./AuthLayout";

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
  const [showPassword, setShowPassword] = useState(false);

  const [form, setForm] = useState({
    identifier: location.state?.identifier || "",
    password: "",
  });

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post("/auth/login", form);
      login(res.data.user, res.data.token);
      toast.success("Login successful!");
      navigate(getPostLoginPath(res.data.user.role));
    } catch (error) {
      console.error("Login Error:", error);
      toast.error(error.response?.data?.message || "Login failed");
    }
  };

  return (
    <AuthLayout
      alternatePrompt="New gold shop?"
      alternateLabel="Register here"
      alternateTo="/register"
      contentClassName="flex flex-col items-center justify-center"
      splitLayout
      fixedHeight
      hideHeader
    >
      <div className="mx-auto mb-4 w-full max-w-md text-center">
        <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--brand-primary)]">Secure admin access</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-[var(--brand-primary-dark)]">Login</h1>
        <p className="mt-1 text-sm text-[var(--brand-text)]">Sign in to your Fashion Hub account to continue.</p>
      </div>
      <form onSubmit={handleSubmit} className="mx-auto w-full max-w-md space-y-5">
            {/* Email/Mobile */}
            <div>
              <label className="block text-sm font-semibold text-[var(--brand-text)] mb-1.5 ml-1 tracking-wide">
                Email / Mobile Number
              </label>
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <svg className="h-5 w-5 text-[var(--brand-muted)] group-focus-within:text-primary transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                </div>
                <input
                  name="identifier"
                  type="text"
                  placeholder="Enter your email or mobile number"
                  value={form.identifier}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] p-3.5 pl-12 text-sm font-medium text-[var(--brand-text)] outline-none transition-all focus:border-[var(--brand-primary)] focus:ring-2 focus:ring-[var(--brand-primary)]/15"
                  required
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label className="block text-sm font-semibold text-[var(--brand-text)] mb-1.5 ml-1 tracking-wide">
                Password
              </label>
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <svg className="h-5 w-5 text-[var(--brand-muted)] group-focus-within:text-primary transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                  </svg>
                </div>
                <input
                  type={showPassword ? "text" : "password"}
                  name="password"
                  placeholder="Enter your password"
                  onChange={handleChange}
                  className="w-full rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] p-3.5 pl-12 pr-12 text-sm font-medium text-[var(--brand-text)] outline-none transition-all focus:border-[var(--brand-primary)] focus:ring-2 focus:ring-[var(--brand-primary)]/15"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-[var(--brand-muted)] hover:text-primary transition-colors cursor-pointer"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            {/* Remember & Forgot */}
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 cursor-pointer group">
                <input type="checkbox" className="w-4 h-4 rounded border-[var(--brand-border)] accent-primary" />
                <span className="text-sm text-[var(--brand-text)] group-hover:text-primary transition-colors">Remember Me</span>
              </label>
              <a href="#" className="text-sm font-semibold text-primary-light hover:text-primary hover:underline transition-colors">
                Forgot Password?
              </a>
            </div>

            {/* Login Button */}
            <button
              type="submit"
              className="w-full rounded-xl bg-gradient-to-r from-[var(--brand-primary-dark)] to-[var(--brand-primary)] py-3.5 font-semibold text-[var(--brand-surface)] shadow-lg shadow-emerald-900/20 transition-all hover:-translate-y-0.5 hover:from-[var(--brand-primary-dark)] hover:to-[var(--brand-primary-dark)] flex items-center justify-center gap-2 relative overflow-hidden group cursor-pointer"
            >
              <span className="relative z-10 flex items-center gap-2 tracking-wide">
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                </svg>
                Secure Login
              </span>
              <div className="absolute inset-0 bg-[var(--brand-surface)]/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300" />
            </button>

          </form>

    </AuthLayout>

  );
}

export default Login;
