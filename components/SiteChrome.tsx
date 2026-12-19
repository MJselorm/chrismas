"use client";

import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Menu,
  ShieldCheck,
  Sparkles,
  TreePine,
  X,
} from "lucide-react";
import { useState } from "react";

export type NavSection =
  | "home"
  | "explore"
  | "memory-tree"
  | "global-tree"
  | "wall"
  | "community"
  | "dashboard"
  | "submit";

export function BrandLogo({
  light = false,
  onClick,
}: {
  light?: boolean;
  onClick?: () => void;
}) {
  const inner = (
    <>
      <span className="brand-mark">
        <TreePine size={23} strokeWidth={1.7} />
      </span>
      <span className="brand-name">
        wish<span>bridge</span>
      </span>
    </>
  );

  if (onClick) {
    return (
      <button
        className={`brand ${light ? "brand-light" : ""}`}
        onClick={onClick}
        aria-label="Christmas Wish Bridge home"
      >
        {inner}
      </button>
    );
  }

  return (
    <Link
      href="/"
      className={`brand ${light ? "brand-light" : ""}`}
      aria-label="Christmas Wish Bridge home"
    >
      {inner}
    </Link>
  );
}

export function SiteHeader({
  active,
  onNavigateView,
  returningLabel,
}: {
  active: NavSection;
  onNavigateView?: (view: "home" | "explore" | "wall" | "community" | "dashboard" | "submit") => void;
  returningLabel?: string | null;
}) {
  const [mobileMenu, setMobileMenu] = useState(false);

  const navItem = (
    id: "home" | "explore" | "wall" | "community",
    label: string,
    href: string,
  ) => {
    const className = active === id ? "nav-active" : "";
    if (onNavigateView) {
      return (
        <button
          className={className}
          onClick={() => {
            setMobileMenu(false);
            onNavigateView(id);
          }}
        >
          {label}
        </button>
      );
    }
    return (
      <Link href={href} className={className} onClick={() => setMobileMenu(false)}>
        {label}
      </Link>
    );
  };

  return (
    <>
      <div className="announcement">
        <Sparkles size={14} />
        <span>
          {returningLabel || "A little kindness goes a long way this Christmas."}
        </span>
        {onNavigateView ? (
          <button onClick={() => onNavigateView("community")}>
            See how you can help <ArrowRight size={13} />
          </button>
        ) : (
          <Link href="/?view=community">
            See how you can help <ArrowRight size={13} />
          </Link>
        )}
      </div>

      <header className="site-header">
        <div className="header-inner">
          <div className="header-brand">
            <BrandLogo
              onClick={onNavigateView ? () => onNavigateView("home") : undefined}
            />
          </div>

          <nav
            className={`main-nav ${mobileMenu ? "nav-open" : ""}`}
            aria-label="Main navigation"
          >
            {navItem("home", "Home", "/")}
            {navItem("explore", "Explore wishes", "/?view=explore")}
            <Link
              href="/memory-tree"
              className={active === "memory-tree" ? "nav-active" : ""}
              onClick={() => setMobileMenu(false)}
            >
              My tree
            </Link>
            <Link
              href="/global-tree"
              className={active === "global-tree" ? "nav-active" : ""}
              onClick={() => setMobileMenu(false)}
            >
              Global tree
            </Link>
            {navItem("wall", "Christmas wall", "/?view=wall")}
            {navItem("community", "Get involved", "/?view=community")}
          </nav>

          <div className="header-actions">
            {onNavigateView ? (
              <button
                className={`sign-in ${active === "dashboard" ? "sign-in-active" : ""}`}
                onClick={() => onNavigateView("dashboard")}
              >
                My dashboard
              </button>
            ) : (
              <Link
                href="/?view=dashboard"
                className={`sign-in ${active === "dashboard" ? "sign-in-active" : ""}`}
              >
                My dashboard
              </Link>
            )}
            {onNavigateView ? (
              <button
                className="header-cta"
                onClick={() => onNavigateView("submit")}
              >
                Share a wish <ArrowUpRight size={15} />
              </button>
            ) : (
              <Link href="/?view=submit" className="header-cta">
                Share a wish <ArrowUpRight size={15} />
              </Link>
            )}
          </div>

          <button
            className="menu-toggle"
            onClick={() => setMobileMenu(!mobileMenu)}
            aria-label="Toggle menu"
          >
            {mobileMenu ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </header>
    </>
  );
}

export function SiteFooter({
  onNavigateView,
  onToast,
}: {
  onNavigateView?: (view: "home" | "explore" | "wall" | "community" | "dashboard" | "submit") => void;
  onToast?: (message: string) => void;
}) {
  const linkBtn = (
    label: string,
    view: "explore" | "wall" | "community" | "submit" | "dashboard",
  ) =>
    onNavigateView ? (
      <button onClick={() => onNavigateView(view)}>{label}</button>
    ) : (
      <Link href={`/?view=${view}`}>{label}</Link>
    );

  return (
    <footer className="site-footer">
      <div className="footer-top page-shell">
        <div className="footer-brand">
          <BrandLogo
            light
            onClick={onNavigateView ? () => onNavigateView("home") : undefined}
          />
          <p>
            Making a little more room for kindness, one Christmas wish and
            shared memory at a time.
          </p>
          <div className="footer-social">
            <button
              aria-label="Instagram"
              onClick={() =>
                onToast?.("Follow our community updates this Christmas.")
              }
            >
              ig
            </button>
            <button
              aria-label="Facebook"
              onClick={() =>
                onToast?.("Follow our community updates this Christmas.")
              }
            >
              f
            </button>
            <button
              aria-label="X"
              onClick={() =>
                onToast?.("Follow our community updates this Christmas.")
              }
            >
              𝕏
            </button>
          </div>
        </div>
        <div className="footer-links">
          <div>
            <span>FIND YOUR WAY</span>
            {linkBtn("Explore wishes", "explore")}
            <Link href="/memory-tree">My Memory Trees</Link>
            <Link href="/global-tree">Global Christmas Tree</Link>
            {linkBtn("Christmas wall", "wall")}
            {linkBtn("Get involved", "community")}
          </div>
          <div>
            <span>BE PART OF IT</span>
            {linkBtn("Share a wish", "submit")}
            <Link href="/memory-tree/create">Create a tree</Link>
            {linkBtn("My dashboard", "dashboard")}
          </div>
        </div>
        <div className="footer-signoff">
          <span className="eyebrow">A LITTLE REMINDER</span>
          <p>
            Kindness is a gift
            <br />
            that always fits.
          </p>
          <span className="signoff-star">✳</span>
        </div>
      </div>
      <div className="footer-bottom page-shell">
        <span>© 2026 Christmas Wish Bridge. Made with a little extra love.</span>
        <span>
          <ShieldCheck size={14} /> No account needed · Privacy-first cookies
        </span>
        <button
          onClick={() =>
            onToast?.(
              "Your private guest ID is never exposed. We use HttpOnly cookies and optional recovery links to protect your content.",
            )
          }
        >
          Privacy &amp; kindness
        </button>
      </div>
    </footer>
  );
}

export function ToastBanner({
  message,
  onClose,
}: {
  message: string;
  onClose: () => void;
}) {
  if (!message) return null;
  return (
    <div className="toast" role="status">
      <CheckCircle2 size={19} />
      <span>{message}</span>
      <button onClick={onClose} aria-label="Dismiss notification">
        <X size={16} />
      </button>
    </div>
  );
}
