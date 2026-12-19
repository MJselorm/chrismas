"use client";

import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import {
  FormEvent,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  ArrowLeft,
  Bell,
  Check,
  Clock,
  Copy,
  Gift,
  KeyRound,
  Lock,
  Plus,
  Settings2,
  Share2,
  ShieldCheck,
  Snowflake,
  Sparkles,
  Star,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { InteractiveTree } from "@/components/InteractiveTree";
import { SiteFooter, SiteHeader, ToastBanner } from "@/components/SiteChrome";
import {
  DECORATION_OPTIONS,
  MEMORY_TYPES,
  TREE_BACKGROUNDS,
  TREE_THEMES,
  getDecorationLabel,
  getMemoryTypeLabel,
  getThemeConfig,
  type DecorationType,
  type MemoryTreeDTO,
  type MemoryType,
  type TreeBackgroundId,
  type TreeMemoryDTO,
  type TreePrivacy,
  type TreeThemeId,
} from "@/lib/types";

function DecorationOptionIcon({ id }: { id: DecorationType }) {
  switch (id) {
    case "star":
      return <Star size={16} />;
    case "bell":
      return <Bell size={16} />;
    case "snowflake":
      return <Snowflake size={16} />;
    case "gift":
      return <Gift size={16} />;
    case "light":
      return <Sparkles size={16} />;
    default:
      return <span className="dec-mini-dot" />;
  }
}

function TreePageContent() {
  const params = useParams<{ token: string }>();
  const searchParams = useSearchParams();
  const router = useRouter();
  const token = params.token;

  const [tree, setTree] = useState<MemoryTreeDTO | null>(null);
  const [memories, setMemories] = useState<TreeMemoryDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [toast, setToast] = useState("");

  // Selected ornament popup
  const [selectedMemory, setSelectedMemory] = useState<TreeMemoryDTO | null>(null);

  // Add Memory modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [memType, setMemType] = useState<MemoryType>("wish");
  const [memName, setMemName] = useState("");
  const [memMessage, setMemMessage] = useState("");
  const [memAnonymous, setMemAnonymous] = useState(false);
  const [memDecoration, setMemDecoration] = useState<DecorationType>("ornament");
  const [memColor, setMemColor] = useState("#b13e42");
  const [memPhotoFile, setMemPhotoFile] = useState<File | null>(null);
  const [memPhotoPreview, setMemPhotoPreview] = useState("");
  const [submittingMemory, setSubmittingMemory] = useState(false);

  // Owner Management drawer
  const [showManage, setShowManage] = useState(false);
  const [editName, setEditName] = useState("");
  const [editMessage, setEditMessage] = useState("");
  const [editTheme, setEditTheme] = useState<TreeThemeId>("traditional");
  const [editBg, setEditBg] = useState<TreeBackgroundId>("midnight-pine");
  const [editPrivacy, setEditPrivacy] = useState<TreePrivacy>("unlisted");
  const [editAllow, setEditAllow] = useState(true);
  const [editApproval, setEditApproval] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);

  // Recovery quick link banner for newly created trees
  const [justCreated, setJustCreated] = useState(false);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(""), 3800);
    return () => window.clearTimeout(t);
  }, [toast]);

  const loadTree = useCallback(async () => {
    setLoading(true);
    setErrorMsg("");
    try {
      const [treeRes, guestRes] = await Promise.all([
        fetch(`/api/trees/${encodeURIComponent(token)}`, { cache: "no-store" }),
        fetch("/api/guest", { cache: "no-store" }),
      ]);

      if (!treeRes.ok) {
        const err = await treeRes.json().catch(() => ({}));
        setErrorMsg(err.error || "Memory tree not found.");
        setLoading(false);
        return;
      }

      const data = await treeRes.json();
      const loadedTree = data.tree as MemoryTreeDTO;
      setTree(loadedTree);
      setMemories(data.memories ?? []);

      const themeCfg = getThemeConfig(loadedTree.theme);
      setMemColor(themeCfg.accentSwatches[0]);

      setEditName(loadedTree.name);
      setEditMessage(loadedTree.personalMessage);
      setEditTheme(loadedTree.theme);
      setEditBg(loadedTree.background);
      setEditPrivacy(loadedTree.privacy);
      setEditAllow(loadedTree.allowContributions);
      setEditApproval(loadedTree.requireApproval);

      if (guestRes.ok) {
        const g = await guestRes.json();
        if (g.guest?.displayName) {
          setMemName((prev) => prev || g.guest.displayName);
        }
      }
    } catch {
      setErrorMsg("Could not load this Memory Tree right now.");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadTree();
  }, [loadTree]);

  useEffect(() => {
    if (searchParams.get("created") === "1") {
      setJustCreated(true);
    }
  }, [searchParams]);

  const theme = useMemo(
    () => getThemeConfig(tree?.theme ?? "traditional"),
    [tree?.theme],
  );

  const pendingMemories = useMemo(
    () => memories.filter((m) => m.approvalStatus === "pending"),
    [memories],
  );

  const approvedMemories = useMemo(
    () => memories.filter((m) => m.approvalStatus === "approved"),
    [memories],
  );

  function handlePhotoSelect(file: File | null) {
    if (memPhotoPreview) {
      URL.revokeObjectURL(memPhotoPreview);
    }
    setMemPhotoFile(file);
    if (file) {
      setMemPhotoPreview(URL.createObjectURL(file));
    } else {
      setMemPhotoPreview("");
    }
  }

  async function handleCopyShareLink() {
    const shareUrl = `${window.location.origin}/memory-tree/${token}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      showToast("Shareable tree link copied! Send it to friends and family.");
    } catch {
      showToast(`Share link: ${shareUrl}`);
    }
  }

  async function handleAddMemory(e: FormEvent) {
    e.preventDefault();
    if (!memMessage.trim()) {
      showToast("Please write a short message or memory.");
      return;
    }

    setSubmittingMemory(true);
    try {
      let imageUrl = "";
      if (memPhotoFile) {
        const fd = new FormData();
        fd.append("file", memPhotoFile);
        const upRes = await fetch("/api/upload", { method: "POST", body: fd });
        const upJson = await upRes.json().catch(() => ({}));
        if (!upRes.ok) {
          showToast(upJson.error || "Could not upload photo.");
          setSubmittingMemory(false);
          return;
        }
        imageUrl = upJson.url || "";
      }

      const res = await fetch(
        `/api/trees/${encodeURIComponent(token)}/memories`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            memoryType: memType,
            displayName: memName.trim(),
            message: memMessage.trim(),
            isAnonymous: memAnonymous,
            decorationType: memDecoration,
            decorationColor: memColor,
            imageUrl,
          }),
        },
      );
      const json = await res.json();
      if (!res.ok) {
        showToast(json.error || "Could not add memory.");
        return;
      }

      const newMem = json.memory as TreeMemoryDTO;
      setMemories((prev) => [...prev, newMem]);
      setTree((prev) =>
        prev
          ? {
              ...prev,
              memoryCount: json.requiresApproval
                ? prev.memoryCount
                : prev.memoryCount + 1,
              pendingCount: json.requiresApproval
                ? prev.pendingCount + 1
                : prev.pendingCount,
            }
          : prev,
      );

      setMemMessage("");
      handlePhotoSelect(null);
      setShowAddModal(false);

      if (json.requiresApproval) {
        showToast(
          "Your memory was submitted and is waiting for the tree owner's approval!",
        );
      } else {
        setSelectedMemory(newMem);
        showToast("Your ornament is now hanging on the tree!");
      }
    } catch {
      showToast("Network error while adding memory.");
    } finally {
      setSubmittingMemory(false);
    }
  }

  async function handleModerate(
    memoryId: string,
    status: "approved" | "rejected",
  ) {
    try {
      const res = await fetch(
        `/api/trees/${encodeURIComponent(token)}/memories/${encodeURIComponent(memoryId)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ approvalStatus: status }),
        },
      );
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        showToast(err.error || "Action failed.");
        return;
      }
      if (status === "approved") {
        setMemories((prev) =>
          prev.map((m) =>
            m.id === memoryId ? { ...m, approvalStatus: "approved" } : m,
          ),
        );
        setSelectedMemory((prev) =>
          prev && prev.id === memoryId
            ? { ...prev, approvalStatus: "approved" }
            : prev,
        );
        showToast("Memory approved and now visible to everyone!");
      } else {
        setMemories((prev) => prev.filter((m) => m.id !== memoryId));
        setSelectedMemory((prev) => (prev?.id === memoryId ? null : prev));
        showToast("Memory removed from the tree.");
      }
    } catch {
      showToast("Could not moderate memory.");
    }
  }

  async function handleDeleteMemory(memoryId: string) {
    try {
      const res = await fetch(
        `/api/trees/${encodeURIComponent(token)}/memories/${encodeURIComponent(memoryId)}`,
        { method: "DELETE" },
      );
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        showToast(err.error || "Could not delete memory.");
        return;
      }
      setMemories((prev) => prev.filter((m) => m.id !== memoryId));
      setSelectedMemory((prev) => (prev?.id === memoryId ? null : prev));
      showToast("Memory deleted.");
    } catch {
      showToast("Network error while deleting memory.");
    }
  }

  async function handleSaveSettings(e: FormEvent) {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const res = await fetch(`/api/trees/${encodeURIComponent(token)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: editName.trim(),
          personalMessage: editMessage.trim(),
          theme: editTheme,
          background: editBg,
          privacy: editPrivacy,
          allowContributions: editAllow,
          requireApproval: editApproval,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        showToast(json.error || "Could not update settings.");
        return;
      }
      setTree(json.tree as MemoryTreeDTO);
      showToast("Tree settings saved!");
      setShowManage(false);
    } catch {
      showToast("Network error while saving settings.");
    } finally {
      setSavingSettings(false);
    }
  }

  async function handleDeleteTree() {
    if (
      !window.confirm(
        "Delete this Christmas Memory Tree and all its memories permanently? This cannot be undone.",
      )
    ) {
      return;
    }
    try {
      const res = await fetch(`/api/trees/${encodeURIComponent(token)}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        showToast("Could not delete tree.");
        return;
      }
      router.push("/?view=dashboard");
    } catch {
      showToast("Network error while deleting tree.");
    }
  }

  if (loading) {
    return (
      <main>
        <SiteHeader active="memory-tree" />
        <section className="page-shell inner-page">
          <div className="empty-state">
            <span className="empty-icon">
              <Sparkles size={22} />
            </span>
            <h2>Lighting up your Christmas tree…</h2>
          </div>
        </section>
        <SiteFooter />
      </main>
    );
  }

  if (errorMsg || !tree) {
    return (
      <main>
        <SiteHeader active="memory-tree" />
        <section className="page-shell inner-page">
          <div className="empty-state">
            <span className="empty-icon">
              <Lock size={22} />
            </span>
            <h2>{errorMsg || "Tree not found"}</h2>
            <p>
              If this is your private tree on another device, restore your
              guest access from a saved recovery link.
            </p>
            <div className="dash-inline-actions" style={{ justifyContent: "center" }}>
              <Link href="/memory-tree" className="primary-button">
                Explore Memory Trees
              </Link>
              <Link href="/?view=dashboard" className="outline-button">
                My dashboard
              </Link>
            </div>
          </div>
        </section>
        <SiteFooter />
      </main>
    );
  }

  const canContribute = tree.allowContributions || tree.isOwner;

  return (
    <main>
      <SiteHeader active="memory-tree" />

      <section className="page-shell tree-view-page">
        <div className="tree-topbar">
          <Link href="/memory-tree" className="back-link" style={{ marginBottom: 0 }}>
            <ArrowLeft size={16} /> All Memory Trees
          </Link>
          <div className="tree-topbar-actions">
            <button className="outline-button" onClick={handleCopyShareLink}>
              <Share2 size={15} /> Share link
            </button>
            {tree.isOwner && (
              <button
                className="outline-button"
                onClick={() => setShowManage((v) => !v)}
              >
                <Settings2 size={15} /> Manage tree
                {pendingMemories.length > 0 && (
                  <span className="tree-badge-count">
                    {pendingMemories.length}
                  </span>
                )}
              </button>
            )}
            {canContribute && (
              <button
                className="primary-button"
                onClick={() => setShowAddModal(true)}
              >
                <Plus size={16} /> Add a memory
              </button>
            )}
          </div>
        </div>

        {justCreated && tree.isOwner && (
          <div className="created-banner">
            <div>
              <span className="eyebrow">
                <Sparkles size={12} /> YOUR TREE IS LIVE!
              </span>
              <strong>Share your link so loved ones can hang their memories.</strong>
              <small>
                Tip: Visit your dashboard to save a private recovery link so you
                can always manage this tree from any device.
              </small>
            </div>
            <div className="created-banner-actions">
              <button className="primary-button" onClick={handleCopyShareLink}>
                <Copy size={14} /> Copy share link
              </button>
              <Link href="/?view=dashboard" className="outline-button">
                <KeyRound size={14} /> Save recovery link
              </Link>
              <button
                className="icon-ghost-btn"
                onClick={() => setJustCreated(false)}
                aria-label="Dismiss banner"
              >
                <X size={16} />
              </button>
            </div>
          </div>
        )}

        <div className="tree-header-block">
          <div className="mt-card-tags">
            <span className="tree-privacy-pill">{theme.name}</span>
            <span className="tree-privacy-pill">{tree.privacy}</span>
            {tree.isDemo && <span className="tree-demo-pill">Demo tree</span>}
            {tree.isOwner && <span className="tree-owner-pill">Owner</span>}
          </div>
          <h1>{tree.name}</h1>
          {tree.personalMessage && (
            <p className="tree-personal-msg">{tree.personalMessage}</p>
          )}
          <div className="tree-meta-line">
            <span>{approvedMemories.length} ornaments glowing</span>
            <span>·</span>
            <span>
              {tree.allowContributions
                ? "Open for friends & family to contribute"
                : "New contributions paused"}
            </span>
            {tree.requireApproval && (
              <>
                <span>·</span>
                <span>Owner approves new notes</span>
              </>
            )}
          </div>
        </div>

        {/* Owner Management Panel */}
        {tree.isOwner && showManage && (
          <div className="owner-manage-panel">
            <div className="owner-manage-head">
              <div>
                <span className="eyebrow">OWNER MODERATION &amp; SETTINGS</span>
                <h2>Manage your tree</h2>
              </div>
              <button
                className="icon-ghost-btn"
                onClick={() => setShowManage(false)}
                aria-label="Close management panel"
              >
                <X size={18} />
              </button>
            </div>

            {pendingMemories.length > 0 && (
              <div className="pending-queue">
                <h3>
                  <Clock size={16} /> Waiting for approval (
                  {pendingMemories.length})
                </h3>
                {pendingMemories.map((pm) => (
                  <div className="pending-item" key={pm.id}>
                    <div>
                      <strong>
                        {pm.displayName} · {getMemoryTypeLabel(pm.memoryType)}
                      </strong>
                      <p>{pm.message}</p>
                    </div>
                    <div className="pending-actions">
                      <button
                        className="primary-button"
                        onClick={() => handleModerate(pm.id, "approved")}
                      >
                        <Check size={14} /> Approve
                      </button>
                      <button
                        className="outline-button"
                        onClick={() => handleModerate(pm.id, "rejected")}
                      >
                        <Trash2 size={14} /> Reject
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <form className="owner-settings-form" onSubmit={handleSaveSettings}>
              <div className="form-row">
                <label>
                  Tree name
                  <input
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    required
                    minLength={2}
                    maxLength={90}
                  />
                </label>
                <label>
                  Privacy
                  <select
                    value={editPrivacy}
                    onChange={(e) =>
                      setEditPrivacy(e.target.value as TreePrivacy)
                    }
                  >
                    <option value="unlisted">Unlisted (share link only)</option>
                    <option value="public">Public gallery</option>
                    <option value="private">Private (owner only)</option>
                  </select>
                </label>
              </div>
              <div className="form-row">
                <label>
                  Theme
                  <select
                    value={editTheme}
                    onChange={(e) =>
                      setEditTheme(e.target.value as TreeThemeId)
                    }
                  >
                    {TREE_THEMES.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Background
                  <select
                    value={editBg}
                    onChange={(e) =>
                      setEditBg(e.target.value as TreeBackgroundId)
                    }
                  >
                    {TREE_BACKGROUNDS.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <label>
                Personal Christmas message
                <textarea
                  rows={2}
                  maxLength={500}
                  value={editMessage}
                  onChange={(e) => setEditMessage(e.target.value)}
                />
              </label>
              <div className="mt-toggles">
                <label className="mt-checkbox-row">
                  <input
                    type="checkbox"
                    checked={editAllow}
                    onChange={(e) => setEditAllow(e.target.checked)}
                  />
                  <span>
                    <strong>Allow new contributions</strong>
                  </span>
                </label>
                <label className="mt-checkbox-row">
                  <input
                    type="checkbox"
                    checked={editApproval}
                    onChange={(e) => setEditApproval(e.target.checked)}
                  />
                  <span>
                    <strong>Require approval before display</strong>
                  </span>
                </label>
              </div>
              <div className="owner-settings-actions">
                <button
                  type="submit"
                  className="primary-button"
                  disabled={savingSettings}
                >
                  {savingSettings ? "Saving…" : "Save changes"}
                </button>
                <button
                  type="button"
                  className="btn-danger-outline"
                  onClick={handleDeleteTree}
                >
                  <Trash2 size={14} /> Delete tree
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Main Interactive Tree Showcase */}
        <div className="tree-showcase-layout">
          <div className="tree-stage-column">
            <InteractiveTree
              themeId={tree.theme}
              backgroundId={tree.background}
              memories={memories}
              onSelectMemory={setSelectedMemory}
              selectedMemoryId={selectedMemory?.id ?? null}
            />
            <p className="tree-hint-caption">
              <Sparkles size={13} /> Click any glowing ornament, star, bell,
              snowflake, ribbon, or gift box to open its memory.
            </p>
          </div>

          <aside className="tree-memories-rail">
            <div className="rail-head">
              <h2>Memories on this tree</h2>
              <span>{memories.length}</span>
            </div>
            <div className="rail-list">
              {memories.length === 0 ? (
                <p className="dash-muted">
                  Be the first to hang a wish, photo, or memory on this tree!
                </p>
              ) : (
                memories.map((mem) => (
                  <button
                    key={mem.id}
                    type="button"
                    className={`rail-memory-card ${selectedMemory?.id === mem.id ? "is-active" : ""}`}
                    onClick={() => setSelectedMemory(mem)}
                  >
                    <span
                      className="rail-dot"
                      style={{ background: mem.decorationColor }}
                    />
                    <div>
                      <strong>
                        {mem.displayName}
                        {mem.approvalStatus === "pending" && (
                          <em className="pending-tag">Pending</em>
                        )}
                      </strong>
                      <small>
                        {mem.message.slice(0, 72)}
                        {mem.message.length > 72 ? "…" : ""}
                      </small>
                    </div>
                  </button>
                ))
              )}
            </div>
            {canContribute && (
              <button
                className="primary-button rail-add-btn"
                onClick={() => setShowAddModal(true)}
              >
                <Plus size={16} /> Hang a memory on this tree
              </button>
            )}
          </aside>
        </div>
      </section>

      {/* Memory Detail Popup Modal */}
      {selectedMemory && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={() => setSelectedMemory(null)}
        >
          <div
            className="memory-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="modal-close-btn"
              onClick={() => setSelectedMemory(null)}
              aria-label="Close memory"
            >
              <X size={18} />
            </button>

            <div className="memory-modal-tags">
              <span
                className="tree-privacy-pill"
                style={{
                  borderColor: selectedMemory.decorationColor,
                }}
              >
                {getDecorationLabel(selectedMemory.decorationType)}
              </span>
              <span className="tree-privacy-pill">
                {getMemoryTypeLabel(selectedMemory.memoryType)}
              </span>
              {selectedMemory.approvalStatus === "pending" && (
                <span className="tree-pending-pill">Pending approval</span>
              )}
            </div>

            {selectedMemory.imageUrl && (
              <div className="memory-modal-photo">
                <img
                  src={selectedMemory.imageUrl}
                  alt={`Photo shared by ${selectedMemory.displayName}`}
                />
              </div>
            )}

            <blockquote>“{selectedMemory.message}”</blockquote>

            <div className="memory-modal-footer">
              <div>
                <strong>— {selectedMemory.displayName}</strong>
                <small>
                  {new Date(selectedMemory.createdAt).toLocaleDateString(
                    undefined,
                    { month: "short", day: "numeric", year: "numeric" },
                  )}
                </small>
              </div>
              <div className="memory-modal-actions">
                {tree.isOwner &&
                  selectedMemory.approvalStatus === "pending" && (
                    <button
                      className="primary-button"
                      onClick={() =>
                        handleModerate(selectedMemory.id, "approved")
                      }
                    >
                      <Check size={14} /> Approve
                    </button>
                  )}
                {(tree.isOwner || selectedMemory.isOwnSubmission) && (
                  <button
                    className="btn-danger-outline"
                    onClick={() => handleDeleteMemory(selectedMemory.id)}
                  >
                    <Trash2 size={14} /> Remove
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add Memory Modal */}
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
            onSubmit={handleAddMemory}
          >
            <button
              type="button"
              className="modal-close-btn"
              onClick={() => setShowAddModal(false)}
              aria-label="Close form"
            >
              <X size={18} />
            </button>

            <span className="eyebrow">DECORATE THE TREE</span>
            <h2>Add a memory or wish</h2>
            <p className="dash-muted">
              No account needed. Choose a decoration, write a heartfelt note,
              and optionally add a photo.
            </p>

            <div className="form-row">
              <label>
                What are you sharing?
                <select
                  value={memType}
                  onChange={(e) => setMemType(e.target.value as MemoryType)}
                >
                  {MEMORY_TYPES.map((mt) => (
                    <option key={mt.id} value={mt.id}>
                      {mt.label}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Your display name
                <input
                  value={memName}
                  onChange={(e) => setMemName(e.target.value)}
                  maxLength={60}
                  disabled={memAnonymous}
                  placeholder="First name or family name"
                />
              </label>
            </div>

            <label className="mt-anon-inline">
              <input
                type="checkbox"
                checked={memAnonymous}
                onChange={(e) => setMemAnonymous(e.target.checked)}
              />
              <span>Post anonymously (“Anonymous friend”)</span>
            </label>

            <label>
              Your message
              <textarea
                required
                minLength={2}
                maxLength={600}
                rows={4}
                value={memMessage}
                onChange={(e) => setMemMessage(e.target.value)}
                placeholder="Share a memory, appreciation note, Christmas wish, or New Year resolution…"
              />
            </label>

            <div className="mt-field-group">
              <span className="mt-group-label">Choose a decoration</span>
              <div className="decoration-picker">
                {DECORATION_OPTIONS.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    className={`dec-pick-btn ${memDecoration === d.id ? "is-active" : ""}`}
                    onClick={() => setMemDecoration(d.id)}
                  >
                    <DecorationOptionIcon id={d.id} />
                    <span>{d.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-field-group">
              <span className="mt-group-label">Accent colour</span>
              <div className="color-swatch-picker">
                {theme.accentSwatches.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    className={`color-swatch-btn ${memColor === hex ? "is-active" : ""}`}
                    style={{ background: hex }}
                    onClick={() => setMemColor(hex)}
                    aria-label={`Select color ${hex}`}
                  />
                ))}
              </div>
            </div>

            <label className="upload-dropzone">
              <Upload size={16} />
              <span>
                {memPhotoFile
                  ? memPhotoFile.name
                  : "Optional: upload a photo (PNG, JPEG, WebP, GIF · max 5 MB)"}
              </span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                onChange={(e) =>
                  handlePhotoSelect(e.target.files?.[0] ?? null)
                }
              />
            </label>

            {memPhotoPreview && (
              <div className="mem-photo-preview">
                <img src={memPhotoPreview} alt="Upload preview" />
                <button
                  type="button"
                  onClick={() => handlePhotoSelect(null)}
                  aria-label="Remove photo"
                >
                  <X size={14} />
                </button>
              </div>
            )}

            {tree.requireApproval && !tree.isOwner && (
              <div className="form-safety">
                <ShieldCheck size={16} />
                <p>
                  This tree uses moderation — your ornament will appear on the
                  tree once the owner approves it.
                </p>
              </div>
            )}

            <button
              type="submit"
              className="primary-button form-submit"
              disabled={submittingMemory}
            >
              <Sparkles size={16} />
              {submittingMemory
                ? "Hanging your ornament…"
                : "Hang on the tree"}
            </button>
          </form>
        </div>
      )}

      <SiteFooter onToast={showToast} />
      <ToastBanner message={toast} onClose={() => setToast("")} />
    </main>
  );
}

export default function MemoryTreeDetailPage() {
  return (
    <Suspense
      fallback={
        <main className="page-shell inner-page">
          <div className="empty-state">
            <h2>Loading Christmas Memory Tree…</h2>
          </div>
        </main>
      }
    >
      <TreePageContent />
    </Suspense>
  );
}
