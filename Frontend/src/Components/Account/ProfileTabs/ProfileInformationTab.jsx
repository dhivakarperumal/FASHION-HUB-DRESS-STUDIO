import { useContext, useRef, useState } from "react";
import { Camera, Check, Mail, Phone, UserRound } from "lucide-react";
import { toast } from "react-hot-toast";
import { AuthContext } from "../../../PrivateRouter/AuthContext";
import api from "../../../api";
import { resolveBackendImageUrl } from "../../Home/productDisplay";
import { profileInputClass } from "./profileStyles";
import { FiligreeDivider } from "./ProfileThemeElements";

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
      <div className="grid gap-6 lg:grid-cols-[190px_minmax(0,1fr)]">
        <div className="flex flex-col items-center gap-3.5 rounded-[18px] border-[1.5px] border-[#d9ae57]/75 bg-gradient-to-b from-[#fffdf9]/85 to-[#f8ebda]/70 p-4 backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.95)]">
          <div className="flex h-36 w-36 items-center justify-center overflow-hidden rounded-2xl border-[2px] border-[#dfb55d] bg-gradient-to-br from-[#fcefd7] via-[#f6e1bc] to-[#e9c888] p-1 text-4xl font-bold text-[#4a0b33] shadow-[0_8px_20px_-8px_rgba(74,15,53,0.28)]">
            {profile.profile_image ? (
              <img
                src={resolveBackendImageUrl(profile.profile_image)}
                alt={`${displayName}'s profile`}
                className="h-full w-full rounded-[12px] object-cover"
              />
            ) : (
              <span className="flex h-full w-full items-center justify-center rounded-[12px] bg-[#fffaf2]/70 font-serif">
                {initials}
              </span>
            )}
          </div>
          <input ref={photoInput} type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={uploadPhoto} />
          <button
            type="button"
            disabled={uploadingPhoto}
            onClick={() => photoInput.current?.click()}
            className="luxury-card-btn-light inline-flex min-h-10 items-center gap-2 rounded-full px-4 text-xs font-bold text-[#4a0b33] transition hover:-translate-y-0.5 disabled:opacity-60"
          >
            <Camera size={15} className="text-[#6e164c]" />
            {uploadingPhoto ? "Uploading…" : "Change Photo"}
          </button>
          <p className="text-center text-[10.5px] font-medium text-[#755e59]">
            JPG, PNG, or WEBP · Max 2 MB
          </p>
        </div>

        <div className="grid content-start gap-x-6 gap-y-5 sm:grid-cols-2">
          <label className="block text-[13px] font-bold text-[#3a0a29]">
            Full Name <span className="text-[#b91c1c]">*</span>
            <input
              className={`${profileInputClass} pl-4`}
              value={profile.name || ""}
              onChange={(event) => updateField("name", event.target.value)}
              autoComplete="name"
              required
              minLength={2}
            />
          </label>
          <label className="block text-[13px] font-bold text-[#3a0a29]">
            Email Address <span className="text-[#b91c1c]">*</span>
            <span className="relative block">
              <Mail size={16} className="absolute left-4 top-[27px] text-[#6e164c]" aria-hidden="true" />
              <input
                className={`${profileInputClass} pl-11`}
                type="email"
                value={profile.email || ""}
                onChange={(event) => updateField("email", event.target.value)}
                autoComplete="email"
                required
              />
            </span>
          </label>
          <label className="block text-[13px] font-bold text-[#3a0a29]">
            Phone Number
            <span className="relative block">
              <Phone size={16} className="absolute left-4 top-[27px] text-[#6e164c]" aria-hidden="true" />
              <input
                className={`${profileInputClass} pl-11`}
                type="tel"
                value={profile.phone || ""}
                onChange={(event) => updateField("phone", event.target.value)}
                autoComplete="tel"
              />
            </span>
          </label>
          <label className="block text-[13px] font-bold text-[#3a0a29]">
            Username
            <span className="relative block">
              <UserRound size={16} className="absolute left-4 top-[27px] text-[#8a6d65]" aria-hidden="true" />
              <input
                className={`${profileInputClass} bg-[#f7ede0]/80 pl-11 text-[#755e59]`}
                value={profile.username || ""}
                readOnly
              />
            </span>
          </label>
        </div>
      </div>

      <FiligreeDivider className="my-6" />

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={saving}
          className="luxury-card-btn inline-flex min-h-[46px] items-center gap-2 rounded-full px-7 text-[13.5px] font-bold tracking-[0.01em] text-white transition hover:-translate-y-0.5 disabled:opacity-60 disabled:hover:translate-y-0"
        >
          <Check size={17} className="text-[#f7da8a]" />
          {saving ? "Saving…" : "Save Changes"}
        </button>
      </div>
    </form>
  );
};

export default ProfileInformationTab;
