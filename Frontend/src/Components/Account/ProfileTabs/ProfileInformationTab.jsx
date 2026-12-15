import { useContext, useRef, useState } from "react";
import { Camera, Check, Mail, Phone, UserRound } from "lucide-react";
import { toast } from "react-hot-toast";
import { AuthContext } from "../../../PrivateRouter/AuthContext";
import api from "../../../api";
import { resolveBackendImageUrl } from "../../Home/productDisplay";
import { profileInputClass } from "./profileStyles";

const ProfileInformationTab = ({ profile, setProfile }) => {
  const { user, login } = useContext(AuthContext);
  const photoInput = useRef(null);
  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const displayName = profile.name || profile.username || "My Account";
  const initials = displayName.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase();

  const updateField = (field, value) => {
    setProfile((current) => ({ ...current, [field]: value }));
  };

  const saveProfile = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      const { data } = await api.put("/auth/me", {
        name: profile.name,
        email: profile.email,
        phone: profile.phone,
        address: profile.address,
      });
      setProfile((current) => ({ ...current, ...data.user }));
      const token = localStorage.getItem("token");
      if (token) login({ ...user, ...data.user }, token);
      toast.success("Profile saved.");
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to save your profile.");
    } finally {
      setSaving(false);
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
      toast.error("Profile photos must be 2 MB or smaller.");
      return;
    }

    const formData = new FormData();
    formData.append("image", file);
    setUploadingPhoto(true);
    try {
      const { data } = await api.post("/auth/me/photo", formData);
      setProfile((current) => ({ ...current, ...data.user }));
      const token = localStorage.getItem("token");
      if (token) login({ ...user, ...data.user }, token);
      toast.success("Profile photo updated.");
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to upload your photo.");
    } finally {
      setUploadingPhoto(false);
    }
  };

  return (
    <form onSubmit={saveProfile} className="p-5 sm:p-7">
      <div className="grid gap-6 lg:grid-cols-[170px_minmax(0,1fr)]">
        <div className="flex flex-col items-center gap-3">
          <div className="flex h-40 w-40 items-center justify-center overflow-hidden rounded-2xl border border-[#e8cbbd] bg-[#f9eee5] text-4xl font-bold text-[var(--brand-primary)]">
            {profile.profile_image
              ? <img src={resolveBackendImageUrl(profile.profile_image)} alt={`${displayName}'s profile`} className="h-full w-full object-cover" />
              : initials}
          </div>
          <input ref={photoInput} type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={uploadPhoto} />
          <button type="button" disabled={uploadingPhoto} onClick={() => photoInput.current?.click()} className="inline-flex min-h-10 items-center gap-2 rounded-full border border-[#e8cbbd] bg-[#fff4ea] px-4 text-xs font-bold text-[var(--brand-primary-dark)] transition hover:bg-[#f8e5d7] disabled:opacity-60">
            <Camera size={15} /> {uploadingPhoto ? "Uploading…" : "Change Photo"}
          </button>
        </div>
        <div className="grid content-start gap-x-6 gap-y-5 sm:grid-cols-2">
          <label className="block text-sm font-bold text-[var(--brand-primary-dark)]">
            Full Name <span className="text-red-600">*</span>
            <input className={`${profileInputClass} pl-4`} value={profile.name || ""} onChange={(event) => updateField("name", event.target.value)} autoComplete="name" required minLength={2} />
          </label>
          <label className="block text-sm font-bold text-[var(--brand-primary-dark)]">
            Email Address <span className="text-red-600">*</span>
            <span className="relative block">
              <Mail size={17} className="absolute left-4 top-[27px] text-[var(--brand-primary-dark)]" aria-hidden="true" />
              <input className={`${profileInputClass} pl-11`} type="email" value={profile.email || ""} onChange={(event) => updateField("email", event.target.value)} autoComplete="email" required />
            </span>
          </label>
          <label className="block text-sm font-bold text-[var(--brand-primary-dark)]">
            Phone Number
            <span className="relative block">
              <Phone size={17} className="absolute left-4 top-[27px] text-[var(--brand-primary-dark)]" aria-hidden="true" />
              <input className={`${profileInputClass} pl-11`} type="tel" value={profile.phone || ""} onChange={(event) => updateField("phone", event.target.value)} autoComplete="tel" />
            </span>
          </label>
          <label className="block text-sm font-bold text-[var(--brand-primary-dark)]">
            Username
            <span className="relative block">
              <UserRound size={17} className="absolute left-4 top-[27px] text-[var(--brand-primary-dark)]" aria-hidden="true" />
              <input className={`${profileInputClass} bg-[#faf2ec] pl-11 text-[var(--brand-muted)]`} value={profile.username || ""} readOnly />
            </span>
          </label>
        </div>
      </div>
      <div className="mt-6 flex justify-end border-t border-[#f0dfd4] pt-5">
        <button type="submit" disabled={saving} className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-gradient-to-r from-[var(--brand-primary-dark)] to-[var(--brand-primary)] px-6 text-sm font-bold text-white shadow-md transition hover:shadow-lg disabled:opacity-60">
          <Check size={17} /> {saving ? "Saving…" : "Save Changes"}
        </button>
      </div>
    </form>
  );
};

export default ProfileInformationTab;
