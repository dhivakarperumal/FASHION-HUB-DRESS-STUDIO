import { useState } from "react";
import { Check, Eye, EyeOff, ShieldCheck } from "lucide-react";
import { toast } from "react-hot-toast";
import api from "../../../api";
import { profileInputClass } from "./profileStyles";
import { FiligreeDivider } from "./ProfileThemeElements";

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

  return (
    <form onSubmit={changePassword} className="space-y-5 p-5 sm:p-8">
      <div className="flex items-start gap-3 rounded-[16px] border border-[#d9ae57]/70 bg-gradient-to-r from-[#fff8ea]/90 via-[#fef1d8]/80 to-[#fff9f0]/90 px-4 py-3 backdrop-blur-sm">
        <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#e2b85b] bg-gradient-to-b from-[#6e164c] to-[#460830] text-[#f7da8a]">
          <ShieldCheck size={15} aria-hidden="true" />
        </span>
        <div>
          <p className="text-[12.5px] font-bold text-[#4a0b33]">Keep your account secure</p>
          <p className="mt-0.5 text-[11.5px] leading-5 text-[#6f4f58]">
            Use at least 8 characters with a mix of letters, numbers, and symbols.
          </p>
        </div>
      </div>

      {[
        ["current", "Current Password", "current-password"],
        ["next", "New Password", "new-password"],
        ["confirm", "Confirm New Password", "new-password"],
      ].map(([field, label, autoComplete]) => (
        <label key={field} className="block text-[13px] font-bold text-[#3a0a29]">
          {label}
          <span className="relative block">
            <input
              className={`${profileInputClass} pr-12`}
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
              className="absolute right-3 top-1/2 mt-1 -translate-y-1/2 rounded-full p-1.5 text-[#6f4f58] transition hover:bg-[#f6e8d4] hover:text-[#4a0b33]"
            >
              {visiblePasswords[field] ? <EyeOff size={17} /> : <Eye size={17} />}
            </button>
          </span>
        </label>
      ))}

      <FiligreeDivider className="my-5" />

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={changingPassword}
          className="luxury-card-btn inline-flex min-h-[46px] items-center gap-2 rounded-full px-7 text-[13.5px] font-bold text-white transition hover:-translate-y-0.5 disabled:opacity-60 disabled:hover:translate-y-0"
        >
          <Check size={17} className="text-[#f7da8a]" />
          {changingPassword ? "Saving…" : "Update Password"}
        </button>
      </div>
    </form>
  );
};

export default ChangePasswordTab;
