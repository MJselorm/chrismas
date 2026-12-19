"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  Gift,
  Heart,
  Share2,
  ShieldCheck,
  Sparkles,
  TreePine,
  Users,
} from "lucide-react";
import { InteractiveTree } from "@/components/InteractiveTree";
import { SiteFooter, SiteHeader, ToastBanner } from "@/components/SiteChrome";
import { getThemeConfig, type MemoryTreeDTO, type TreeMemoryDTO } from "@/lib/types";

function makePreviewOrnaments(themeId: string, count: number): TreeMemoryDTO[] {
  const theme = getThemeConfig(themeId);
  const sampleCoords = [
    { x: 50, y: 24, type: "star" as const },
    { x: 40, y: 36, type: "ornament" as const },
    { x: 60, y: 38, type: "bell" as const },
    { x: 34, y: 50, type: "snowflake" as const },
    { x: 50, y: 54, type: "light" as const },
    { x: 66, y: 52, type: "ornament" as const },
    { x: 29, y: 66, type: "ribbon" as const },
    { x: 57, y: 69, type: "ornament" as const },
    { x: 71, y: 67, type: "star" as const },
    { x: 32, y: 90, type: "gift" as const },
    { x: 68, y: 90, type: "gift" as const },
  ];
  return sampleCoords.slice(0, Math.max(5, Math.min(sampleCoords.length, count))).map((s, i) => ({
    id: `preview-${themeId}-${i}`,
    treeId: themeId,
    memoryType: "memory",
    displayName: "Memory",
    message: "",
    imageUrl: null,
    decorationType: s.type,
    decorationColor: theme.accentSwatches[i % theme.accentSwatches.length],
    posX: s.x,
    posY: s.y,
    isAnonymous: false,
    approvalStatus: "approved",
    createdAt: "",
    isOwnSubmission: false,
  }));
}

export default function MemoryTreeLandingPage() {
  const [trees, setTrees] = useState<MemoryTreeDTO[]>([]);
  const [globalStats, setGlobalStats] = useState<{ totalCount: number; openSlotsCount: number } | null>(null);
  const [globalStatsError, setGlobalStatsError] = useState(false);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState("");
  const [returningLabel, setReturningLabel] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [treesRes, guestRes, globalRes] = await Promise.all([
          fetch("/api/trees", { cache: "no-store" }),
          fetch("/api/guest", { cache: "no-store" }),
          fetch("/api/global-tree", { cache: "no-store" }).catch(() => null),
        ]);
        if (active && treesRes.ok) {
          const json = await treesRes.json();
          setTrees(json.trees ?? []);
        }
        if (active && globalRes?.ok) {
          const gt = await globalRes.json();
          setGlobalStats({
            totalCount: Number(gt.totalCount ?? 0),
            openSlotsCount: Number(gt.openSlotsCount ?? 0),
          });
        } else if (active) {
          setGlobalStatsError(true);
        }
        if (active && guestRes.ok) {
          const g = await guestRes.json();
          if (g.guest?.isReturningVisitor) {
            setReturningLabel(
              g.guest.displayName
                ? `Welcome back, ${g.guest.displayName}! Your Christmas memories are waiting.`
                : "Welcome back! Your Christmas memories are waiting.",
            );
          }
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  const heroOrnaments = makePreviewOrnaments("traditional", 11);

  return (
    <main>
      <SiteHeader active="memory-tree" returningLabel={returningLabel} />

      <section className="mt-hero">
        <div className="page-shell mt-hero-grid">
          <div className="mt-hero-copy">
            <div className="hero-tag">
              <span className="tag-star">✳</span> Every memory deserves a place on the tree
            </div>
            <h1>
              Build Your
              <br />
              Christmas <em>Memory Tree.</em>
            </h1>
            <p className="hero-intro">
              Bring your favourite people together. Share memories, exchange
              wishes, and decorate a Christmas tree filled with love.
            </p>
            <div className="hero-buttons">
              <Link href="/memory-tree/create" className="primary-button">
                <TreePine size={17} /> Create My Tree
              </Link>
              <Link
                href="/memory-tree/demo-family-hearth"
                className="secondary-button"
              >
                <Sparkles size={16} /> Explore Demo Tree
              </Link>
            </div>
            <div className="mt-hero-badges">
              <span>
                <ShieldCheck size={14} /> No account needed
              </span>
              <span>
                <Share2 size={14} /> One shareable link
              </span>
              <span>
                <Heart size={14} /> Messages &amp; photos
              </span>
            </div>
          </div>

          <div className="mt-hero-tree">
            <InteractiveTree
              themeId="traditional"
              backgroundId="midnight-pine"
              memories={heroOrnaments}
              compact
            />
          </div>
        </div>
      </section>

      <section className="page-shell dual-exp-section">
        <div className="dual-exp-grid">
          <article className="dual-exp-card is-personal">
            <span className="eyebrow">EXPERIENCE 01 · PERSONAL &amp; PRIVATE</span>
            <h2>My Christmas Tree</h2>
            <p>
              Create a personal scrapbook tree for your friends and family. Pick
              a theme, share an invitation link, upload photos, and moderate
              every ornament that hangs on your branches.
            </p>
            <div className="dual-exp-actions">
              <Link href="/memory-tree/create" className="primary-button">
                <TreePine size={16} /> Create My Tree
              </Link>
              <Link href="/memory-tree/demo-family-hearth" className="outline-button">
                View Demo Tree
              </Link>
            </div>
          </article>

          <article className="dual-exp-card is-global">
            <span className="eyebrow">EXPERIENCE 02 · COMMUNITY-WIDE</span>
            <h2>The Global Christmas Tree</h2>
            <p>
              One enormous tree shared by every visitor on the platform. Zoom
              in, read wishes from strangers around the world, and claim one of{" "}
              {globalStats ? `${globalStats.openSlotsCount} open` : "our shared"} spots
              with your own ornament.
            </p>
            {globalStats && (
              <div className="dual-exp-stat">
                <Sparkles size={14} />
                <span>
                  <strong>{globalStats.totalCount}</strong> community wishes
                  glowing right now
                </span>
              </div>
            )}
            {globalStatsError && (
              <div className="dual-exp-stat">
                Live contribution counts are temporarily unavailable.
              </div>
            )}
            <div className="dual-exp-actions">
              <Link href="/global-tree" className="primary-button gt-cta-gold">
                <Sparkles size={16} /> Explore Global Tree
              </Link>
            </div>
          </article>
        </div>
      </section>

      <section className="page-shell section-pad">
        <div className="section-heading">
          <div>
            <span className="eyebrow">EXAMPLE DECORATED TREES</span>
            <h2>
              A peek at trees
              <br />
              <em>glowing with love.</em>
            </h2>
          </div>
          <div className="section-heading-side">
            <p>
              Open any tree to click its ornaments, read memories, or hang a
              festive note of your own.
            </p>
            <Link href="/memory-tree/create" className="text-link">
              Start your own <ArrowRight size={16} />
            </Link>
          </div>
        </div>

        {loading ? (
          <div className="empty-state">
            <h2>Gathering decorated trees…</h2>
          </div>
        ) : (
          <div className="mt-gallery-grid">
            {trees.map((tree) => {
              const theme = getThemeConfig(tree.theme);
              return (
                <Link
                  key={tree.id}
                  href={`/memory-tree/${tree.shareToken}`}
                  className="mt-tree-card"
                >
                  <div className="mt-tree-card-preview">
                    <InteractiveTree
                      themeId={tree.theme}
                      backgroundId={tree.background}
                      memories={makePreviewOrnaments(tree.theme, Math.max(6, tree.memoryCount))}
                      compact
                      showSnow={false}
                    />
                  </div>
                  <div className="mt-tree-card-body">
                    <div className="mt-card-tags">
                      <span className="tree-privacy-pill">{theme.name}</span>
                      {tree.isDemo && (
                        <span className="tree-demo-pill">Demo tree</span>
                      )}
                    </div>
                    <h3>{tree.name}</h3>
                    <p>
                      {tree.personalMessage ||
                        "Click to open this tree and explore the ornaments inside."}
                    </p>
                    <div className="mt-card-footer">
                      <span>{tree.memoryCount} memories hung</span>
                      <strong>
                        Visit tree <ArrowRight size={14} />
                      </strong>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      <section className="how-section">
        <div className="page-shell how-inner">
          <div className="how-copy">
            <span className="eyebrow">HOW IT WORKS</span>
            <h2>
              Plant once.
              <br />
              <em>Decorate together.</em>
            </h2>
            <p>
              Whether your family lives down the street or across oceans, one
              link brings everyone around the same tree.
            </p>
            <Link href="/memory-tree/create" className="primary-button">
              Create My Tree <ArrowRight size={16} />
            </Link>
          </div>
          <div className="steps">
            <div className="step">
              <span className="step-number">01</span>
              <span className="step-icon">
                <TreePine size={22} />
              </span>
              <div>
                <h3>Choose your tree &amp; theme</h3>
                <p>
                  Pick Traditional, Golden, Winter Wonderland, Colorful, or
                  Minimalist — add a personal welcome note and privacy setting.
                </p>
              </div>
            </div>
            <div className="step">
              <span className="step-number">02</span>
              <span className="step-icon">
                <Users size={22} />
              </span>
              <div>
                <h3>Share one link with loved ones</h3>
                <p>
                  Anyone with the link can hang wishes, photos, appreciation
                  notes, and New Year resolutions — with zero registration.
                </p>
              </div>
            </div>
            <div className="step">
              <span className="step-number">03</span>
              <span className="step-icon">
                <Gift size={22} />
              </span>
              <div>
                <h3>Manage &amp; revisit anytime</h3>
                <p>
                  Approve or delete memories as owner, pause new additions, and
                  save a private recovery link so your tree stays yours forever.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <SiteFooter onToast={setToast} />
      <ToastBanner message={toast} onClose={() => setToast("")} />
    </main>
  );
}
