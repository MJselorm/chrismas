"use client";

import { useMemo } from "react";
import {
  Bell,
  Gift,
  Snowflake,
  Sparkles,
  Star,
} from "lucide-react";
import {
  getBackgroundConfig,
  getThemeConfig,
  type DecorationType,
  type TreeBackgroundId,
  type TreeMemoryDTO,
  type TreeThemeId,
} from "@/lib/types";

const STRING_LIGHTS: Array<{ x: number; y: number }> = [
  { x: 46, y: 27 },
  { x: 54, y: 29 },
  { x: 40, y: 39 },
  { x: 48, y: 41 },
  { x: 57, y: 39 },
  { x: 35, y: 52 },
  { x: 44, y: 54 },
  { x: 53, y: 52 },
  { x: 63, y: 53 },
  { x: 30, y: 66 },
  { x: 40, y: 68 },
  { x: 50, y: 66 },
  { x: 60, y: 68 },
  { x: 69, y: 66 },
  { x: 24, y: 78 },
  { x: 35, y: 80 },
  { x: 46, y: 79 },
  { x: 58, y: 80 },
  { x: 70, y: 79 },
  { x: 76, y: 77 },
];

const SNOWFLAKES = Array.from({ length: 22 }, (_, i) => ({
  id: i,
  left: ((i * 37 + 11) % 96) + 2,
  size: 2 + (i % 4),
  delay: (i * 0.45) % 8,
  duration: 7 + (i % 6) * 1.4,
  opacity: 0.35 + (i % 5) * 0.12,
}));

function DecorationGlyph({
  type,
  color,
  size = 18,
}: {
  type: DecorationType;
  color: string;
  size?: number;
}) {
  switch (type) {
    case "star":
      return (
        <span
          className="dec-glyph dec-star"
          style={{ color, filter: `drop-shadow(0 0 8px ${color})` }}
        >
          <Star size={size} fill="currentColor" strokeWidth={1.2} />
        </span>
      );
    case "bell":
      return (
        <span className="dec-glyph dec-bell" style={{ color }}>
          <Bell size={size - 1} fill="currentColor" strokeWidth={1.5} />
        </span>
      );
    case "snowflake":
      return (
        <span className="dec-glyph dec-snowflake" style={{ color }}>
          <Snowflake size={size} strokeWidth={1.8} />
        </span>
      );
    case "light":
      return (
        <span
          className="dec-glyph dec-light-bulb"
          style={{
            background: color,
            boxShadow: `0 0 12px 4px ${color}, 0 0 24px 6px ${color}66`,
          }}
        >
          <Sparkles size={10} />
        </span>
      );
    case "gift":
      return (
        <span
          className="dec-glyph dec-gift"
          style={{ background: color }}
        >
          <Gift size={size - 2} color="#fff9ed" strokeWidth={1.8} />
        </span>
      );
    case "ribbon":
      return (
        <span className="dec-glyph dec-ribbon" style={{ color }}>
          <svg
            width={size + 2}
            height={size + 2}
            viewBox="0 0 24 24"
            fill="currentColor"
            aria-hidden="true"
          >
            <path d="M12 10.5C9.5 6.5 3 5.5 3 9.5c0 3 5 3.5 9 2.5 4 1 9 .5 9-2.5 0-4-6.5-3-9 1z" />
            <circle cx="12" cy="11.5" r="2.2" fill="#fff5df" />
            <path d="M11 13l-3.5 8 2.8-1 1.5-5.5zm2 0l3.5 8-2.8-1-1.5-5.5z" />
          </svg>
        </span>
      );
    case "ornament":
    default:
      return (
        <span
          className="dec-glyph dec-bauble"
          style={{
            background: `radial-gradient(circle at 32% 30%, #ffffffb8 0%, ${color} 45%, #11111155 100%)`,
          }}
        />
      );
  }
}

export function InteractiveTree({
  themeId,
  backgroundId,
  memories,
  onSelectMemory,
  compact = false,
  showSnow = true,
  selectedMemoryId = null,
}: {
  themeId: TreeThemeId;
  backgroundId: TreeBackgroundId;
  memories: TreeMemoryDTO[];
  onSelectMemory?: (memory: TreeMemoryDTO) => void;
  compact?: boolean;
  showSnow?: boolean;
  selectedMemoryId?: string | null;
}) {
  const theme = useMemo(() => getThemeConfig(themeId), [themeId]);
  const bg = useMemo(() => getBackgroundConfig(backgroundId), [backgroundId]);

  const placedMemories = useMemo(() => {
    return memories.filter((m) => m.approvalStatus !== "rejected");
  }, [memories]);

  return (
    <div
      className={`tree-stage ${compact ? "tree-stage-compact" : ""} ${bg.textColor === "dark" ? "tree-stage-light-bg" : ""}`}
      style={{ background: bg.cssBackground }}
    >
      {/* Subtle animated snowfall */}
      {showSnow && (
        <div className="tree-snow-layer" aria-hidden="true">
          {SNOWFLAKES.map((flake) => (
            <span
              key={flake.id}
              className="snowflake-dot"
              style={{
                left: `${flake.left}%`,
                width: `${flake.size}px`,
                height: `${flake.size}px`,
                opacity: flake.opacity,
                background: bg.snowColor,
                animationDelay: `${flake.delay}s`,
                animationDuration: `${flake.duration}s`,
              }}
            />
          ))}
        </div>
      )}

      {/* Ambient warm halo behind tree */}
      <div
        className="tree-ambient-glow"
        style={{
          background: `radial-gradient(circle, ${theme.starGlow} 0%, transparent 70%)`,
        }}
        aria-hidden="true"
      />

      {/* Tree SVG + Interactive Ornament Overlay */}
      <div className="tree-canvas-wrap">
        <svg
          className="tree-svg"
          viewBox="0 0 100 100"
          preserveAspectRatio="xMidYMid meet"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={`foliageTop-${theme.id}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={theme.foliageTop} />
              <stop offset="100%" stopColor={theme.foliageMid} />
            </linearGradient>
            <linearGradient id={`foliageBot-${theme.id}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={theme.foliageMid} />
              <stop offset="100%" stopColor={theme.foliageBottom} />
            </linearGradient>
          </defs>

          {/* Soft ground shadow & snow skirt */}
          <ellipse
            cx="50"
            cy="93"
            rx="34"
            ry="4.5"
            fill={bg.textColor === "dark" ? "rgba(24,62,51,0.12)" : "rgba(0,0,0,0.32)"}
          />
          <ellipse
            cx="50"
            cy="92"
            rx="27"
            ry="2.6"
            fill={bg.textColor === "dark" ? "rgba(255,253,247,0.7)" : "rgba(245,242,235,0.22)"}
          />

          {/* Trunk */}
          <rect
            x="45.5"
            y="80"
            width="9"
            height="12"
            rx="1.5"
            fill={theme.trunk}
          />

          {/* Layered pine tiers */}
          {/* Bottom tier */}
          <path
            d="M50 48 C40 58 26 70 15 81 Q50 86 85 81 C74 70 60 58 50 48 Z"
            fill={`url(#foliageBot-${theme.id})`}
            stroke={theme.foliageStroke}
            strokeWidth="0.45"
          />
          {/* Middle-lower tier */}
          <path
            d="M50 34 C41 44 29 55 20 66 Q50 71 80 66 C71 55 59 44 50 34 Z"
            fill={`url(#foliageBot-${theme.id})`}
            stroke={theme.foliageStroke}
            strokeWidth="0.45"
          />
          {/* Middle-upper tier */}
          <path
            d="M50 22 C43 31 33 41 26 50 Q50 55 74 50 C67 41 57 31 50 22 Z"
            fill={`url(#foliageTop-${theme.id})`}
            stroke={theme.foliageStroke}
            strokeWidth="0.45"
          />
          {/* Top tier */}
          <path
            d="M50 11 C45 19 38 28 33 36 Q50 40 67 36 C62 28 55 19 50 11 Z"
            fill={`url(#foliageTop-${theme.id})`}
            stroke={theme.foliageStroke}
            strokeWidth="0.45"
          />

          {/* Sweeping decorative garlands */}
          <path
            d="M36 33 Q50 40 64 33"
            fill="none"
            stroke={theme.garland}
            strokeWidth="0.6"
            strokeDasharray="1.2 1.2"
            opacity="0.72"
          />
          <path
            d="M28 48 Q50 58 72 48"
            fill="none"
            stroke={theme.garland}
            strokeWidth="0.7"
            strokeDasharray="1.4 1.3"
            opacity="0.72"
          />
          <path
            d="M21 64 Q50 75 79 64"
            fill="none"
            stroke={theme.garland}
            strokeWidth="0.8"
            strokeDasharray="1.6 1.4"
            opacity="0.72"
          />

          {/* Twinkling string lights */}
          {STRING_LIGHTS.map((pt, i) => {
            const color = theme.lights[i % theme.lights.length];
            return (
              <circle
                key={i}
                cx={pt.x}
                cy={pt.y}
                r={compact ? 0.9 : 1.05}
                fill={color}
                className="twinkle-bulb"
                style={{
                  animationDelay: `${(i * 0.27) % 3.2}s`,
                }}
              />
            );
          })}

          {/* Radiant Tree Topper Star */}
          <g className="tree-topper-star">
            <circle cx="50" cy="10" r="6" fill={theme.starGlow} opacity="0.5" />
            <path
              d="M50 3.2 L51.9 7.8 L56.8 8.2 L53 11.4 L54.2 16.2 L50 13.6 L45.8 16.2 L47 11.4 L43.2 8.2 L48.1 7.8 Z"
              fill={theme.star}
              stroke="#fff8e3"
              strokeWidth="0.35"
            />
          </g>
        </svg>

        {/* Interactive Ornaments Overlay */}
        <div className="tree-ornaments-layer">
          {placedMemories.map((mem, idx) => {
            const isSelected = selectedMemoryId === mem.id;
            const isPending = mem.approvalStatus === "pending";
            return (
              <button
                key={mem.id}
                type="button"
                className={`tree-ornament-btn ${mem.decorationType === "gift" ? "is-gift" : ""} ${isSelected ? "is-selected" : ""} ${isPending ? "is-pending" : ""}`}
                style={{
                  left: `${mem.posX}%`,
                  top: `${mem.posY}%`,
                  animationDelay: `${(idx * 0.35) % 4}s`,
                }}
                onClick={() => onSelectMemory?.(mem)}
                disabled={!onSelectMemory}
                aria-label={`${mem.displayName}'s ${mem.memoryType}${isPending ? " (pending approval)" : ""}`}
                title={
                  compact
                    ? mem.displayName
                    : `${mem.displayName} — click to open`
                }
              >
                <DecorationGlyph
                  type={mem.decorationType}
                  color={mem.decorationColor}
                  size={compact ? 11 : mem.decorationType === "gift" ? 20 : 19}
                />
                {!compact && isPending && (
                  <span className="ornament-pending-dot" aria-hidden="true" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {!compact && memories.length === 0 && (
        <div className="tree-empty-hint">
          Your tree is ready for its very first ornament!
        </div>
      )}
    </div>
  );
}
