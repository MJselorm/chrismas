"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight, KeyRound, ShieldCheck } from "lucide-react";
import { SiteFooter, SiteHeader, ToastBanner } from "@/components/SiteChrome";

export default function RecoverIdentityPage() {
  const params = useParams<{ token: string }>();
  const router = useRouter();
  const [restoring, setRestoring] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");

  async function handleRedeem() {
    setRestoring(true);
    setError("");
    try {
      const res = await fetch("/api/guest/recovery/redeem", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: params.token }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "This recovery link is invalid or has expired.");
        return;
      }
      setToast("Welcome back! Your guest identity has been restored.");
      router.push("/?view=dashboard");
    } catch {
      setError("Network error while restoring your access.");
    } finally {
      setRestoring(false);
    }
  }

  return (
    <main>
      <SiteHeader active="dashboard" />
      <section className="page-shell inner-page">
        <div className="recover-card">
          <span className="empty-icon">
            <KeyRound size={24} />
          </span>
          <span className="eyebrow">PRIVATE IDENTITY RECOVERY</span>
          <h1>Restore your Christmas memories.</h1>
          <p>
            Click below to securely restore your guest session in this browser.
            We&apos;ll issue a fresh HttpOnly cookie linked to your trees,
            memories, and Wish Bridge history.
          </p>

          {error && <p className="recover-error">{error}</p>}

          <div className="recover-actions">
            <button
              className="primary-button"
              onClick={handleRedeem}
              disabled={restoring}
            >
              {restoring ? "Restoring…" : "Restore my access"}{" "}
              <ArrowRight size={16} />
            </button>
            <Link href="/" className="outline-button">
              Return home
            </Link>
          </div>

          <span className="privacy-note" style={{ marginTop: 18 }}>
            <ShieldCheck size={14} /> Recovery tokens are stored strictly as
            SHA-256 hashes and verified server-side.
          </span>
        </div>
      </section>
      <SiteFooter />
      <ToastBanner message={toast} onClose={() => setToast("")} />
    </main>
  );
}
