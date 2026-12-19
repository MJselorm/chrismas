"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Clock,
  Copy,
  Gift,
  HandHeart,
  Heart,
  KeyRound,
  Link2,
  Lock,
  Mail,
  MessageCircleHeart,
  Plus,
  ShieldCheck,
  Sparkles,
  Trash2,
  TreePine,
  UserRound,
} from "lucide-react";
import type { DashboardDataDTO } from "@/lib/types";
import { getMemoryTypeLabel } from "@/lib/types";

type DashTab = "overview" | "trees" | "memories" | "wishes" | "profile";

export function GuestDashboard({
  onExplore,
  onSubmitWish,
  onToast,
  onGuestUpdated,
}: {
  onExplore: () => void;
  onSubmitWish: () => void;
  onToast: (message: string) => void;
  onGuestUpdated?: (displayName: string) => void;
}) {
  const [data, setData] = useState<DashboardDataDTO | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<DashTab>("overview");

  // Profile form state
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);

  // Recovery link state
  const [newRecoveryUrl, setNewRecoveryUrl] = useState("");
  const [generatingLink, setGeneratingLink] = useState(false);
  const [recoveryEmail, setRecoveryEmail] = useState("");
  const [requestingEmail, setRequestingEmail] = useState(false);
  const [emailNotice, setEmailNotice] = useState("");

  async function loadDashboard() {
    setLoading(true);
    try {
      const res = await fetch("/api/guest/dashboard", { cache: "no-store" });
      if (!res.ok) throw new Error("Unable to load dashboard");
      const json = (await res.json()) as DashboardDataDTO;
      setData(json);
      setDisplayName(json.guest.displayName);
      setEmail(json.guest.email);
      setPhone(json.guest.phone);
      setRecoveryEmail(json.guest.email);
    } catch {
      onToast("Could not load your dashboard right now. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDashboard();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleSaveProfile(e: FormEvent) {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await fetch("/api/guest", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ displayName, email, phone }),
      });
      const json = await res.json();
      if (!res.ok) {
        onToast(json.error || "Could not save profile.");
        return;
      }
      onToast("Your optional guest profile has been saved.");
      onGuestUpdated?.(json.guest.displayName);
      await loadDashboard();
    } catch {
      onToast("Network error while saving profile.");
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleGenerateRecoveryLink() {
    setGeneratingLink(true);
    try {
      const res = await fetch("/api/guest/recovery", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          label: `Private access link (${new Date().toLocaleDateString()})`,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        onToast(json.error || "Could not generate recovery link.");
        return;
      }
      const fullUrl = `${window.location.origin}${json.recoveryPath}`;
      setNewRecoveryUrl(fullUrl);
      onToast("Private recovery link created. Save it somewhere safe!");
      await loadDashboard();
    } catch {
      onToast("Could not create recovery link.");
    } finally {
      setGeneratingLink(false);
    }
  }

  async function handleRevokeLink(id: string) {
    try {
      const res = await fetch(`/api/guest/recovery?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        onToast("Could not revoke link.");
        return;
      }
      onToast("Recovery link revoked.");
      await loadDashboard();
    } catch {
      onToast("Could not revoke link.");
    }
  }

  async function handleEmailRecovery(e: FormEvent) {
    e.preventDefault();
    if (!recoveryEmail.trim()) return;
    setRequestingEmail(true);
    setEmailNotice("");
    try {
      const res = await fetch("/api/guest/recovery/request-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: recoveryEmail.trim() }),
      });
      const json = await res.json();
      if (!res.ok) {
        onToast(json.error || "Could not request email recovery.");
        return;
      }
      setEmailNotice(json.message);
    } catch {
      onToast("Could not submit recovery request.");
    } finally {
      setRequestingEmail(false);
    }
  }

  async function copyText(text: string, label: string) {
    try {
      await navigator.clipboard.writeText(text);
      onToast(`${label} copied to clipboard.`);
    } catch {
      onToast("Could not copy automatically — please select and copy the link.");
    }
  }

  if (loading) {
    return (
      <section className="page-shell inner-page dashboard-page">
        <div className="empty-state">
          <span className="empty-icon">
            <Sparkles size={22} />
          </span>
          <h2>Gathering your Christmas memories…</h2>
          <p>Recognizing your private browser session automatically.</p>
        </div>
      </section>
    );
  }

  if (!data) {
    return (
      <section className="page-shell inner-page dashboard-page">
        <div className="empty-state">
          <h2>Something went wrong</h2>
          <button className="outline-button" onClick={loadDashboard}>
            Try again
          </button>
        </div>
      </section>
    );
  }

  const greetingName = data.guest.displayName.trim() || "good human";

  return (
    <section className="page-shell inner-page dashboard-page">
      <div className="dashboard-welcome">
        <div>
          <span className="eyebrow">
            {data.guest.isReturningVisitor
              ? `WELCOME BACK · VISIT #${data.guest.visitCount}`
              : "ACCOUNTLESS GUEST SPACE · NO PASSWORD NEEDED"}
          </span>
          <h1>
            Welcome back,
            <br />
            <em>{greetingName}.</em>
          </h1>
          <p className="dashboard-subtitle">
            {data.guest.isReturningVisitor
              ? "Your Christmas memories are waiting. Everything you create and support is remembered safely in this browser."
              : "We automatically created a private guest session for you — no registration required. Save a recovery link to keep access on any device."}
          </p>
        </div>
        <div className="dashboard-avatar" aria-hidden="true">
          <TreePine size={26} />
        </div>
      </div>

      {/* Stats Grid */}
      <div className="dashboard-stats-grid">
        <div className="dash-stat-card">
          <span>My Christmas Trees</span>
          <strong>{data.stats.treesCreated}</strong>
          <TreePine size={18} />
        </div>
        <div className="dash-stat-card">
          <span>Memories received</span>
          <strong>{data.stats.memoriesReceived}</strong>
          <MessageCircleHeart size={18} />
        </div>
        <div className="dash-stat-card">
          <span>Memories contributed</span>
          <strong>{data.stats.memoriesContributed}</strong>
          <Sparkles size={18} />
        </div>
        <div className="dash-stat-card">
          <span>Wishes helped</span>
          <strong>{data.stats.wishesHelped}</strong>
          <Heart size={18} />
        </div>
        <div className="dash-stat-card">
          <span>Kindness shared</span>
          <strong>£{data.stats.amountContributed}</strong>
          <Gift size={18} />
        </div>
        <div className="dash-stat-card">
          <span>Volunteer hours</span>
          <strong>{data.stats.volunteerHours}</strong>
          <HandHeart size={18} />
        </div>
      </div>

      {/* Pending Approval Alert */}
      {data.stats.pendingApprovals > 0 && (
        <div className="pending-alert-banner">
          <Clock size={18} />
          <span>
            You have <strong>{data.stats.pendingApprovals}</strong>{" "}
            {data.stats.pendingApprovals === 1 ? "memory" : "memories"} waiting
            for your approval on your trees.
          </span>
          <button className="text-link" onClick={() => setTab("memories")}>
            Review now <ArrowRight size={15} />
          </button>
        </div>
      )}

      {/* Navigation Pills */}
      <div className="dash-tabs" role="tablist" aria-label="Dashboard sections">
        {(
          [
            ["overview", "Overview"],
            ["trees", `My Trees (${data.myTrees.length})`],
            [
              "memories",
              `Memories (${data.memoriesReceived.length + data.memoriesContributed.length})`,
            ],
            [
              "wishes",
              `Wish Bridge (${data.wishContributions.length + data.wishesSubmitted.length + data.volunteerActivities.length})`,
            ],
            ["profile", "Profile & Recovery"],
          ] as Array<[DashTab, string]>
        ).map(([id, label]) => (
          <button
            key={id}
            role="tab"
            aria-selected={tab === id}
            className={tab === id ? "pill-active" : ""}
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Overview Tab */}
      {tab === "overview" && (
        <div className="dashboard-columns">
          <div className="dashboard-panel">
            <span className="eyebrow">YOUR RECENT ACTIVITY</span>
            <h2>Everything in one warm place.</h2>

            {data.myTrees.length > 0 && (
              <div className="dash-mini-section">
                <h3>Your Christmas Memory Trees</h3>
                {data.myTrees.slice(0, 3).map((tree) => (
                  <div className="activity-row" key={tree.id}>
                    <span className="activity-icon">
                      <TreePine size={18} />
                    </span>
                    <div>
                      <strong>{tree.name}</strong>
                      <small>
                        {tree.memoryCount} memories · {tree.privacy}
                        {tree.pendingCount > 0
                          ? ` · ${tree.pendingCount} pending`
                          : ""}
                      </small>
                    </div>
                    <Link
                      href={`/memory-tree/${tree.shareToken}`}
                      className="text-link"
                    >
                      Open <ArrowUpRight size={14} />
                    </Link>
                  </div>
                ))}
              </div>
            )}

            {data.wishContributions.slice(0, 3).map((c) => (
              <div className="activity-row" key={c.id}>
                <span className="activity-icon">
                  <Gift size={18} />
                </span>
                <div>
                  <strong>{c.wishTitle}</strong>
                  <small>
                    Contributed £{c.amount} · {c.wishLocation}
                  </small>
                </div>
                <span className="activity-done">
                  <Check size={15} /> {c.wishStatus}
                </span>
              </div>
            ))}

            {data.volunteerActivities.slice(0, 2).map((v) => (
              <div className="activity-row" key={v.id}>
                <span className="activity-icon">
                  <HandHeart size={18} />
                </span>
                <div>
                  <strong>{v.title}</strong>
                  <small>Volunteered · {v.hours} hrs</small>
                </div>
                <span className="activity-done">
                  <Check size={15} /> {v.status}
                </span>
              </div>
            ))}

            {data.myTrees.length === 0 &&
              data.wishContributions.length === 0 &&
              data.memoriesContributed.length === 0 &&
              data.wishesSubmitted.length === 0 &&
              data.volunteerActivities.length === 0 && (
                <div className="dash-empty-inline">
                  <p>
                    You haven&apos;t added any memories or supported a wish yet.
                    Start your first Christmas tradition right here!
                  </p>
                  <div className="dash-inline-actions">
                    <Link href="/memory-tree/create" className="primary-button">
                      <TreePine size={16} /> Create a Memory Tree
                    </Link>
                    <button className="outline-button" onClick={onExplore}>
                      Explore wishes
                    </button>
                  </div>
                </div>
              )}

            {data.myTrees.length === 0 &&
              (data.wishContributions.length > 0 ||
                data.volunteerActivities.length > 0) && (
                <div className="dash-inline-actions" style={{ marginTop: 16 }}>
                  <Link href="/memory-tree/create" className="text-link">
                    Create your first Memory Tree <ArrowRight size={15} />
                  </Link>
                </div>
              )}
          </div>

          <div className="dashboard-panel dashboard-next">
            <span className="eyebrow">PRIVATE &amp; ACCOUNTLESS</span>
            <div className="dashboard-gift">
              <ShieldCheck size={30} />
            </div>
            <h2>No passwords. Still yours.</h2>
            <p>
              Your browser holds a secure, HttpOnly session cookie. Create a
              private recovery link to open your trees from another device or
              protect your memories if you clear cookies.
            </p>
            <div className="dash-sidebar-actions">
              <button
                className="primary-button"
                onClick={() => setTab("profile")}
              >
                <KeyRound size={16} /> Manage recovery
              </button>
              <Link href="/memory-tree/create" className="outline-button">
                <Plus size={16} /> New Memory Tree
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* My Trees Tab */}
      {tab === "trees" && (
        <div className="dashboard-panel">
          <div className="dash-panel-head">
            <div>
              <span className="eyebrow">MY CHRISTMAS TREES</span>
              <h2>Trees you&apos;ve planted &amp; decorated.</h2>
            </div>
            <Link href="/memory-tree/create" className="primary-button">
              <Plus size={16} /> Create My Tree
            </Link>
          </div>

          {data.myTrees.length === 0 ? (
            <div className="dash-empty-inline">
              <p>
                Create a personalized Christmas tree and share one private link
                with family and friends — no sign-up required.
              </p>
              <Link href="/memory-tree/create" className="primary-button">
                Build your first tree <ArrowRight size={16} />
              </Link>
            </div>
          ) : (
            <div className="dash-tree-grid">
              {data.myTrees.map((tree) => (
                <article className="dash-tree-card" key={tree.id}>
                  <div className="dash-tree-card-top">
                    <span className="tree-privacy-pill">{tree.privacy}</span>
                    {tree.pendingCount > 0 && (
                      <span className="tree-pending-pill">
                        {tree.pendingCount} pending
                      </span>
                    )}
                  </div>
                  <h3>{tree.name}</h3>
                  <p>
                    {tree.personalMessage ||
                      "Share this tree link so loved ones can hang their memories."}
                  </p>
                  <div className="dash-tree-meta">
                    <span>{tree.memoryCount} ornaments</span>
                    <span>{tree.theme}</span>
                  </div>
                  <div className="dash-tree-actions">
                    <Link
                      href={`/memory-tree/${tree.shareToken}`}
                      className="primary-button"
                    >
                      Open &amp; manage
                    </Link>
                    <button
                      className="outline-button"
                      onClick={() =>
                        copyText(
                          `${window.location.origin}/memory-tree/${tree.shareToken}`,
                          "Share link",
                        )
                      }
                    >
                      <Copy size={14} /> Copy link
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Memories Tab */}
      {tab === "memories" && (
        <div className="dashboard-columns">
          <div className="dashboard-panel">
            <span className="eyebrow">MEMORIES I&apos;VE RECEIVED</span>
            <h2>Love hung on your trees.</h2>
            {data.memoriesReceived.length === 0 ? (
              <p className="dash-muted">
                No memories received yet. Share one of your trees to invite
                family and friends!
              </p>
            ) : (
              data.memoriesReceived.map((mem) => (
                <div className="activity-row" key={mem.id}>
                  <span className="activity-icon">
                    <MessageCircleHeart size={18} />
                  </span>
                  <div>
                    <strong>
                      {mem.displayName} · {getMemoryTypeLabel(mem.memoryType)}
                    </strong>
                    <small>
                      “{mem.message.slice(0, 90)}
                      {mem.message.length > 90 ? "…" : ""}” — {mem.treeName}
                    </small>
                  </div>
                  <Link
                    href={`/memory-tree/${mem.treeShareToken}`}
                    className={`activity-done ${mem.approvalStatus === "pending" ? "is-pending" : ""}`}
                  >
                    {mem.approvalStatus === "pending" ? "Review" : "View"}{" "}
                    <ArrowUpRight size={13} />
                  </Link>
                </div>
              ))
            )}
          </div>

          <div className="dashboard-panel">
            <span className="eyebrow">MEMORIES I&apos;VE CONTRIBUTED</span>
            <h2>Trees you&apos;ve helped decorate.</h2>
            {data.memoriesContributed.length === 0 ? (
              <div className="dash-empty-inline">
                <p>Visit the demo tree or a friend&apos;s link to add an ornament.</p>
                <Link
                  href="/memory-tree/demo-family-hearth"
                  className="outline-button"
                >
                  Explore Demo Tree
                </Link>
              </div>
            ) : (
              data.memoriesContributed.map((mem) => (
                <div className="activity-row" key={mem.id}>
                  <span className="activity-icon">
                    <Sparkles size={18} />
                  </span>
                  <div>
                    <strong>{mem.treeName}</strong>
                    <small>
                      {getMemoryTypeLabel(mem.memoryType)} · “
                      {mem.message.slice(0, 75)}
                      {mem.message.length > 75 ? "…" : ""}”
                    </small>
                  </div>
                  <Link
                    href={`/memory-tree/${mem.treeShareToken}`}
                    className="text-link"
                  >
                    Visit
                  </Link>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Wish Bridge Tab */}
      {tab === "wishes" && (
        <div className="dashboard-columns">
          <div className="dashboard-panel">
            <span className="eyebrow">MY CONTRIBUTIONS &amp; WISHES</span>
            <h2>Your Wish Bridge story.</h2>

            {data.wishContributions.map((c) => (
              <div className="activity-row" key={c.id}>
                <span className="activity-icon">
                  <Heart size={18} />
                </span>
                <div>
                  <strong>{c.wishTitle}</strong>
                  <small>
                    £{c.amount} shared · {c.wishName} ({c.wishLocation})
                  </small>
                </div>
                <span className="activity-done">{c.wishStatus}</span>
              </div>
            ))}

            {data.wishesSubmitted.map((w) => (
              <div className="activity-row" key={w.id}>
                <span className="activity-icon">
                  <Gift size={18} />
                </span>
                <div>
                  <strong>{w.title}</strong>
                  <small>
                    Wish submitted · £{w.amount} · {w.location}
                  </small>
                </div>
                <span className="activity-done">{w.status}</span>
              </div>
            ))}

            {data.volunteerActivities.map((v) => (
              <div className="activity-row" key={v.id}>
                <span className="activity-icon">
                  <HandHeart size={18} />
                </span>
                <div>
                  <strong>{v.title}</strong>
                  <small>{v.hours} hrs volunteered</small>
                </div>
                <span className="activity-done">{v.status}</span>
              </div>
            ))}

            {data.wishContributions.length === 0 &&
              data.wishesSubmitted.length === 0 &&
              data.volunteerActivities.length === 0 && (
                <p className="dash-muted">
                  Your Wish Bridge contributions, submitted wishes, and
                  volunteer pledges will appear here automatically.
                </p>
              )}

            <div className="dash-inline-actions" style={{ marginTop: 18 }}>
              <button className="primary-button" onClick={onExplore}>
                Explore wishes <ArrowRight size={15} />
              </button>
              <button className="outline-button" onClick={onSubmitWish}>
                Share a wish
              </button>
            </div>
          </div>

          <div className="dashboard-panel">
            <span className="eyebrow">SAVED WISHES</span>
            <h2>Keeping an eye on these.</h2>
            {data.savedWishes.length === 0 ? (
              <p className="dash-muted">
                Tap the heart icon on any wish to save it here for later.
              </p>
            ) : (
              data.savedWishes.map((w) => (
                <div className="activity-row" key={w.id}>
                  <span className="activity-icon">
                    <Heart size={17} fill="currentColor" />
                  </span>
                  <div>
                    <strong>{w.title}</strong>
                    <small>
                      £{w.amount} · {w.progress}% funded · {w.location}
                    </small>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Profile & Recovery Tab */}
      {tab === "profile" && (
        <div className="dashboard-columns">
          <form className="dashboard-panel dash-form" onSubmit={handleSaveProfile}>
            <span className="eyebrow">OPTIONAL GUEST PROFILE</span>
            <h2>Add details only if you&apos;d like.</h2>
            <p className="dash-muted">
              Nothing here is required to browse, share wishes, or decorate
              trees. Adding an email enables optional recovery.
            </p>
            <label>
              <span>
                <UserRound size={14} /> Display name (optional)
              </span>
              <input
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                maxLength={60}
                placeholder="e.g. Sarah or The Miller Family"
              />
            </label>
            <label>
              <span>
                <Mail size={14} /> Email address (optional)
              </span>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                maxLength={200}
                placeholder="For optional recovery & wish updates"
              />
            </label>
            <label>
              <span>Phone number (optional)</span>
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                maxLength={40}
                placeholder="Only needed for local coordination"
              />
            </label>
            <button
              type="submit"
              className="primary-button"
              disabled={savingProfile}
            >
              {savingProfile ? "Saving…" : "Save guest profile"}
            </button>
          </form>

          <div className="dashboard-panel">
            <span className="eyebrow">PRIVACY &amp; ACCESS RECOVERY</span>
            <h2>Never lose your trees.</h2>
            <p className="dash-muted">
              Generate an unguessable private access link to restore your guest
              identity on a new browser or device. Raw tokens are never stored
              in our database — only SHA-256 hashes.
            </p>

            <button
              type="button"
              className="primary-button"
              onClick={handleGenerateRecoveryLink}
              disabled={generatingLink}
            >
              <Link2 size={16} />{" "}
              {generatingLink ? "Generating…" : "Generate private recovery link"}
            </button>

            {newRecoveryUrl && (
              <div className="recovery-reveal-box">
                <span className="eyebrow">
                  <Lock size={12} /> COPY NOW — SHOWN ONLY ONCE
                </span>
                <p>Keep this link private. Anyone with it can access your trees.</p>
                <div className="recovery-url-row">
                  <input value={newRecoveryUrl} readOnly aria-label="Private recovery link" />
                  <button
                    type="button"
                    className="outline-button"
                    onClick={() => copyText(newRecoveryUrl, "Private recovery link")}
                  >
                    <Copy size={14} /> Copy
                  </button>
                </div>
              </div>
            )}

            {data.recoveryLinks.length > 0 && (
              <div className="recovery-list">
                <h3>Active recovery links</h3>
                {data.recoveryLinks.map((link) => (
                  <div className="activity-row" key={link.id}>
                    <span className="activity-icon">
                      <KeyRound size={16} />
                    </span>
                    <div>
                      <strong>{link.label}</strong>
                      <small>
                        Expires{" "}
                        {new Date(link.expiresAt).toLocaleDateString()}
                      </small>
                    </div>
                    <button
                      type="button"
                      className="icon-danger-btn"
                      aria-label="Revoke recovery link"
                      onClick={() => handleRevokeLink(link.id)}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <hr className="dash-divider" />

            <form className="dash-form" onSubmit={handleEmailRecovery}>
              <h3>Optional email recovery</h3>
              <p className="dash-muted">
                Saved an email earlier? Request a one-time recovery link (valid
                1 hour).
              </p>
              <div className="recovery-url-row">
                <input
                  type="email"
                  value={recoveryEmail}
                  onChange={(e) => setRecoveryEmail(e.target.value)}
                  placeholder="Enter your saved email"
                  required
                />
                <button
                  type="submit"
                  className="outline-button"
                  disabled={requestingEmail}
                >
                  {requestingEmail ? "Sending…" : "Request link"}
                </button>
              </div>
              {emailNotice && <p className="email-notice">{emailNotice}</p>}
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
