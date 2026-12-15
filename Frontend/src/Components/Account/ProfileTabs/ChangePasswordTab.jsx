import { useState } from "react";
import { Check, Eye, EyeOff } from "lucide-react";
import { toast } from "react-hot-toast";
import api from "../../../api";

const ChangePasswordTab = () => {
  const [passwords, setPasswords] = useState({ current: "", next: "", confirm: "" });
  const [visiblePasswords, setVisiblePasswords] = useState({ current: false, next: false, confirm: false });
  const [changingPassword, setChangingPassword] = useState(false);

  const changePassword = async (event) => {
    event.preventDefault();
    if (passwords.next.length < 8) {
      toast.error("New password must be at least 8 characters.");
      return;
    }
    if (passwords.next !== passwords.confirm) {
      toast.error("The new passwords do not match.");
      return;
    }

    setChangingPassword(true);
    try {
      await api.put("/auth/me/password", {
        currentPassword: passwords.current,
        newPassword: passwords.next,
      });
      setPasswords({ current: "", next: "", confirm: "" });
      toast.success("Password updated.");
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to update your password.");
    } finally {
      setChangingPassword(false);
    }
  };

  const inputClass = "mt-2 min-h-12 w-full rounded-xl border border-[#e8cbbd] bg-white/70 px-4 text-sm text-[var(--brand-text)] outline-none transition focus:border-[var(--brand-primary)] focus:ring-4 focus:ring-[var(--brand-primary)]/10";

  return (
    <form onSubmit={changePassword} className="space-y-5 p-5 sm:p-8">
      {[
        ["current", "Current Password", "current-password"],
        ["next", "New Password", "new-password"],
        ["confirm", "Confirm New Password", "new-password"],
      ].map(([field, label, autoComplete]) => (
        <label key={field} className="block text-sm font-bold text-[var(--brand-primary-dark)]">
          {label}
          <span className="relative block">
            <input
              className={`${inputClass} pr-12`}
              type={visiblePasswords[field] ? "text" : "password"}
              autoComplete={autoComplete}
              value={passwords[field]}
              onChange={(event) => setPasswords((current) => ({ ...current, [field]: event.target.value }))}
              required
            />
            <button
              type="button"
              aria-label={`${visiblePasswords[field] ? "Hide" : "Show"} ${label.toLowerCase()}`}
              onClick={() => setVisiblePasswords((current) => ({ ...current, [field]: !current[field] }))}
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-[var(--brand-muted)] transition hover:bg-[var(--brand-primary)]/10 hover:text-[var(--brand-primary)]"
            >
              {visiblePasswords[field] ? <EyeOff size={17} /> : <Eye size={17} />}
            </button>
          </span>
        </label>
      ))}
      <div className="flex justify-end border-t border-[#f0dfd4] pt-5">
        <button type="submit" disabled={changingPassword} className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-gradient-to-r from-[var(--brand-primary-dark)] to-[var(--brand-primary)] px-6 text-sm font-bold text-white shadow-md disabled:opacity-60">
          <Check size={17} /> {changingPassword ? "Saving…" : "Update Password"}
        </button>
      </div>
    </form>
  );
};

export default ChangePasswordTab;
