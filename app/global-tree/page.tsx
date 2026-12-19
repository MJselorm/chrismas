"use client";

import Link from "next/link";
import {
  FormEvent,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  Bell,
  Eye,
  EyeOff,
  Flag,
  Gift,
  Plus,
  Search,
  Shield,
  ShieldCheck,
  Shuffle,
  Snowflake,
  Sparkles,
  Star,
  Trash2,
  TreePine,
  Upload,
  X,
} from "lucide-react";
import { GlobalTreeStage } from "@/components/GlobalTreeStage";
import { SiteFooter, SiteHeader, ToastBanner } from "@/components/SiteChrome";
import { REPORT_REASONS } from "@/lib/global-tree-constants";
import {
  DECORATION_OPTIONS,
  MEMORY_TYPES,
  getDecorationLabel,
  getMemoryTypeLabel,
  type DecorationType,
  type GlobalTreeContributionDTO,
  type MemoryType,
} from "@/lib/types";

const GLOBAL_SWATCHES = [
  "#b13e42",
  "#d1a758",
  "#f4d786",
  "#2d6a4f",
  "#2a9d8f",
  "#7ca8bd",
  "#d9ebf2",
  "#d64550",
  "#7f5af0",
];

function DecoIcon({ id }: { id: DecorationType }) {
  switch (id) {
    case "star":
      return <Star size={15} />;
    case "bell":
      return <Bell size={15} />;
    case "snowflake":
      return <Snowflake size={15} />;
    case "gift":
      return <Gift size={15} />;
    case "light":
      return <Sparkles size={15} />;
    default:
      return <span className="dec-mini-dot" />;
  }
}

export default function GlobalChristmasTreePage() {
  const [contributions, setContributions] = useState<GlobalTreeContributionDTO[]>([]);
  const [occupiedSlots, setOccupiedSlots] = useState<Set<number>>(new Set());
  const [totalCount, setTotalCount] = useState(0);
  const [totalSlots, setTotalSlots] = useState(243);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState("");
  const [returningLabel, setReturningLabel] = useState<string | null>(null);

  // Explore & filter state
  const [search, setSearch] = useState("");
  const [decorationFilter, setDecorationFilter] = useState<string>("all");
  const [showOpenSpots, setShowOpenSpots] = useState(false);

  // Detail modal & report state
  const [selected, setSelected] = useState<GlobalTreeContributionDTO | null>(null);
  const [showReportForm, setShowReportForm] = useState(false);
  const [reportReason, setReportReason] = useState<string>(REPORT_REASONS[0]);
  const [reportDetails, setReportDetails] = useState("");
  const [submittingReport, setSubmittingReport] = useState(false);

  // Add wish modal state
  const [showAddModal, setShowAddModal] = useState(false);
  const [chosenSlot, setChosenSlot] = useState<number | null>(null);
  const [displayName, setDisplayName] = useState("");
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [memoryType, setMemoryType] = useState<MemoryType>("wish");
  const [message, setMessage] = useState("");
  const [decorationType, setDecorationType] = useState<DecorationType>("ornament");
  const [decorationColor, setDecorationColor] = useState(GLOBAL_SWATCHES[0]);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(""), 4000);
    return () => window.clearTimeout(t);
  }, [toast]);

  const loadTree = useCallback(async () => {
    try {
      const [treeRes, guestRes] = await Promise.all([
        fetch("/api/global-tree", { cache: "no-store" }),
        fetch("/api/guest", { cache: "no-store" }),
      ]);

      if (treeRes.ok) {
        const data = await treeRes.json();
        setContributions(data.contributions ?? []);
        setOccupiedSlots(new Set((data.occupiedSlots ?? []) as number[]));
        setTotalCount(Number(data.totalCount ?? 0));
        setTotalSlots(Number(data.totalSlots ?? 243));
      } else {
        const err = await treeRes.json().catch(() => ({}));
        showToast(err.error || "Could not load the Global Christmas Tree.");
      }

      if (guestRes.ok) {
        const g = await guestRes.json();
        if (g.guest?.isReturningVisitor) {
          setReturningLabel(
            g.guest.displayName
              ? `Welcome back, ${g.guest.displayName}! Your Christmas memories are waiting.`
              : "Welcome back! Your Christmas memories are waiting.",
          );
        }
      }
    } catch {
      showToast("Network error while loading the Global Tree.");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadTree();
  }, [loadTree]);

  useEffect(() => {
    const refresh = window.setInterval(() => {
      void loadTree();
    }, 20_000);
    return () => window.clearInterval(refresh);
  }, [loadTree]);

  const filteredContributions = useMemo(() => {
    const q = search.trim().toLowerCase();
    return contributions.filter((c) => {
      if (decorationFilter !== "all" && c.decorationType !== decorationFilter) {
        return false;
      }
      if (!q) return true;
      return `${c.displayName} ${c.message} ${c.memoryType}`
        .toLowerCase()
        .includes(q);
    });
  }, [contributions, decorationFilter, search]);

  const matchingIds = useMemo(() => {
    const isFiltering = Boolean(search.trim()) || decorationFilter !== "all";
    if (!isFiltering) return null;
    return new Set(filteredContributions.map((c) => c.id));
  }, [filteredContributions, search, decorationFilter]);

  function openAddModal(slotIndex: number | null) {
    setChosenSlot(slotIndex);
    setShowAddModal(true);
  }

  function handleRandomWish() {
    if (filteredContributions.length === 0) return;
    const pick =
      filteredContributions[
        Math.floor(Math.random() * filteredContributions.length)
      ];
    setSelected(pick);
    setShowReportForm(false);
  }

  function handlePhotoSelect(file: File | null) {
    if (photoPreview) {
      URL.revokeObjectURL(photoPreview);
    }
    setPhotoFile(file);
    setPhotoPreview(file ? URL.createObjectURL(file) : "");
  }

  async function handleSubmitWish(e: FormEvent) {
    e.preventDefault();
    if (message.trim().length < 2) {
      showToast("Please write a short Christmas wish or message.");
      return;
    }

    setSubmitting(true);
    try {
      let imageUrl = "";
      if (photoFile) {
        const fd = new FormData();
        fd.append("file", photoFile);
        const upRes = await fetch("/api/upload", { method: "POST", body: fd });
        const upJson = await upRes.json().catch(() => ({}));
        if (!upRes.ok) {
          showToast(upJson.error || "Photo upload failed.");
          setSubmitting(false);
          return;
        }
        imageUrl = upJson.url || "";
      }

      const res = await fetch("/api/global-tree", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slotIndex: chosenSlot,
          displayName: displayName.trim(),
          isAnonymous,
          memoryType,
          message: message.trim(),
          decorationType,
          decorationColor,
          imageUrl,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        showToast(json.error || "Could not hang your wish.");
        if (res.status === 409) {
          await loadTree();
          setChosenSlot(null);
        }
        return;
      }

      const created = json.contribution as GlobalTreeContributionDTO;
      setContributions((prev) => [created, ...prev]);
      setOccupiedSlots((prev) => {
        const next = new Set(prev);
        next.add(created.slotIndex);
        return next;
      });
      setTotalCount((n) => n + 1);
      setMessage("");
      handlePhotoSelect(null);
      setChosenSlot(null);
      setShowAddModal(false);
      setSelected(created);
      showToast("Your ornament is now shining on the Global Christmas Tree!");
    } catch {
      showToast("Network error while posting your wish.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDeleteOwn(id: string) {
    try {
      const res = await fetch(`/api/global-tree/${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        showToast(json.error || "Could not remove contribution.");
        return;
      }
      setContributions((prev) => prev.filter((c) => c.id !== id));
      if (selected) {
        setOccupiedSlots((prev) => {
          const next = new Set(prev);
          next.delete(selected.slotIndex);
          return next;
        });
      }
      setTotalCount((n) => Math.max(0, n - 1));
      setSelected(null);
      showToast("Your contribution was removed from the tree.");
    } catch {
      showToast("Network error while deleting contribution.");
    }
  }

  async function handleSubmitReport(e: FormEvent) {
    e.preventDefault();
    if (!selected) return;
    setSubmittingReport(true);
    try {
      const res = await fetch(
        `/api/global-tree/${encodeURIComponent(selected.id)}/report`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            reason: reportReason,
            details: reportDetails.trim(),
          }),
        },
      );
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        showToast(json.error || "Could not submit report.");
        return;
      }
      showToast(json.message || "Thank you for reporting this.");
      setShowReportForm(false);
      setReportDetails("");
      if (json.autoHidden) {
        setContributions((prev) => prev.filter((c) => c.id !== selected.id));
        setSelected(null);
      }
    } catch {
      showToast("Network error while submitting report.");
    } finally {
      setSubmittingReport(false);
    }
  }

  const openSpotsCount = Math.max(0, totalSlots - occupiedSlots.size);

  return (
    <main>
      <SiteHeader active="global-tree" returningLabel={returningLabel} />

      <section className="gt-hero-band">
        <div className="page-shell gt-hero-inner">
          <div>
            <span className="eyebrow gt-eyebrow">
              <Sparkles size={12} /> ONE SHARED COMMUNITY TREE · WORLDWIDE
            </span>
            <h1>
              The Global
              <br />
              <em>Christmas Tree.</em>
            </h1>
            <p>
              Every visitor lights a single ornament on the same enormous tree.
              Click any glowing decoration to read a stranger&apos;s wish, or
              claim an open spot for your own.
            </p>
            <div className="gt-hero-stats">
              <span>
                <strong>{totalCount}</strong> wishes glowing
              </span>
              <span>·</span>
              <span>
                <strong>{openSpotsCount}</strong> open spots left
              </span>
              <span>·</span>
              <span>
                <strong>{totalSlots}</strong> total positions
              </span>
            </div>
          </div>

          <div className="gt-hero-actions">
            <button
              className="primary-button gt-cta-gold"
              onClick={() => openAddModal(null)}
            >
              <Plus size={17} /> Add Your Wish
            </button>
            <button
              className="secondary-button gt-btn-light"
              onClick={handleRandomWish}
              disabled={filteredContributions.length === 0}
            >
              <Shuffle size={15} /> Random Wish
            </button>
            <Link href="/memory-tree/create" className="gt-sub-link">
              <TreePine size={14} /> Want a private tree for family? Create yours
            </Link>
          </div>
        </div>
      </section>

      <section className="page-shell gt-main-section">
        {/* Toolbar */}
        <div className="gt-toolbar">
          <div className="search-box">
            <Search size={17} />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search community wishes or names"
              aria-label="Search community wishes"
            />
          </div>

          <div className="gt-toolbar-right">
            <button
              type="button"
              className={`outline-button gt-toggle-btn ${showOpenSpots ? "is-on" : ""}`}
              onClick={() => setShowOpenSpots((v) => !v)}
            >
              {showOpenSpots ? <Eye size={14} /> : <EyeOff size={14} />}
              {showOpenSpots ? "Open spots visible" : "Show open spots"}
            </button>
            <Link href="/global-tree/admin" className="gt-admin-link">
              <Shield size={14} /> Moderation
            </Link>
          </div>
        </div>

        <div className="category-pills gt-filter-pills">
          <button
            className={decorationFilter === "all" ? "pill-active" : ""}
            onClick={() => setDecorationFilter("all")}
          >
            All decorations ({contributions.length})
          </button>
          {DECORATION_OPTIONS.map((d) => (
            <button
              key={d.id}
              className={decorationFilter === d.id ? "pill-active" : ""}
              onClick={() => setDecorationFilter(d.id)}
            >
              {d.label}
            </button>
          ))}
        </div>

        {/* Centerpiece Giant Tree + Discovery Rail */}
        <div className="gt-layout">
          <div className="gt-stage-col">
            {loading ? (
              <div className="gt-stage gt-loading">
                <p>Lighting up the Global Christmas Tree…</p>
              </div>
            ) : (
              <GlobalTreeStage
                contributions={contributions}
                matchingIds={matchingIds}
                occupiedSlots={occupiedSlots}
                showOpenSpots={showOpenSpots}
                selectedId={selected?.id ?? null}
                onSelectContribution={(c) => {
                  setSelected(c);
                  setShowReportForm(false);
                }}
                onSelectOpenSlot={(slotIdx) => openAddModal(slotIdx)}
              />
            )}
            <p className="tree-hint-caption">
              <Sparkles size={13} /> Click a glowing ornament to read its wish.
              Turn on open spots to choose an exact position for yours.
            </p>
          </div>

          <aside className="tree-memories-rail gt-rail">
            <div className="rail-head">
              <h2>Community wishes</h2>
              <span>{filteredContributions.length}</span>
            </div>
            <div className="rail-list gt-rail-list">
              {filteredContributions.length === 0 ? (
                <p className="dash-muted">
                  No wishes match your search. Clear filters or add the first
                  matching decoration!
                </p>
              ) : (
                filteredContributions.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    className={`rail-memory-card ${selected?.id === c.id ? "is-active" : ""}`}
                    onClick={() => {
                      setSelected(c);
                      setShowReportForm(false);
                    }}
                  >
                    <span
                      className="rail-dot"
                      style={{ background: c.decorationColor }}
                    />
                    <div>
                      <strong>{c.displayName}</strong>
                      <small>
                        {c.message.slice(0, 82)}
                        {c.message.length > 82 ? "…" : ""}
                      </small>
                    </div>
                  </button>
                ))
              )}
            </div>
            <button
              className="primary-button rail-add-btn"
              onClick={() => openAddModal(null)}
            >
              <Plus size={16} /> Add Your Wish
            </button>
          </aside>
        </div>
      </section>

      {/* Decoration Detail Modal */}
      {selected && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={() => {
            setSelected(null);
            setShowReportForm(false);
          }}
        >
          <div className="memory-modal" onClick={(e) => e.stopPropagation()}>
            <button
              className="modal-close-btn"
              onClick={() => {
                setSelected(null);
                setShowReportForm(false);
              }}
              aria-label="Close wish"
            >
              <X size={18} />
            </button>

            <div className="memory-modal-tags">
              <span
                className="tree-privacy-pill"
                style={{ borderColor: selected.decorationColor }}
              >
                {getDecorationLabel(selected.decorationType)}
              </span>
              <span className="tree-privacy-pill">
                {getMemoryTypeLabel(selected.memoryType)}
              </span>
              <span className="tree-privacy-pill">
                Spot #{selected.slotIndex + 1}
              </span>
            </div>

            {selected.imageUrl && (
              <div className="memory-modal-photo">
                <img
                  src={selected.imageUrl}
                  alt={`Shared on the Global Tree by ${selected.displayName}`}
                />
              </div>
            )}

            <blockquote>“{selected.message}”</blockquote>

            <div className="memory-modal-footer">
              <div>
                <strong>— {selected.displayName}</strong>
                <small>
                  {new Date(selected.createdAt).toLocaleDateString(undefined, {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  })}
                </small>
              </div>
              <div className="memory-modal-actions">
                {selected.isOwnSubmission ? (
                  <button
                    className="btn-danger-outline"
                    onClick={() => handleDeleteOwn(selected.id)}
                  >
                    <Trash2 size={14} /> Remove mine
                  </button>
                ) : (
                  <button
                    className="outline-button"
                    onClick={() => setShowReportForm((v) => !v)}
                  >
                    <Flag size={14} /> Report
                  </button>
                )}
              </div>
            </div>

            {showReportForm && !selected.isOwnSubmission && (
              <form className="gt-report-form" onSubmit={handleSubmitReport}>
                <span className="eyebrow">HELP KEEP THIS TREE KIND</span>
                <label>
                  Reason
                  <select
                    value={reportReason}
                    onChange={(e) => setReportReason(e.target.value)}
                  >
                    {REPORT_REASONS.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Optional details
                  <input
                    value={reportDetails}
                    onChange={(e) => setReportDetails(e.target.value)}
                    maxLength={300}
                    placeholder="Tell moderators why this looks inappropriate"
                  />
                </label>
                <div className="gt-report-actions">
                  <button
                    type="submit"
                    className="primary-button"
                    disabled={submittingReport}
                  >
                    {submittingReport ? "Sending…" : "Submit report"}
                  </button>
                  <button
                    type="button"
                    className="outline-button"
                    onClick={() => setShowReportForm(false)}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Add Your Wish Modal */}
      {showAddModal && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={() => setShowAddModal(false)}
        >
          <form
            className="add-memory-modal"
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSubmitWish}
          >
            <button
              type="button"
              className="modal-close-btn"
              onClick={() => setShowAddModal(false)}
              aria-label="Close modal"
            >
              <X size={18} />
            </button>

            <span className="eyebrow">
              {chosenSlot !== null
                ? `CLAIMED SPOT #${chosenSlot + 1} ON THE GLOBAL TREE`
                : "HANG YOUR ORNAMENT ON THE GLOBAL TREE"}
            </span>
            <h2>Add Your Wish</h2>
            <p className="dash-muted">
              Everyone visiting the Global Christmas Tree will see your
              decoration. No account needed.
            </p>

            <div className="form-row">
              <label>
                Type
                <select
                  value={memoryType}
                  onChange={(e) => setMemoryType(e.target.value as MemoryType)}
                >
                  {MEMORY_TYPES.map((mt) => (
                    <option key={mt.id} value={mt.id}>
                      {mt.label}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Display name (optional)
                <input
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  maxLength={50}
                  disabled={isAnonymous}
                  placeholder="First name or city"
                />
              </label>
            </div>

            <label className="mt-anon-inline">
              <input
                type="checkbox"
                checked={isAnonymous}
                onChange={(e) => setIsAnonymous(e.target.checked)}
              />
              <span>Contribute anonymously (“Anonymous friend”)</span>
            </label>

            <label>
              Christmas wish or message ({message.length}/500)
              <textarea
                required
                minLength={2}
                maxLength={500}
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Share a wish for the world, a note of gratitude, or a happy memory…"
              />
            </label>

            <div className="mt-field-group">
              <span className="mt-group-label">Choose your decoration</span>
              <div className="decoration-picker">
                {DECORATION_OPTIONS.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    className={`dec-pick-btn ${decorationType === d.id ? "is-active" : ""}`}
                    onClick={() => setDecorationType(d.id)}
                  >
                    <DecoIcon id={d.id} />
                    <span>{d.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-field-group">
              <span className="mt-group-label">Colour accent</span>
              <div className="color-swatch-picker">
                {GLOBAL_SWATCHES.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    className={`color-swatch-btn ${decorationColor === hex ? "is-active" : ""}`}
                    style={{ background: hex }}
                    onClick={() => setDecorationColor(hex)}
                    aria-label={`Color ${hex}`}
                  />
                ))}
              </div>
            </div>

            <label className="upload-dropzone">
              <Upload size={16} />
              <span>
                {photoFile
                  ? photoFile.name
                  : "Optional: attach a photo (PNG, JPEG, WebP, GIF · max 5 MB)"}
              </span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                onChange={(e) =>
                  handlePhotoSelect(e.target.files?.[0] ?? null)
                }
              />
            </label>

            {photoPreview && (
              <div className="mem-photo-preview">
                <img src={photoPreview} alt="Upload preview" />
                <button
                  type="button"
                  onClick={() => handlePhotoSelect(null)}
                  aria-label="Remove photo"
                >
                  <X size={14} />
                </button>
              </div>
            )}

            <div className="form-safety">
              <ShieldCheck size={16} />
              <p>
                Keep wishes kind and avoid sharing personal phone numbers or
                private addresses. Community reports help keep the tree safe.
              </p>
            </div>

            <button
              type="submit"
              className="primary-button form-submit"
              disabled={submitting}
            >
              <Sparkles size={16} />
              {submitting ? "Hanging on the tree…" : "Hang on the Global Tree"}
            </button>
          </form>
        </div>
      )}

      <SiteFooter onToast={showToast} />
      <ToastBanner message={toast} onClose={() => setToast("")} />
    </main>
  );
}
