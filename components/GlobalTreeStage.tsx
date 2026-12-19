"use client";

import { useMemo, useRef, useState } from "react";
import {
  Bell,
  Gift,
  Maximize2,
  Snowflake,
  Sparkles,
  Star,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { GLOBAL_TREE_SLOTS } from "@/lib/global-tree-slots";
import type { DecorationType, GlobalTreeContributionDTO } from "@/lib/types";

const GLOBAL_LIGHTS: Array<{ x: number; y: number; color: string }> = [
  { x: 48, y: 20, color: "#ffe6a3" },
  { x: 52, y: 24, color: "#ffd166" },
  { x: 44, y: 29, color: "#fff5d6" },
  { x: 55, y: 31, color: "#f28e88" },
  { x: 41, y: 38, color: "#ffe6a3" },
  { x: 49, y: 40, color: "#fff5d6" },
  { x: 59, y: 39, color: "#ffd166" },
  { x: 36, y: 47, color: "#f28e88" },
  { x: 45, y: 49, color: "#ffe6a3" },
  { x: 54, y: 48, color: "#fff5d6" },
  { x: 63, y: 49, color: "#ffd166" },
  { x: 31, y: 57, color: "#ffe6a3" },
  { x: 41, y: 59, color: "#fff5d6" },
  { x: 51, y: 57, color: "#f28e88" },
  { x: 60, y: 59, color: "#ffe6a3" },
  { x: 69, y: 58, color: "#ffd166" },
  { x: 25, y: 68, color: "#fff5d6" },
  { x: 35, y: 70, color: "#ffe6a3" },
  { x: 46, y: 68, color: "#ffd166" },
  { x: 56, y: 70, color: "#f28e88" },
  { x: 66, y: 69, color: "#fff5d6" },
  { x: 75, y: 68, color: "#ffe6a3" },
  { x: 20, y: 79, color: "#ffe6a3" },
  { x: 31, y: 81, color: "#ffd166" },
  { x: 43, y: 79, color: "#fff5d6" },
  { x: 54, y: 81, color: "#f28e88" },
  { x: 65, y: 80, color: "#ffe6a3" },
  { x: 78, y: 79, color: "#ffd166" },
];

const SKY_STARS = Array.from({ length: 34 }, (_, i) => ({
  id: i,
  left: ((i * 29 + 7) % 96) + 2,
  top: ((i * 19 + 5) % 62) + 2,
  size: i % 5 === 0 ? 2.6 : 1.4,
  delay: (i * 0.37) % 4,
}));

const SNOWFLAKES = Array.from({ length: 30 }, (_, i) => ({
  id: i,
  left: ((i * 31 + 9) % 98) + 1,
  size: 2 + (i % 3),
  delay: (i * 0.38) % 9,
  duration: 8 + (i % 6) * 1.3,
  opacity: 0.25 + (i % 5) * 0.12,
}));

function GlobalGlyph({
  type,
  color,
}: {
  type: DecorationType;
  color: string;
}) {
  switch (type) {
    case "star":
      return (
        <span
          className="gt-glyph"
          style={{ color, filter: `drop-shadow(0 0 6px ${color})` }}
        >
          <Star size={14} fill="currentColor" strokeWidth={1.1} />
        </span>
      );
    case "bell":
      return (
        <span className="gt-glyph" style={{ color }}>
          <Bell size={13} fill="currentColor" strokeWidth={1.4} />
        </span>
      );
    case "snowflake":
      return (
        <span className="gt-glyph" style={{ color }}>
          <Snowflake size={14} strokeWidth={1.9} />
        </span>
      );
    case "light":
      return (
        <span
          className="gt-glyph gt-bulb"
          style={{
            background: color,
            boxShadow: `0 0 10px 3px ${color}, 0 0 20px 5px ${color}66`,
          }}
        >
          <Sparkles size={7} />
        </span>
      );
    case "gift":
      return (
        <span className="gt-glyph gt-gift" style={{ background: color }}>
          <Gift size={13} color="#fff9ed" strokeWidth={1.8} />
        </span>
      );
    case "ribbon":
      return (
        <span className="gt-glyph" style={{ color }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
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
          className="gt-glyph gt-bauble"
          style={{
            background: `radial-gradient(circle at 32% 30%, #ffffffc4 0%, ${color} 46%, #0c0c0c66 100%)`,
          }}
        />
      );
  }
}

export function GlobalTreeStage({
  contributions,
  matchingIds,
  occupiedSlots,
  showOpenSpots,
  selectedId,
  onSelectContribution,
  onSelectOpenSlot,
}: {
  contributions: GlobalTreeContributionDTO[];
  matchingIds: Set<string> | null;
  occupiedSlots: Set<number>;
  showOpenSpots: boolean;
  selectedId: string | null;
  onSelectContribution: (c: GlobalTreeContributionDTO) => void;
  onSelectOpenSlot: (slotIndex: number) => void;
}) {
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const dragRef = useRef<{
    active: boolean;
    moved: boolean;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
  }>({ active: false, moved: false, startX: 0, startY: 0, originX: 0, originY: 0 });

  const openSlots = useMemo(() => {
    if (!showOpenSpots) return [];
    return GLOBAL_TREE_SLOTS.filter((s) => !occupiedSlots.has(s.index));
  }, [showOpenSpots, occupiedSlots]);

  function applyZoom(next: number) {
    const clamped = Math.max(1, Math.min(2.8, Number(next.toFixed(2))));
    setZoom(clamped);
    if (clamped === 1) {
      setPan({ x: 0, y: 0 });
    }
  }

  function handlePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if ((e.target as HTMLElement).closest("button")) return;
    if (zoom <= 1) return;
    dragRef.current = {
      active: true,
      moved: false,
      startX: e.clientX,
      startY: e.clientY,
      originX: pan.x,
      originY: pan.y,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  }

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
      dragRef.current.moved = true;
    }
    const maxPan = (zoom - 1) * 260;
    setPan({
      x: Math.max(-maxPan, Math.min(maxPan, dragRef.current.originX + dx)),
      y: Math.max(-maxPan, Math.min(maxPan, dragRef.current.originY + dy)),
    });
  }

  function handlePointerUp() {
    dragRef.current.active = false;
  }

  function handleWheel(e: React.WheelEvent<HTMLDivElement>) {
    if (!e.ctrlKey && !e.metaKey) return;
    e.preventDefault();
    applyZoom(zoom + (e.deltaY < 0 ? 0.25 : -0.25));
  }

  return (
    <div
      className="gt-stage"
      onWheel={handleWheel}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      style={{ cursor: zoom > 1 ? "grab" : "default" }}
    >
      {/* Distant sky stars */}
      <div className="gt-sky-stars" aria-hidden="true">
        {SKY_STARS.map((st) => (
          <span
            key={st.id}
            style={{
              left: `${st.left}%`,
              top: `${st.top}%`,
              width: `${st.size}px`,
              height: `${st.size}px`,
              animationDelay: `${st.delay}s`,
            }}
          />
        ))}
      </div>

      {/* Subtle snowfall */}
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
              background: "rgba(255, 250, 240, 0.85)",
              animationDelay: `${flake.delay}s`,
              animationDuration: `${flake.duration}s`,
            }}
          />
        ))}
      </div>

      {/* Zoom controls */}
      <div className="gt-zoom-controls" aria-label="Tree zoom controls">
        <button
          type="button"
          onClick={() => applyZoom(zoom + 0.35)}
          aria-label="Zoom in"
          title="Zoom in"
        >
          <ZoomIn size={16} />
        </button>
        <span className="gt-zoom-label">{Math.round(zoom * 100)}%</span>
        <button
          type="button"
          onClick={() => applyZoom(zoom - 0.35)}
          disabled={zoom <= 1}
          aria-label="Zoom out"
          title="Zoom out"
        >
          <ZoomOut size={16} />
        </button>
        <button
          type="button"
          onClick={() => applyZoom(1)}
          disabled={zoom === 1}
          aria-label="Reset zoom"
          title="Fit tree"
        >
          <Maximize2 size={15} />
        </button>
      </div>

      {zoom > 1 && (
        <div className="gt-pan-hint">Drag to explore · Scroll or click +/− to zoom</div>
      )}

      {/* Transformable giant tree canvas */}
      <div
        className="gt-canvas-wrap"
        style={{
          transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
          transition: dragRef.current.active ? "none" : "transform 0.25s ease",
        }}
      >
        {/* Ambient golden glow */}
        <div className="gt-ambient-glow" aria-hidden="true" />

        <svg
          className="tree-svg"
          viewBox="0 0 100 100"
          preserveAspectRatio="xMidYMid meet"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="gtFoliageUpper" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#2a684e" />
              <stop offset="100%" stopColor="#1b4d38" />
            </linearGradient>
            <linearGradient id="gtFoliageLower" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1c4c37" />
              <stop offset="100%" stopColor="#0f2f22" />
            </linearGradient>
          </defs>

          {/* Soft snowy hill under the tree */}
          <ellipse cx="50" cy="95" rx="46" ry="6.5" fill="rgba(232,240,244,0.16)" />
          <ellipse cx="50" cy="93.5" rx="39" ry="4" fill="rgba(0,0,0,0.38)" />

          {/* Trunk */}
          <rect x="44.8" y="81" width="10.4" height="12.5" rx="1.6" fill="#593a27" />

          {/* Five grand layered pine tiers */}
          <path
            d="M50 56 C38 66 21 75 9 83.5 Q50 89 91 83.5 C79 75 62 66 50 56 Z"
            fill="url(#gtFoliageLower)"
            stroke="#367a5c"
            strokeWidth="0.4"
          />
          <path
            d="M50 44 C39 54 24 63 14 72 Q50 77.5 86 72 C76 63 61 54 50 44 Z"
            fill="url(#gtFoliageLower)"
            stroke="#367a5c"
            strokeWidth="0.4"
          />
          <path
            d="M50 32 C41 42 29 50 20 59 Q50 64.5 80 59 C71 50 59 42 50 32 Z"
            fill="url(#gtFoliageUpper)"
            stroke="#3c8463"
            strokeWidth="0.4"
          />
          <path
            d="M50 21 C43 29 33 37 26 45 Q50 50 74 45 C67 37 57 29 50 21 Z"
            fill="url(#gtFoliageUpper)"
            stroke="#3c8463"
            strokeWidth="0.4"
          />
          <path
            d="M50 11 C45 18 39 25 34 32 Q50 36 66 32 C61 25 55 18 50 11 Z"
            fill="url(#gtFoliageUpper)"
            stroke="#4c9674"
            strokeWidth="0.4"
          />

          {/* Sweeping gilded garlands */}
          {[
            "M38 29 Q50 35 62 29",
            "M31 41 Q50 49 69 41",
            "M24 54 Q50 64 76 54",
            "M18 67 Q50 78 82 67",
            "M13 79 Q50 90 87 79",
          ].map((d, idx) => (
            <path
              key={idx}
              d={d}
              fill="none"
              stroke="#e3c279"
              strokeWidth="0.48"
              strokeDasharray="1.1 1.1"
              opacity="0.62"
            />
          ))}

          {/* Warm twinkling string lights */}
          {GLOBAL_LIGHTS.map((pt, i) => (
            <circle
              key={i}
              cx={pt.x}
              cy={pt.y}
              r={0.85}
              fill={pt.color}
              className="twinkle-bulb"
              style={{ animationDelay: `${(i * 0.21) % 3.2}s` }}
            />
          ))}

          {/* Grand Radiant Topper Star */}
          <g className="tree-topper-star">
            <circle cx="50" cy="9.5" r="7" fill="rgba(244,215,134,0.42)" />
            <path
              d="M50 2.2 L52.1 7.2 L57.5 7.6 L53.4 11.1 L54.6 16.4 L50 13.5 L45.4 16.4 L46.6 11.1 L42.5 7.6 L47.9 7.2 Z"
              fill="#f4d786"
              stroke="#fff8e3"
              strokeWidth="0.35"
            />
          </g>
        </svg>

        {/* Open claimable positions layer */}
        {showOpenSpots && (
          <div className="gt-slots-layer">
            {openSlots.map((slot) => (
              <button
                key={slot.index}
                type="button"
                className={`gt-open-slot ${slot.kind === "gift" ? "is-gift-slot" : ""}`}
                style={{ left: `${slot.x}%`, top: `${slot.y}%` }}
                onClick={() => onSelectOpenSlot(slot.index)}
                aria-label={`Add a wish at ${slot.kind} position ${slot.index + 1}`}
                title="Click to hang your wish here"
              />
            ))}
          </div>
        )}

        {/* Decorated community contributions layer */}
        <div className="gt-ornaments-layer">
          {contributions.map((c, idx) => {
            const isDimmed = matchingIds !== null && !matchingIds.has(c.id);
            const isSelected = selectedId === c.id;
            return (
              <button
                key={c.id}
                type="button"
                className={`gt-ornament-btn ${c.decorationType === "gift" ? "is-gift" : ""} ${isSelected ? "is-selected" : ""} ${isDimmed ? "is-dimmed" : ""} ${matchingIds !== null && !isDimmed ? "is-match" : ""}`}
                style={{
                  left: `${c.posX}%`,
                  top: `${c.posY}%`,
                  animationDelay: `${(idx * 0.29) % 4}s`,
                }}
                onClick={() => onSelectContribution(c)}
                aria-label={`${c.displayName}: ${c.message.slice(0, 60)}`}
                title={`${c.displayName} — click to read`}
              >
                <GlobalGlyph type={c.decorationType} color={c.decorationColor} />
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
