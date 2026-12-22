import { useEffect, useState } from "react";
import { FiArrowLeft, FiSave } from "react-icons/fi";
import { Link } from "react-router-dom";
import { toast } from "react-hot-toast";
import api from "../../api";
import { AdminSkeletonBlock } from "../Components/AdminSkeletons";

const normalizeSections = (sections) =>
  [...sections]
    .sort((first, second) => first.position - second.position)
    .map((section, index) => ({ ...section, position: index + 1 }));

const HomeSectionSettings = () => {
  const [sections, setSections] = useState([]);
  const [savedSections, setSavedSections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    api.get("/home-section-settings")
      .then(({ data }) => {
        if (active && Array.isArray(data)) {
          const normalized = normalizeSections(data);
          setSections(normalized);
          setSavedSections(normalized);
        }
      })
      .catch((error) => {
        console.error("Failed to load home section settings:", error);
        toast.error(error.response?.data?.message || "Could not load home section settings.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  const setSectionPosition = (id, value) => {
    const targetPosition = Number(value);
    if (!Number.isSafeInteger(targetPosition) ||
        targetPosition < 1 ||
        targetPosition > sections.length) return;

    setSections((current) => {
      const selectedSection = current.find((section) => section.id === id);
      if (!selectedSection) return current;
      const currentPosition = selectedSection.position;
      if (currentPosition === targetPosition) return current;

      return current.map((section) => {
        if (section.id === id) return { ...section, position: targetPosition };
        if (targetPosition < currentPosition &&
            section.position >= targetPosition &&
            section.position < currentPosition) {
          return { ...section, position: section.position + 1 };
        }
        if (targetPosition > currentPosition &&
            section.position > currentPosition &&
            section.position <= targetPosition) {
          return { ...section, position: section.position - 1 };
        }
        return section;
      });
    });
  };

  const toggleVisibility = (id) => {
    setSections((current) =>
      current.map((section) =>
        section.id === id ? { ...section, visible: !section.visible } : section
      )
    );
  };

  const hasChanges = JSON.stringify(normalizeSections(sections)) !==
    JSON.stringify(normalizeSections(savedSections));

  const saveSettings = async () => {
    if (!hasChanges || saving) return;
    setSaving(true);
    try {
      const payload = normalizeSections(sections);
      const { data } = await api.put("/home-section-settings", { sections: payload });
      const normalized = normalizeSections(data);
      setSections(normalized);
      setSavedSections(normalized);
      toast.success("Home page section settings updated.");
    } catch (error) {
      console.error("Failed to save home section settings:", error);
      toast.error(error.response?.data?.message || "Could not save home section settings.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="mx-auto max-w-5xl space-y-6">
      <header className="rounded-2xl bg-gradient-to-r from-[var(--brand-primary-dark)] via-[var(--brand-primary-dark)] to-[var(--brand-primary)] px-5 py-6 text-[var(--brand-surface)] shadow-lg sm:px-7">
        <Link to="/admin/settings" className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--brand-surface)]/80 transition hover:text-[var(--brand-surface)]">
          <FiArrowLeft /> All Settings
        </Link>
        <p className="mt-4 text-xs font-bold uppercase tracking-[0.18em] text-[var(--brand-gold-light)]">Admin preferences</p>
        <h1 className="mt-1 text-2xl font-black sm:text-3xl">Home Page Sections</h1>
        <p className="mt-2 max-w-2xl text-sm text-[var(--brand-surface)]/75">
          Set each section’s numeric order and choose whether it appears on the homepage.
        </p>
      </header>

      <section className="rounded-2xl border border-[var(--brand-border)] bg-[var(--brand-surface)] p-5 shadow-sm sm:p-7">
        {loading ? (
          <div className="space-y-3" role="status" aria-label="Loading home page sections">
            {[0, 1, 2, 3, 4, 5].map((item) => (
              <article key={item} aria-hidden="true" className="grid grid-cols-[minmax(0,1fr)_3.5rem_6.75rem] items-center gap-2 rounded-xl border border-[var(--brand-border)] bg-white p-3 sm:grid-cols-[minmax(0,1fr)_4.5rem_8rem] sm:gap-3 sm:p-4">
                <div className="flex items-center gap-3">
                  <AdminSkeletonBlock className="h-9 w-9 shrink-0 rounded-full" />
                  <div className="min-w-0 flex-1 space-y-2">
                    <AdminSkeletonBlock className="h-4 w-2/3" />
                    <AdminSkeletonBlock className="h-3 w-1/2" />
                  </div>
                </div>
                <AdminSkeletonBlock className="h-9 w-full rounded-lg" />
                <div className="flex justify-center"><AdminSkeletonBlock className="h-6 w-6 rounded-full" /></div>
              </article>
            ))}
          </div>
        ) : (
          <div className="space-y-3">
            <div className="grid grid-cols-[minmax(0,1fr)_3.5rem_6.75rem] items-center gap-2 px-3 text-center text-xs font-bold uppercase leading-tight tracking-wide text-[var(--brand-muted)] sm:grid-cols-[minmax(0,1fr)_4.5rem_8rem] sm:gap-3 sm:px-4">
              <span className="text-left">Section</span>
              <span>Order</span>
              <span>Show on homepage</span>
            </div>
            {sections.map((section, index) => (
              <article
                key={section.id}
                className={`grid grid-cols-[minmax(0,1fr)_3.5rem_6.75rem] items-center gap-2 rounded-xl border p-3 transition sm:grid-cols-[minmax(0,1fr)_4.5rem_8rem] sm:gap-3 sm:p-4 ${
                  section.visible
                    ? "border-[var(--brand-border)] bg-white"
                    : "border-[var(--brand-border)] bg-[var(--brand-background)] opacity-75"
                }`}
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--brand-primary)] text-sm font-black text-white">
                    {index + 1}
                  </span>
                  <div className="min-w-0">
                    <h2 className="font-bold text-[var(--brand-text)]">{section.label}</h2>
                    <p className="mt-0.5 text-xs text-[var(--brand-muted)]">
                      {section.visible ? "Shown on homepage" : "Hidden from homepage"}
                    </p>
                  </div>
                </div>
                <input
                  type="number"
                  min="1"
                  max={sections.length}
                  step="1"
                  value={section.position}
                  onChange={(event) => setSectionPosition(section.id, event.target.value)}
                  aria-label={`Order for ${section.label}`}
                  className="h-9 w-full rounded-lg border border-[var(--brand-border)] bg-white text-center text-sm font-bold text-[var(--brand-primary)] outline-none focus:border-[var(--brand-primary)] focus:ring-2 focus:ring-[var(--brand-primary)]/20"
                />
                <label className="inline-flex cursor-pointer items-center justify-center gap-2">
                  <input
                    type="checkbox"
                    checked={section.visible}
                    onChange={() => toggleVisibility(section.id)}
                    aria-label={`${section.visible ? "Hide" : "Show"} ${section.label} on homepage`}
                    className="peer sr-only"
                  />
                  <span
                    aria-hidden="true"
                    className={`relative h-6 w-11 rounded-full transition-colors ${
                      section.visible ? "bg-[var(--brand-primary)]" : "bg-gray-300"
                    } after:absolute after:left-0.5 after:top-0.5 after:h-5 after:w-5 after:rounded-full after:bg-white after:shadow after:transition-transform ${
                      section.visible ? "after:translate-x-5" : ""
                    } peer-focus-visible:outline-none peer-focus-visible:ring-2 peer-focus-visible:ring-[var(--brand-primary)] peer-focus-visible:ring-offset-2`}
                  />
                  <span className="min-w-8 text-xs font-bold text-[var(--brand-muted)]">
                    {section.visible ? "Yes" : "No"}
                  </span>
                </label>
              </article>
            ))}
          </div>
        )}

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={saveSettings}
            disabled={!hasChanges || saving}
            className="inline-flex items-center gap-2 rounded-lg bg-[var(--brand-primary)] px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-[var(--brand-primary-dark)] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <FiSave />
            {saving ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </section>
    </main>
  );
};

export default HomeSectionSettings;
