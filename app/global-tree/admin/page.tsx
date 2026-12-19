"use client";

import Link from "next/link";
import { FormEvent, useCallback, useEffect, useState } from "react";
import {
  ArrowLeft,
  Check,
  EyeOff,
  Flag,
  KeyRound,
  LogOut,
  Shield,
  Trash2,
} from "lucide-react";
import { SiteFooter, SiteHeader, ToastBanner } from "@/components/SiteChrome";
import type { GlobalTreeContributionDTO, GlobalTreeReportDTO } from "@/lib/types";

type AdminData = {
  configured: boolean;
  authenticated: boolean;
  error?: string;
  contributions?: GlobalTreeContributionDTO[];
  reports?: GlobalTreeReportDTO[];
  stats?: {
    total: number;
    visible: number;
    flagged: number;
    hidden: number;
    removed: number;
    openReports: number;
  };
};

export default function GlobalTreeAdminPage() {
  const [data, setData] = useState<AdminData | null>(null);
  const [loading, setLoading] = useState(true);
  const [adminKey, setAdminKey] = useState("");
  const [signingIn, setSigningIn] = useState(false);
  const [toast, setToast] = useState("");

  const showToast = useCallback((msg: string) => setToast(msg), []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(""), 3800);
    return () => window.clearTimeout(t);
  }, [toast]);

  const loadAdmin = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/global-tree/admin", { cache: "no-store" });
      const json = (await res.json()) as AdminData;
      setData(json);
    } catch {
      setData({
        configured: true,
        authenticated: false,
        error: "Could not reach moderation endpoint.",
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAdmin();
  }, [loadAdmin]);

  async function handleLogin(e: FormEvent) {
    e.preventDefault();
    setSigningIn(true);
    try {
      const res = await fetch("/api/global-tree/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ adminKey }),
      });
      const json = await res.json();
      if (!res.ok) {
        showToast(json.error || "Sign-in failed.");
        return;
      }
      setAdminKey("");
      showToast("Signed in to Global Tree moderation.");
      await loadAdmin();
    } finally {
      setSigningIn(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/global-tree/admin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "logout" }),
    });
    showToast("Signed out.");
    await loadAdmin();
  }

  async function updateContribution(
    id: string,
    moderationStatus: "visible" | "hidden" | "removed",
    freeSlot = false,
  ) {
    const res = await fetch("/api/global-tree/admin", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, moderationStatus, freeSlot }),
    });
    if (!res.ok) {
      showToast("Action failed.");
      return;
    }
    showToast(
      freeSlot
        ? "Contribution deleted and tree spot freed."
        : `Status updated to ${moderationStatus}.`,
    );
    await loadAdmin();
  }

  async function updateReport(id: string, status: "resolved" | "dismissed") {
    const res = await fetch("/api/global-tree/admin", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "report", id, status }),
    });
    if (!res.ok) {
      showToast("Report update failed.");
      return;
    }
    showToast(`Report marked ${status}.`);
    await loadAdmin();
  }

  return (
    <main>
      <SiteHeader active="global-tree" />

      <section className="page-shell inner-page">
        <Link href="/global-tree" className="back-link">
          <ArrowLeft size={16} /> Back to Global Christmas Tree
        </Link>

        <div className="page-heading">
          <span className="eyebrow">
            <Shield size={12} /> ADMINISTRATOR MODERATION
          </span>
          <h1>
            Global Tree
            <br />
            <em>Moderation Desk.</em>
          </h1>
          <p>
            Review community reports, hide inappropriate decorations, and restore
            falsely flagged wishes.
          </p>
        </div>

        {loading ? (
          <div className="empty-state">
            <h2>Checking moderation access…</h2>
          </div>
        ) : !data?.configured ? (
          <div className="recover-card">
            <span className="empty-icon">
              <KeyRound size={24} />
            </span>
            <h2>Admin key not configured</h2>
            <p>
              To keep the Global Tree moderation endpoint fail-closed, set{" "}
              <code>GLOBAL_TREE_ADMIN_KEY</code> (minimum 32 characters) in your
              server environment or <code>.env</code> file, then restart the
              server.
            </p>
          </div>
        ) : !data.authenticated ? (
          <form className="recover-card dash-form" onSubmit={handleLogin}>
            <span className="empty-icon">
              <Shield size={24} />
            </span>
            <h2>Moderator sign-in</h2>
            <p>Enter your configured administrator key to manage reports.</p>
            <label style={{ textAlign: "left" }}>
              Administrator key
              <input
                type="password"
                required
                value={adminKey}
                onChange={(e) => setAdminKey(e.target.value)}
                placeholder="Enter GLOBAL_TREE_ADMIN_KEY"
              />
            </label>
            <button
              type="submit"
              className="primary-button"
              style={{ width: "100%" }}
              disabled={signingIn}
            >
              {signingIn ? "Verifying…" : "Sign in to moderation"}
            </button>
          </form>
        ) : (
          <>
            <div className="admin-top-bar">
              <div className="dashboard-stats-grid" style={{ flex: 1, marginBottom: 0 }}>
                <div className="dash-stat-card">
                  <span>Total</span>
                  <strong>{data.stats?.total ?? 0}</strong>
                </div>
                <div className="dash-stat-card">
                  <span>Visible</span>
                  <strong>{data.stats?.visible ?? 0}</strong>
                </div>
                <div className="dash-stat-card">
                  <span>Flagged</span>
                  <strong>{data.stats?.flagged ?? 0}</strong>
                </div>
                <div className="dash-stat-card">
                  <span>Hidden</span>
                  <strong>{data.stats?.hidden ?? 0}</strong>
                </div>
                <div className="dash-stat-card">
                  <span>Open Reports</span>
                  <strong>{data.stats?.openReports ?? 0}</strong>
                </div>
                <div className="dash-stat-card">
                  <span>Removed</span>
                  <strong>{data.stats?.removed ?? 0}</strong>
                </div>
              </div>
              <button className="outline-button" onClick={handleLogout}>
                <LogOut size={14} /> Sign out
              </button>
            </div>

            {/* Open Reports */}
            <div className="dashboard-panel" style={{ marginTop: 22 }}>
              <span className="eyebrow">
                <Flag size={12} /> COMMUNITY REPORTS
              </span>
              <h2>Reported contributions</h2>
              {(data.reports ?? []).length === 0 ? (
                <p className="dash-muted">No reports submitted yet.</p>
              ) : (
                (data.reports ?? []).map((r) => (
                  <div className="pending-item" key={r.id}>
                    <div>
                      <strong>
                        {r.reason} ·{" "}
                        <span className={`mod-status mod-${r.status}`}>
                          {r.status}
                        </span>
                      </strong>
                      <p>
                        On {r.contributionDisplayName}: “{r.contributionMessage}”
                      </p>
                      {r.details && <small className="dash-muted">Note: {r.details}</small>}
                    </div>
                    {r.status === "open" && (
                      <div className="pending-actions">
                        <button
                          className="outline-button"
                          onClick={() => updateReport(r.id, "dismissed")}
                        >
                          Dismiss
                        </button>
                        <button
                          className="btn-danger-outline"
                          onClick={() =>
                            updateContribution(r.contributionId, "hidden")
                          }
                        >
                          <EyeOff size={13} /> Hide wish
                        </button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>

            {/* All Contributions */}
            <div className="dashboard-panel" style={{ marginTop: 22 }}>
              <span className="eyebrow">ALL GLOBAL TREE DECORATIONS</span>
              <h2>Manage contributions</h2>
              {(data.contributions ?? []).map((c) => (
                <div className="pending-item" key={c.id}>
                  <div>
                    <strong>
                      {c.displayName} · Spot #{c.slotIndex + 1} ·{" "}
                      <span className={`mod-status mod-${c.moderationStatus}`}>
                        {c.moderationStatus}
                      </span>
                      {c.reportCount > 0 ? ` · ${c.reportCount} report(s)` : ""}
                    </strong>
                    <p>{c.message}</p>
                  </div>
                  <div className="pending-actions">
                    {c.moderationStatus !== "visible" && (
                      <button
                        className="primary-button"
                        onClick={() => updateContribution(c.id, "visible")}
                      >
                        <Check size={13} /> Restore
                      </button>
                    )}
                    {c.moderationStatus !== "hidden" && (
                      <button
                        className="outline-button"
                        onClick={() => updateContribution(c.id, "hidden")}
                      >
                        <EyeOff size={13} /> Hide
                      </button>
                    )}
                    <button
                      className="btn-danger-outline"
                      onClick={() => updateContribution(c.id, "removed", true)}
                    >
                      <Trash2 size={13} /> Delete &amp; free spot
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </section>

      <SiteFooter onToast={showToast} />
      <ToastBanner message={toast} onClose={() => setToast("")} />
    </main>
  );
}
