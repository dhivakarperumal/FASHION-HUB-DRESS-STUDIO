import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Bell,
  CalendarDays,
  Check,
  CircleAlert,
  Eye,
  EyeOff,
  Home,
  KeyRound,
  LoaderCircle,
  Phone,
  RefreshCw,
  Save,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  UserRound
} from "lucide-react";
import { toast } from "react-hot-toast";
import { Link, useSearchParams } from "react-router-dom";
import { useAuth } from "../../PrivateRouter/AuthContext";
import api from "../../api";

const EMPTY_PROFILE = {
  user_id: "",
  username: "",
  name: "",
  email: "",
  phone: "",
  address: "",
  profile_image: "",
  role: "superadmin",
  status: "",
  created_at: "",
  updated_at: "",
  notification_preferences: { email: true, orders: true }
};

const BACKEND_URL = (import.meta.env.VITE_BACKEND_URL || "http://localhost:5000").replace(/\/$/, "");
const TABS = [
  { id: "personal", label: "Personal information", icon: UserRound },
  { id: "security", label: "Security", icon: KeyRound },
  { id: "notifications", label: "Notifications", icon: Bell }
];

function formatRole(value) {
  const role = String(value || "superadmin").toLowerCase().replace(/[\s_-]/g, "");
  if (role === "superadmin") return "Super Admin";
  return role.replace(/^\w/, (letter) => letter.toUpperCase());
}

function formatDate(value) {
  if (!value) return "Not available";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Not available"
    : date.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

function photoUrl(path) {
  if (!path) return "";
  if (/^(https?:|data:|blob:)/i.test(path)) return path;
  return `${BACKEND_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

export default function SuperProfile() {
  const { user, login } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [profile, setProfile] = useState(EMPTY_PROFILE);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [savingPreference, setSavingPreference] = useState("");
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [showPasswords, setShowPasswords] = useState(false);
  const [passwords, setPasswords] = useState({ current: "", next: "", confirm: "" });
  const photoInputRef = useRef(null);
  const requestedTab = searchParams.get("tab");
  const activeTab = TABS.some(({ id }) => id === requestedTab) ? requestedTab : "personal";

  const fetchProfile = useCallback(async (signal) => {
    const { data } = await api.get("/auth/me", signal ? { signal } : undefined);
    if (!data?.user) throw new Error("Profile response is missing user details");
    return {
      ...EMPTY_PROFILE,
      ...data.user,
      notification_preferences: {
        ...EMPTY_PROFILE.notification_preferences,
        ...(data.user.notification_preferences || {})
      }
    };
  }, []);

  const retryProfileLoad = async () => {
    setLoadError("");
    setLoading(true);
    try {
      setProfile(await fetchProfile());
    } catch (error) {
      console.error("Failed to load Super Admin profile:", error);
      setLoadError(error.response?.data?.message || "Unable to load your profile.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const controller = new AbortController();
    fetchProfile(controller.signal)
      .then(setProfile)
      .catch((error) => {
        if (controller.signal.aborted) return;
        console.error("Failed to load Super Admin profile:", error);
        setLoadError(error.response?.data?.message || "Unable to load your profile.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [fetchProfile]);

  const initials = useMemo(() => (profile.name || profile.username || "SA")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join(""), [profile.name, profile.username]);

  const updateField = (field, value) => {
    setProfile((current) => ({ ...current, [field]: value }));
  };

  const saveProfile = async (event) => {
    event.preventDefault();
    if (!profile.username.trim() || !profile.name.trim() || !profile.email.trim()) {
      toast.error("Name, username, and email are required.");
      return;
    }

    setSavingProfile(true);
    try {
      const { data } = await api.put("/auth/me", {
        username: profile.username,
        name: profile.name,
        email: profile.email,
        phone: profile.phone,
        address: profile.address
      });
      const updatedProfile = { ...profile, ...data.user };
      setProfile(updatedProfile);
      const token = localStorage.getItem("token");
      if (token) login({ ...user, ...data.user }, token);
      toast.success(data.message || "Profile updated.");
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to save your profile.");
    } finally {
      setSavingProfile(false);
    }
  };

  const changePassword = async (event) => {
    event.preventDefault();
    if (!passwords.current) {
      toast.error("Enter your current password.");
      return;
    }
    if (passwords.next.length < 8) {
      toast.error("New password must be at least 8 characters.");
      return;
    }
    if (passwords.next !== passwords.confirm) {
      toast.error("The new passwords do not match.");
      return;
    }

    setSavingPassword(true);
    try {
      const { data } = await api.put("/auth/me/password", {
        currentPassword: passwords.current,
        newPassword: passwords.next
      });
      setPasswords({ current: "", next: "", confirm: "" });
      toast.success(data.message || "Password updated.");
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to update your password.");
    } finally {
      setSavingPassword(false);
    }
  };

  const uploadPhoto = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      toast.error("Choose a JPG, PNG, or WEBP image.");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast.error("Profile images must be 2 MB or smaller.");
      return;
    }

    const formData = new FormData();
    formData.append("image", file);
    setUploadingPhoto(true);
    try {
      const { data } = await api.post("/auth/me/photo", formData);
      setProfile((current) => ({ ...current, ...data.user }));
      toast.success(data.message || "Profile photo updated.");
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to upload your photo.");
    } finally {
      setUploadingPhoto(false);
    }
  };

  const removePhoto = async () => {
    if (!window.confirm("Remove your profile photo?")) return;
    setUploadingPhoto(true);
    try {
      const { data } = await api.delete("/auth/me/photo");
      setProfile((current) => ({ ...current, ...data.user }));
      toast.success(data.message || "Profile photo removed.");
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to remove your photo.");
    } finally {
      setUploadingPhoto(false);
    }
  };

  const togglePreference = async (key) => {
    if (savingPreference) return;
    const previous = profile.notification_preferences;
    const next = { ...previous, [key]: !previous[key] };
    setProfile((current) => ({ ...current, notification_preferences: next }));
    setSavingPreference(key);
    try {
      const { data } = await api.put("/auth/me/notifications", next);
      setProfile((current) => ({
        ...current,
        notification_preferences: data.user.notification_preferences
      }));
      toast.success("Notification preference saved.");
    } catch (error) {
      setProfile((current) => ({ ...current, notification_preferences: previous }));
      toast.error(error.response?.data?.message || "Unable to save notification preference.");
    } finally {
      setSavingPreference("");
    }
  };

  const roleLabel = formatRole(profile.role || user?.role);
  const inputClass = "mt-2 w-full rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] px-4 py-3 text-sm font-medium text-[var(--brand-text)] outline-none transition placeholder:text-[var(--brand-muted)] hover:border-[var(--brand-border)] focus:border-[var(--brand-primary)] focus:ring-4 focus:ring-[var(--brand-primary)]/10";
  const labelClass = "block text-[10px] font-extrabold uppercase tracking-[0.12em] text-[var(--brand-muted)]";

  if (loading) {
    return (
      <div role="status" aria-label="Loading profile" className="mx-auto w-full max-w-[1400px] space-y-5 pb-8">
        <div className="h-48 animate-pulse rounded-[28px] bg-gradient-to-r from-[var(--brand-primary)] via-[var(--brand-primary)] to-[var(--brand-gold)]" />
        <div className="grid gap-5 lg:grid-cols-[260px_minmax(0,1fr)]">
          <div className="h-72 animate-pulse rounded-3xl bg-[var(--brand-surface)] shadow-sm ring-1 ring-[var(--brand-border)]/70" />
          <div className="h-96 animate-pulse rounded-3xl bg-[var(--brand-surface)] shadow-sm ring-1 ring-[var(--brand-border)]/70" />
        </div>
        <p className="flex items-center justify-center gap-2 text-sm font-semibold text-[var(--brand-muted)]">
          <LoaderCircle className="h-4 w-4 animate-spin text-[var(--brand-primary)]" /> Loading your profile...
        </p>
      </div>
    );
  }

  if (loadError) {
    return (
      <section role="alert" className="mx-auto max-w-xl rounded-3xl border border-[var(--brand-danger)] bg-gradient-to-br from-[var(--brand-surface)] to-[var(--brand-danger)]/60 p-8 text-center shadow-lg shadow-rose-950/[0.04]">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--brand-danger)] text-[var(--brand-danger)]">
          <CircleAlert size={22} />
        </span>
        <h2 className="mt-4 text-lg font-extrabold text-[var(--brand-text)]">Your profile could not load</h2>
        <p className="mt-1 text-sm text-[var(--brand-danger)]">{loadError}</p>
        <button type="button" onClick={retryProfileLoad} className="mt-5 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[var(--brand-primary-dark)] to-[var(--brand-primary)] px-5 py-2.5 text-sm font-extrabold text-[var(--brand-surface)] shadow-md shadow-emerald-950/15 transition hover:-translate-y-0.5">
          <RefreshCw size={15} />
          Try again
        </button>
      </section>
    );
  }

  return (
    <main className="mx-auto w-full max-w-[1400px] space-y-6 pb-8">
      <section className="relative isolate overflow-hidden rounded-[28px] border border-[var(--brand-primary)]/10 bg-gradient-to-br from-[var(--brand-primary-dark)] via-[var(--brand-primary-dark)] to-[var(--brand-primary-dark)] p-5 text-[var(--brand-surface)] shadow-[0_24px_60px_-34px_rgba(var(--brand-primary-rgb), 0.85)] sm:p-8">
        <div aria-hidden="true" className="absolute -right-20 -top-32 -z-10 h-80 w-80 rounded-full border-[34px] border-[var(--brand-surface)]/[0.04]" />
        <div aria-hidden="true" className="absolute -bottom-28 right-1/3 -z-10 h-56 w-56 rounded-full bg-[var(--brand-gold)]/[0.08] blur-3xl" />
        <div aria-hidden="true" className="absolute -left-20 -top-24 -z-10 h-64 w-64 rounded-full bg-[var(--brand-primary)]/[0.06] blur-3xl" />
        <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-5">
            <div className="relative h-24 w-24 shrink-0 rounded-[26px] bg-gradient-to-br from-[var(--brand-gold)] to-[var(--brand-gold)] p-1 shadow-xl shadow-black/20">
              <div className="flex h-full w-full items-center justify-center overflow-hidden rounded-[22px] bg-[var(--brand-primary-dark)] text-2xl font-black text-[var(--brand-gold)]">
                {profile.profile_image
                  ? <img src={photoUrl(profile.profile_image)} alt={`${profile.name || "Super Admin"} profile`} className="h-full w-full object-cover" />
                  : initials}
              </div>
              <span className="absolute -bottom-2 -right-2 flex h-8 w-8 items-center justify-center rounded-full border-[3px] border-[var(--brand-primary-dark)] bg-[var(--brand-primary)] text-[var(--brand-primary)]">
                <Check size={15} strokeWidth={3} />
              </span>
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full border border-[var(--brand-gold)]/20 bg-[var(--brand-gold)]/10 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-[0.15em] text-[var(--brand-gold)]">{roleLabel}</span>
                <span className="rounded-full border border-[var(--brand-surface)]/10 bg-[var(--brand-surface)]/[0.07] px-2.5 py-1 text-[10px] font-bold capitalize text-[var(--brand-surface)]/75">{profile.status || "Active"}</span>
              </div>
              <h2 className="mt-2 truncate text-2xl font-extrabold tracking-tight sm:text-3xl">{profile.name || profile.username}</h2>
              <p className="mt-1 truncate text-sm text-[var(--brand-surface)]/70">{profile.email}</p>
              <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-[var(--brand-surface)]/60">
                {profile.phone && <span className="inline-flex items-center gap-1.5"><Phone size={13} />{profile.phone}</span>}
                <span className="inline-flex items-center gap-1.5"><CalendarDays size={13} />Joined {formatDate(profile.created_at)}</span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:justify-end">
            <Link to="/superadmin" className="inline-flex items-center gap-2 rounded-xl border border-[var(--brand-surface)]/15 bg-[var(--brand-surface)]/[0.07] px-4 py-2.5 text-xs font-bold text-[var(--brand-surface)]/90 transition hover:border-[var(--brand-surface)]/25 hover:bg-[var(--brand-surface)]/[0.12]">
              <Home size={15} /> Dashboard
            </Link>
            <input ref={photoInputRef} type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={uploadPhoto} />
            <button type="button" disabled={uploadingPhoto} onClick={() => photoInputRef.current?.click()} className="inline-flex items-center gap-2 rounded-xl border border-[var(--brand-gold)]/30 bg-[var(--brand-gold)] px-4 py-2.5 text-xs font-extrabold text-[var(--brand-primary)] shadow-sm transition hover:-translate-y-0.5 hover:bg-[var(--brand-gold)] disabled:opacity-60">
              {uploadingPhoto ? <LoaderCircle size={15} className="animate-spin" /> : <Upload size={15} />}
              {uploadingPhoto ? "Updating..." : "Change photo"}
            </button>
            {profile.profile_image && (
              <button type="button" disabled={uploadingPhoto} onClick={() => void removePhoto()} className="inline-flex items-center gap-2 rounded-xl border border-[var(--brand-danger)]/20 bg-[var(--brand-danger)]/10 px-4 py-2.5 text-xs font-bold text-[var(--brand-danger)] transition hover:bg-[var(--brand-danger)]/20 disabled:opacity-60">
                <Trash2 size={14} /> Remove
              </button>
            )}
          </div>
        </div>
      </section>

      <div className="grid items-start gap-5 lg:grid-cols-[260px_minmax(0,1fr)]">
        <nav aria-label="Profile sections" className="rounded-3xl border border-[var(--brand-border)]/80 bg-[var(--brand-surface)] p-3 shadow-lg shadow-slate-900/[0.04]">
            <p className="px-3 pb-3 pt-2 text-[10px] font-extrabold uppercase tracking-[0.18em] text-[var(--brand-gold)]">Profile settings</p>
            <div role="tablist" aria-label="Profile settings" className="flex gap-1.5 overflow-x-auto border-t border-[var(--brand-surface)] pt-2 lg:flex-col">
            {TABS.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                role="tab"
                id={`super-profile-tab-${id}`}
                aria-selected={activeTab === id}
                aria-controls={`super-profile-panel-${id}`}
                onClick={() => setSearchParams(id === "personal" ? {} : { tab: id })}
                className={`inline-flex min-w-max items-center gap-3 rounded-2xl px-3 py-3 text-left text-sm font-semibold transition lg:w-full ${activeTab === id ? "bg-gradient-to-r from-[var(--brand-primary-dark)] to-[var(--brand-primary)] text-[var(--brand-surface)] shadow-lg shadow-emerald-950/15" : "text-[var(--brand-text)] hover:bg-[var(--brand-primary)]/70 hover:text-[var(--brand-primary)]"}`}
              >
                <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${activeTab === id ? "bg-[var(--brand-gold)] text-[var(--brand-primary)] shadow-sm" : "bg-[var(--brand-surface)] text-[var(--brand-muted)]"}`}><Icon size={17} /></span>
                <span>{label}</span>
                {activeTab === id && <span className="ml-auto hidden h-2 w-2 rounded-full bg-[var(--brand-gold)] shadow-[0_0_0_4px_rgba(var(--brand-gold-rgb), 0.12)] lg:block" />}
              </button>
            ))}
          </div>
          <div className="mt-4 hidden rounded-2xl border border-[var(--brand-gold)] bg-gradient-to-br from-[var(--brand-gold)] to-[var(--brand-gold)]/70 p-4 lg:block">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--brand-surface)] text-[var(--brand-gold)] shadow-sm">
              <Sparkles size={17} />
            </span>
            <p className="mt-3 text-xs font-extrabold text-[var(--brand-text)]">Keep your account secure</p>
            <p className="mt-1 text-[11px] leading-5 text-[var(--brand-muted)]">Use a unique password and keep your contact details up to date.</p>
          </div>
        </nav>

        <section
          role="tabpanel"
          id={`super-profile-panel-${activeTab}`}
          aria-labelledby={`super-profile-tab-${activeTab}`}
          className="min-w-0 rounded-3xl border border-[var(--brand-border)]/80 bg-[var(--brand-surface)] p-5 shadow-lg shadow-slate-900/[0.04] sm:p-7"
        >
          {activeTab === "personal" && (
            <div className="space-y-6">
              <div className="flex items-center gap-3 border-b border-[var(--brand-surface)] pb-5">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[var(--brand-primary)] text-[var(--brand-primary)]">
                  <UserRound size={20} />
                </span>
                <div>
                  <h2 className="text-xl font-extrabold tracking-tight text-[var(--brand-text)]">Personal information</h2>
                  <p className="mt-1 text-sm text-[var(--brand-muted)]">Update the details associated with your Super Admin account.</p>
                </div>
              </div>
              <div className="grid gap-6 xl:grid-cols-[minmax(0,1.3fr)_minmax(240px,0.7fr)]">
                <form onSubmit={saveProfile} className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className={labelClass}>Full name *
                      <input className={inputClass} value={profile.name} onChange={(event) => updateField("name", event.target.value)} autoComplete="name" required maxLength={150} />
                    </label>
                    <label className={labelClass}>Email address *
                      <input className={inputClass} type="email" value={profile.email} onChange={(event) => updateField("email", event.target.value)} autoComplete="email" required maxLength={255} />
                    </label>
                    <label className={labelClass}>Mobile number
                      <input className={inputClass} type="tel" value={profile.phone || ""} onChange={(event) => updateField("phone", event.target.value)} autoComplete="tel" maxLength={20} />
                    </label>
                    <label className={labelClass}>Username
                      <input className={`${inputClass} bg-[var(--brand-surface)] text-[var(--brand-muted)]`} value={profile.username} readOnly autoComplete="username" />
                    </label>
                    <label className={`${labelClass} sm:col-span-2`}>Address
                      <textarea className={`${inputClass} min-h-28 resize-y`} value={profile.address || ""} onChange={(event) => updateField("address", event.target.value)} placeholder="Add your address" maxLength={5000} />
                    </label>
                  </div>
                  <div className="flex justify-end border-t border-[var(--brand-surface)] pt-4">
                    <button type="submit" disabled={savingProfile} className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[var(--brand-primary-dark)] to-[var(--brand-primary)] px-5 py-3 text-sm font-extrabold text-[var(--brand-surface)] shadow-md shadow-emerald-950/15 transition hover:-translate-y-0.5 hover:shadow-lg disabled:cursor-wait disabled:opacity-60">
                      {savingProfile ? <LoaderCircle size={16} className="animate-spin" /> : <Save size={16} />}
                      {savingProfile ? "Saving..." : "Save changes"}
                    </button>
                  </div>
                </form>

                <aside className="h-fit rounded-2xl border border-[var(--brand-primary)] bg-gradient-to-br from-[var(--brand-primary)]/70 via-[var(--brand-surface)] to-[var(--brand-surface)] p-5 shadow-sm">
                  <div className="flex items-center gap-2">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--brand-surface)] text-[var(--brand-primary)] shadow-sm">
                      <ShieldCheck size={17} />
                    </span>
                    <div>
                      <p className="text-[9px] font-extrabold uppercase tracking-[0.14em] text-[var(--brand-primary)]">Profile summary</p>
                      <h3 className="text-sm font-extrabold text-[var(--brand-text)]">Account overview</h3>
                    </div>
                  </div>
                  <dl className="mt-4 divide-y divide-[var(--brand-border)]/70 text-xs">
                    <div className="flex justify-between gap-3 py-3"><dt className="text-[var(--brand-muted)]">Role</dt><dd className="font-bold text-[var(--brand-text)]">{roleLabel}</dd></div>
                    <div className="flex justify-between gap-3 py-3"><dt className="text-[var(--brand-muted)]">Account status</dt><dd className="font-bold capitalize text-[var(--brand-primary)]">{profile.status || "Active"}</dd></div>
                    <div className="flex justify-between gap-3 py-3"><dt className="text-[var(--brand-muted)]">Member since</dt><dd className="text-right font-semibold text-[var(--brand-text)]">{formatDate(profile.created_at)}</dd></div>
                    <div className="flex justify-between gap-3 py-3"><dt className="text-[var(--brand-muted)]">Last updated</dt><dd className="text-right font-semibold text-[var(--brand-text)]">{formatDate(profile.updated_at)}</dd></div>
                  </dl>
                </aside>
              </div>
            </div>
          )}

          {activeTab === "security" && (
            <div className="space-y-6">
              <div className="flex items-center gap-3 border-b border-[var(--brand-surface)] pb-5">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[var(--brand-gold)] text-[var(--brand-gold)]">
                  <KeyRound size={20} />
                </span>
                <div>
                  <h2 className="text-xl font-extrabold tracking-tight text-[var(--brand-text)]">Account security</h2>
                  <p className="mt-1 text-sm text-[var(--brand-muted)]">Change your password to help protect your administrator access.</p>
                </div>
              </div>
              <div className="grid gap-6 xl:grid-cols-[minmax(0,1.15fr)_minmax(240px,0.85fr)]">
                <form onSubmit={changePassword} className="space-y-5 rounded-2xl border border-[var(--brand-surface)] bg-[var(--brand-surface)]/40 p-4 sm:p-5">
                  <div className="rounded-xl border border-[var(--brand-gold)]/80 bg-gradient-to-r from-[var(--brand-gold)] to-[var(--brand-gold)]/70 p-4 text-sm leading-6 text-[var(--brand-gold)]">
                    Choose a strong password that you do not use for other accounts. Your password is never shown here.
                  </div>
                  <div className="space-y-4">
                    {[
                      ["current", "Current password", "current-password"],
                      ["next", "New password", "new-password"],
                      ["confirm", "Confirm new password", "new-password"]
                    ].map(([key, label, autoComplete]) => (
                      <label key={key} className={`${labelClass} relative`}>
                        {label}
                        <input
                          className={`${inputClass} pr-12`}
                          type={showPasswords ? "text" : "password"}
                          value={passwords[key]}
                          onChange={(event) => setPasswords((current) => ({ ...current, [key]: event.target.value }))}
                          autoComplete={autoComplete}
                          required
                        />
                        {key !== "confirm" && (
                          <button type="button" aria-label={showPasswords ? "Hide passwords" : "Show passwords"} onClick={() => setShowPasswords((visible) => !visible)} className="absolute bottom-3 right-4 rounded-md p-1 text-[var(--brand-muted)] transition hover:bg-[var(--brand-surface)] hover:text-[var(--brand-primary)]">
                            {showPasswords ? <EyeOff size={17} /> : <Eye size={17} />}
                          </button>
                        )}
                      </label>
                    ))}
                  </div>
                  <div className="flex justify-end border-t border-[var(--brand-border)]/70 pt-4">
                    <button type="submit" disabled={savingPassword} className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[var(--brand-primary-dark)] to-[var(--brand-primary)] px-5 py-3 text-sm font-extrabold text-[var(--brand-surface)] shadow-md shadow-emerald-950/15 transition hover:-translate-y-0.5 hover:shadow-lg disabled:cursor-wait disabled:opacity-60">
                      {savingPassword ? <LoaderCircle size={16} className="animate-spin" /> : <KeyRound size={16} />}
                      {savingPassword ? "Updating..." : "Update password"}
                    </button>
                  </div>
                </form>

                <aside className="h-fit rounded-2xl border border-[var(--brand-primary)] bg-gradient-to-br from-[var(--brand-primary)]/80 via-[var(--brand-surface)] to-[var(--brand-surface)] p-5">
                  <div className="flex items-center gap-2">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--brand-surface)] text-[var(--brand-primary)] shadow-sm">
                      <ShieldCheck size={17} />
                    </span>
                    <div>
                      <p className="text-[9px] font-extrabold uppercase tracking-[0.14em] text-[var(--brand-primary)]">Security checklist</p>
                      <h3 className="text-sm font-extrabold text-[var(--brand-text)]">Before you save</h3>
                    </div>
                  </div>
                  <ul className="mt-4 space-y-3 text-xs text-[var(--brand-text)]">
                    <li className="flex items-start gap-2.5">
                      <Check size={15} className="mt-0.5 shrink-0 text-[var(--brand-primary)]" />
                      Use at least 8 characters for your new password.
                    </li>
                    <li className="flex items-start gap-2.5">
                      <Check size={15} className="mt-0.5 shrink-0 text-[var(--brand-primary)]" />
                      Enter your current password to confirm the change.
                    </li>
                    <li className="flex items-start gap-2.5">
                      <Check size={15} className="mt-0.5 shrink-0 text-[var(--brand-primary)]" />
                      Make sure both new password fields match.
                    </li>
                  </ul>
                </aside>
              </div>
            </div>
          )}

          {activeTab === "notifications" && (
            <div className="space-y-6">
              <div className="flex items-center gap-3 border-b border-[var(--brand-surface)] pb-5">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[var(--brand-primary)] text-[var(--brand-primary)]">
                  <Bell size={20} />
                </span>
                <div>
                  <h2 className="text-xl font-extrabold tracking-tight text-[var(--brand-text)]">Notification preferences</h2>
                  <p className="mt-1 text-sm text-[var(--brand-muted)]">Choose which account updates you would like to receive.</p>
                </div>
              </div>
              {[
                ["email", "Email notifications", "Receive important account and platform updates by email."],
                ["orders", "Order notifications", "Receive updates about new orders and enquiries."]
              ].map(([key, label, description]) => (
                <div key={key} className="flex items-center justify-between gap-5 rounded-2xl border border-[var(--brand-border)] bg-gradient-to-r from-[var(--brand-surface)] to-[var(--brand-surface)]/70 p-4 shadow-sm transition hover:border-[var(--brand-primary)] hover:shadow-md sm:p-5">
                  <div className="flex min-w-0 items-start gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--brand-gold)] text-[var(--brand-gold)]"><Bell size={18} /></span>
                    <div>
                      <h3 className="text-sm font-bold text-[var(--brand-text)]">{label}</h3>
                      <p className="mt-1 text-xs leading-5 text-[var(--brand-muted)]">{description}</p>
                      <span className={`mt-2 inline-flex rounded-full px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wider ${profile.notification_preferences[key] ? "bg-[var(--brand-primary)] text-[var(--brand-primary)]" : "bg-[var(--brand-surface)] text-[var(--brand-muted)]"}`}>
                        {profile.notification_preferences[key] ? "Enabled" : "Disabled"}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={Boolean(profile.notification_preferences[key])}
                    aria-label={label}
                    disabled={Boolean(savingPreference)}
                    onClick={() => void togglePreference(key)}
                    className={`relative h-6 w-11 shrink-0 rounded-full transition focus:outline-none focus:ring-4 focus:ring-[var(--brand-primary)]/15 disabled:opacity-60 ${profile.notification_preferences[key] ? "bg-[var(--brand-primary)]" : "bg-[var(--brand-border)]"}`}
                  >
                    {savingPreference === key && <LoaderCircle size={13} className="absolute left-1 top-1 animate-spin text-[var(--brand-surface)]" />}
                    <span className={`absolute top-1 h-4 w-4 rounded-full bg-[var(--brand-surface)] shadow transition-all ${profile.notification_preferences[key] ? "left-6" : "left-1"}`} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}