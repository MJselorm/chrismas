"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, Lock, ShieldCheck, Sparkles, TreePine } from "lucide-react";
import { InteractiveTree } from "@/components/InteractiveTree";
import { SiteFooter, SiteHeader, ToastBanner } from "@/components/SiteChrome";
import {
  TREE_BACKGROUNDS,
  TREE_THEMES,
  getThemeConfig,
  type TreeBackgroundId,
  type TreeMemoryDTO,
  type TreePrivacy,
  type TreeThemeId,
} from "@/lib/types";

export default function CreateMemoryTreePage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [theme, setTheme] = useState<TreeThemeId>("traditional");
  const [background, setBackground] = useState<TreeBackgroundId>("midnight-pine");
  const [personalMessage, setPersonalMessage] = useState("");
  const [privacy, setPrivacy] = useState<TreePrivacy>("unlisted");
  const [allowContributions, setAllowContributions] = useState(true);
  const [requireApproval, setRequireApproval] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState("");

  const previewMemories: TreeMemoryDTO[] = useMemo(() => {
    const t = getThemeConfig(theme);
    return [
      { x: 50, y: 26, type: "star" as const },
      { x: 39, y: 40, type: "ornament" as const },
      { x: 60, y: 42, type: "bell" as const },
      { x: 33, y: 56, type: "snowflake" as const },
      { x: 52, y: 58, type: "light" as const },
      { x: 67, y: 57, type: "ribbon" as const },
      { x: 36, y: 71, type: "ornament" as const },
      { x: 62, y: 72, type: "ornament" as const },
      { x: 29, y: 90, type: "gift" as const },
      { x: 70, y: 90, type: "gift" as const },
    ].map((slot, i) => ({
      id: `live-${i}`,
      treeId: "preview",
      memoryType: "wish",
      displayName: "Sample ornament",
      message: "",
      imageUrl: null,
      decorationType: slot.type,
      decorationColor: t.accentSwatches[i % t.accentSwatches.length],
      posX: slot.x,
      posY: slot.y,
      isAnonymous: false,
      approvalStatus: "approved",
      createdAt: "",
      isOwnSubmission: false,
    }));
  }, [theme]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (name.trim().length < 2) {
      setToast("Please enter a name for your Christmas Memory Tree.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/trees", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          theme,
          background,
          personalMessage: personalMessage.trim(),
          privacy,
          allowContributions,
          requireApproval,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setToast(json.error || "Could not create your tree.");
        return;
      }
      router.push(`/memory-tree/${json.tree.shareToken}?created=1`);
    } catch {
      setToast("Network error while creating your tree.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main>
      <SiteHeader active="memory-tree" />

      <section className="page-shell inner-page">
        <Link href="/memory-tree" className="back-link">
          <ArrowLeft size={16} /> Back to Memory Trees
        </Link>

        <div className="page-heading">
          <span className="eyebrow">TREE CREATION STUDIO</span>
          <h1>
            Plant your Christmas
            <br />
            <em>Memory Tree.</em>
          </h1>
          <p>
            Customize your tree&apos;s look and sharing settings. We&apos;ll
            generate a unique shareable link and attach it privately to your
            guest dashboard — no account required.
          </p>
        </div>

        <div className="mt-create-grid">
          <form className="wish-form mt-create-form" onSubmit={handleSubmit}>
            <div className="form-top">
              <span className="form-step">PERSONALIZE YOUR TREE</span>
              <span className="form-protect">
                <ShieldCheck size={16} /> Linked privately to you
              </span>
            </div>

            <label>
              Tree name
              <input
                required
                minLength={2}
                maxLength={90}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. The Johnson Family Tree 2026"
              />
            </label>

            <label>
              Personal Christmas message
              <textarea
                maxLength={500}
                rows={3}
                value={personalMessage}
                onChange={(e) => setPersonalMessage(e.target.value)}
                placeholder="Welcome everyone! Add a favourite memory, a photo, or a wish for the new year."
              />
            </label>

            <div className="mt-field-group">
              <span className="mt-group-label">Choose a Christmas theme</span>
              <div className="mt-theme-grid">
                {TREE_THEMES.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    className={`mt-choice-card ${theme === t.id ? "is-active" : ""}`}
                    onClick={() => setTheme(t.id)}
                  >
                    <div className="mt-swatch-row">
                      {t.accentSwatches.slice(0, 4).map((hex) => (
                        <span key={hex} style={{ background: hex }} />
                      ))}
                    </div>
                    <strong>{t.name}</strong>
                    <small>{t.subtitle}</small>
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-field-group">
              <span className="mt-group-label">Background atmosphere</span>
              <div className="mt-bg-grid">
                {TREE_BACKGROUNDS.map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    className={`mt-bg-card ${background === b.id ? "is-active" : ""}`}
                    onClick={() => setBackground(b.id)}
                  >
                    <span
                      className="mt-bg-swatch"
                      style={{ background: b.cssBackground }}
                    />
                    <strong>{b.name}</strong>
                    <small>{b.description}</small>
                  </button>
                ))}
              </div>
            </div>

            <fieldset className="privacy-options mt-privacy-fieldset">
              <legend>
                <Lock size={13} /> Who can view this tree?
              </legend>
              <label>
                <input
                  type="radio"
                  name="privacy"
                  checked={privacy === "unlisted"}
                  onChange={() => setPrivacy("unlisted")}
                />
                Unlisted (anyone with link)
              </label>
              <label>
                <input
                  type="radio"
                  name="privacy"
                  checked={privacy === "public"}
                  onChange={() => setPrivacy("public")}
                />
                Public gallery
              </label>
              <label>
                <input
                  type="radio"
                  name="privacy"
                  checked={privacy === "private"}
                  onChange={() => setPrivacy("private")}
                />
                Private (only me)
              </label>
            </fieldset>

            <div className="mt-toggles">
              <label className="mt-checkbox-row">
                <input
                  type="checkbox"
                  checked={allowContributions}
                  onChange={(e) => setAllowContributions(e.target.checked)}
                />
                <span>
                  <strong>Allow friends &amp; family to add memories</strong>
                  <small>Visitors with the link can hang ornaments without signing up.</small>
                </span>
              </label>
              <label className="mt-checkbox-row">
                <input
                  type="checkbox"
                  checked={requireApproval}
                  onChange={(e) => setRequireApproval(e.target.checked)}
                />
                <span>
                  <strong>Require my approval before memories appear</strong>
                  <small>New contributions wait in your moderation queue until approved.</small>
                </span>
              </label>
            </div>

            <button
              type="submit"
              className="primary-button form-submit"
              disabled={submitting}
            >
              <TreePine size={17} />
              {submitting ? "Creating your tree…" : "Create My Memory Tree"}{" "}
              <ArrowRight size={16} />
            </button>
          </form>

          <aside className="mt-create-preview">
            <div className="mt-preview-sticky">
              <span className="eyebrow">
                <Sparkles size={12} /> LIVE PREVIEW
              </span>
              <h3>{name.trim() || "Your Christmas Memory Tree"}</h3>
              <p>
                {personalMessage.trim() ||
                  "Every memory deserves a place on the tree."}
              </p>
              <InteractiveTree
                themeId={theme}
                backgroundId={background}
                memories={previewMemories}
                compact
              />
              <small className="mt-preview-note">
                Sample ornaments shown — your real tree starts fresh and ready
                for loved ones!
              </small>
            </div>
          </aside>
        </div>
      </section>

      <SiteFooter onToast={setToast} />
      <ToastBanner message={toast} onClose={() => setToast("")} />
    </main>
  );
}
