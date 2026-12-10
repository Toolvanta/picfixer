"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type SplitWandCompareProps = {
  beforeUrl: string;
  afterUrl: string;
  beforeLabel?: string;
  afterLabel?: string;
  sparkleKey?: number;
  width?: number;
  height?: number;
};

/**
 * Signature Photo Magic draggable "wand" divider (B11 & B12):
 * Keeps directional wipe non-mirrored even in RTL locales so photos never invert visually.
 */
export function SplitWandCompare({
  beforeUrl,
  afterUrl,
  beforeLabel = "Before",
  afterLabel = "After",
  sparkleKey = 0,
  width,
  height,
}: SplitWandCompareProps) {
  const [pos, setPos] = useState(50);
  const wrapRef = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);

  const movePointer = useCallback((clientX: number) => {
    const el = wrapRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return;
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setPos(Math.max(2, Math.min(98, Math.round(pct))));
  }, []);

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (dragging.current) movePointer(e.clientX);
    };
    const onUp = () => {
      dragging.current = false;
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
  }, [movePointer]);

  return (
    <div style={{ display: "grid", gap: "0.45rem" }} dir="ltr">
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          fontSize: "0.78rem",
          color: "var(--tk-muted)",
        }}
      >
        <span>{beforeLabel}</span>
        <span className="pf-num">Wand wipe: {pos}%</span>
        <span style={{ color: "var(--tk-accent-2)", fontWeight: 600 }}>{afterLabel}</span>
      </div>

      <div
        ref={wrapRef}
        className="pf-wand-wrap pf-checker"
        role="slider"
        tabIndex={0}
        aria-label="Before and after wand comparison slider"
        aria-valuemin={2}
        aria-valuemax={98}
        aria-valuenow={pos}
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft") setPos((p) => Math.max(2, p - 4));
          if (e.key === "ArrowRight") setPos((p) => Math.min(98, p + 4));
        }}
        onPointerDown={(e) => {
          dragging.current = true;
          movePointer(e.clientX);
        }}
        style={{
          width: "100%",
          maxHeight: "420px",
          aspectRatio: width && height ? `${width} / ${height}` : "4 / 3",
        }}
      >
        <img
          src={afterUrl}
          alt={afterLabel}
          draggable={false}
          style={{ width: "100%", height: "100%", objectFit: "contain", display: "block" }}
        />

        <div
          style={{
            position: "absolute",
            inset: 0,
            clipPath: `inset(0 ${100 - pos}% 0 0)`,
            pointerEvents: "none",
          }}
        >
          <img
            src={beforeUrl}
            alt={beforeLabel}
            draggable={false}
            style={{ width: "100%", height: "100%", objectFit: "contain", display: "block" }}
          />
        </div>

        <div className="pf-wand-handle" style={{ left: `${pos}%` }}>
          <div key={sparkleKey} className={`pf-wand-knob${sparkleKey > 0 ? " is-sparkle" : ""}`} aria-hidden="true">
            ✦
          </div>
        </div>
      </div>
    </div>
  );
}
