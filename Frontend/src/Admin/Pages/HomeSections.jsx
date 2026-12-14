import { useEffect, useState } from "react";
import { FiArrowDown, FiArrowUp, FiSave } from "react-icons/fi";
import { toast } from "react-hot-toast";
import api from "../../api";

const HomeSections = () => {
  const [sections, setSections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    api.get("/home-sections", { signal: controller.signal })
      .then(({ data }) => {
        if (!Array.isArray(data?.sections)) {
          throw new TypeError("The home sections response must contain a sections array");
        }
        setSections(data.sections);
      })
      .catch((requestError) => {
        if (controller.signal.aborted) return;
        console.error("Failed to load home section settings:", requestError);
        setError(requestError.response?.data?.message || "Home section settings could not be loaded.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, []);

  const toggleSection = (key) => {
    setSections((current) => current.map((section) => (
      section.key === key ? { ...section, visible: !section.visible } : section
    )));
  };

  const moveSection = (index, direction) => {
    setSections((current) => {
      const destination = index + direction;
      if (destination < 0 || destination >= current.length) return current;
      const reordered = [...current];
      [reordered[index], reordered[destination]] = [reordered[destination], reordered[index]];
      return reordered;
    });
  };

  const saveSections = async () => {
    setSaving(true);
    setError("");
    try {
      const response = await api.put("/home-sections", {
        sections: sections.map((section, index) => ({
          key: section.key,
          visible: section.visible,
          order: index + 1
        }))
      });
      if (!Array.isArray(response.data?.sections)) {
        throw new TypeError("The saved home sections response must contain a sections array");
      }
      setSections(response.data.sections);
      toast.success("Home product sections saved.");
    } catch (requestError) {
      console.error("Failed to save home section settings:", requestError);
      setError(requestError.response?.data?.message || "Home section settings could not be saved.");
      toast.error(requestError.response?.data?.message || "Home section settings could not be saved.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="space-y-6">
      <header className="rounded-2xl bg-gradient-to-r from-[var(--brand-primary-dark)] via-[var(--brand-primary-dark)] to-[var(--brand-primary)] px-5 py-6 text-[var(--brand-surface)] shadow-lg sm:px-7">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-[var(--brand-primary)]">Storefront settings</p>
        <h1 className="mt-1 text-2xl font-black sm:text-3xl">Home Product Sections</h1>
        <p className="mt-2 max-w-2xl text-sm text-[var(--brand-surface)]/75">
          Choose which metal collections appear on the home page and set their display order.
        </p>
      </header>

      {error && <p role="alert" className="rounded-xl border border-[var(--brand-danger)] bg-[var(--brand-danger)] px-4 py-3 text-sm font-semibold text-[var(--brand-danger)]">{error}</p>}

      {loading ? (
        <p className="rounded-xl bg-[var(--brand-surface)] p-6 text-sm text-[var(--brand-muted)]" role="status">Loading home section settings...</p>
      ) : sections.length === 0 ? (
        <p className="rounded-xl bg-[var(--brand-surface)] p-6 text-sm text-[var(--brand-muted)]">No home section settings are available.</p>
      ) : (
        <section aria-label="Home product section order" className="space-y-3">
          {sections.map((section, index) => (
            <article key={section.key} className="flex flex-wrap items-center gap-4 rounded-2xl border border-[var(--brand-border)] bg-[var(--brand-surface)] p-4 shadow-sm sm:p-5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--brand-primary)] text-sm font-black text-[var(--brand-primary-dark)]">
                {index + 1}
              </span>
              <div className="min-w-0 flex-1">
                <h2 className="font-bold text-[var(--brand-text)]">{section.label}</h2>
                <p className={`mt-1 text-xs font-semibold ${section.visible ? "text-[var(--brand-primary)]" : "text-[var(--brand-muted)]"}`}>
                  {section.visible ? "Visible on home page" : "Hidden on home page"}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span
                  className={`rounded-md px-1.5 py-1 text-xs font-extrabold ${
                    section.visible ? "text-[var(--brand-muted)]" : "bg-[var(--brand-danger)] text-[var(--brand-danger)]"
                  }`}
                >
                  Hide
                </span>
                <button
                  type="button"
                  onClick={() => toggleSection(section.key)}
                  role="switch"
                  aria-checked={section.visible}
                  aria-label={`${section.visible ? "Hide" : "Show"} ${section.label} on home page`}
                  className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)] focus-visible:ring-offset-2 ${
                    section.visible ? "bg-[var(--brand-primary)]" : "bg-[var(--brand-border)]"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`inline-block h-5 w-5 transform rounded-full bg-[var(--brand-surface)] shadow transition-transform ${
                      section.visible ? "translate-x-6" : "translate-x-1"
                    }`}
                  />
                </button>
                <span
                  className={`rounded-md px-1.5 py-1 text-xs font-extrabold ${
                    section.visible ? "bg-[var(--brand-primary)] text-[var(--brand-primary)]" : "text-[var(--brand-muted)]"
                  }`}
                >
                  Show
                </span>
                <button
                  type="button"
                  onClick={() => moveSection(index, -1)}
                  disabled={index === 0}
                  aria-label={`Move ${section.label} up`}
                  className="rounded-lg border border-[var(--brand-border)] p-2 text-[var(--brand-text)] transition hover:bg-[var(--brand-surface)] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <FiArrowUp aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => moveSection(index, 1)}
                  disabled={index === sections.length - 1}
                  aria-label={`Move ${section.label} down`}
                  className="rounded-lg border border-[var(--brand-border)] p-2 text-[var(--brand-text)] transition hover:bg-[var(--brand-surface)] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <FiArrowDown aria-hidden="true" />
                </button>
              </div>
            </article>
          ))}
          <div className="flex justify-end pt-2">
            <button
              type="button"
              onClick={saveSections}
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-[var(--brand-primary-dark)] px-5 py-3 text-sm font-bold text-[var(--brand-surface)] transition hover:bg-[var(--brand-primary)] disabled:cursor-wait disabled:opacity-60"
            >
              <FiSave aria-hidden="true" />
              {saving ? "Saving..." : "Save Home Layout"}
            </button>
          </div>
        </section>
      )}
    </main>
  );
};

export default HomeSections;
