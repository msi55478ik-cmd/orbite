import { memo, useEffect, useId, useMemo, useRef, useState, type ReactElement } from "react";

import { tapHaptic } from "@/lib/haptics";

import { MASCOTS, mascotTapLabelFr, type MascotId, type MascotState } from "./mascots";
import { prepareMascotSvg } from "./svg";
import "./mascot-anime.css";

import astraSvg from "./assets/astra.svg?raw";
import jojoSvg from "./assets/jojo.svg?raw";
import julesSvg from "./assets/jules.svg?raw";
import marinerSvg from "./assets/mariner.svg?raw";
import opalSvg from "./assets/opal.svg?raw";
import stitchSvg from "./assets/stitch.svg?raw";
import toddSvg from "./assets/todd.svg?raw";
import whiskSvg from "./assets/whisk.svg?raw";

const RAW_SVG = {
  jules: julesSvg,
  mariner: marinerSvg,
  astra: astraSvg,
  opal: opalSvg,
  stitch: stitchSvg,
  whisk: whiskSvg,
  todd: toddSvg,
  jojo: jojoSvg,
} as const satisfies Record<MascotId, string>;

const TAP_MS = 650;

export interface MascotAnimeProps {
  mascot: MascotId;
  state?: MascotState;
  /** Frame width in px; the frame height follows MASCOT_ASPECT, the body sits at its foot. */
  size?: number;
  /** French accessible name; left out, the mascot is decorative and hidden from assistive tech. */
  label?: string;
  /** Makes the mascot a button: a tap plays the tap bounce, then the current state resumes. */
  onTap?: () => void;
  className?: string;
}

export const MascotAnime = memo(function MascotAnime({
  mascot,
  state = "idle",
  size = 120,
  label,
  onTap,
  className,
}: MascotAnimeProps) {
  const uid = useId();
  const [tapping, setTapping] = useState(false);
  const [tapKey, setTapKey] = useState(0);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const html = useMemo(() => prepareMascotSvg(RAW_SVG[mascot], uid), [mascot, uid]);
  const shown: MascotState = tapping ? "tap" : state;
  const classes = `mascot-anime etat-${shown}${className ? ` ${className}` : ""}`;
  const orbital = orbitalLayers(mascot, uid);
  // The markup is a bundled asset from ./assets, never user input.
  const inner = (
    <>
      {orbital.back}
      <span
        key={tapKey}
        className="mascot-anime-inner"
        dangerouslySetInnerHTML={{ __html: html }}
      />
      {orbital.front}
    </>
  );

  if (onTap) {
    return (
      <button
        type="button"
        className={`${classes} mascot-anime-button`}
        style={{ width: size }}
        aria-label={label ?? mascotTapLabelFr(mascot)}
        data-mascot-anime={mascot}
        data-mascot-state={shown}
        onClick={() => {
          tapHaptic(6);
          setTapping(true);
          setTapKey((key) => key + 1);
          window.clearTimeout(timer.current);
          timer.current = window.setTimeout(() => setTapping(false), TAP_MS);
          onTap();
        }}
      >
        {inner}
      </button>
    );
  }

  return (
    <span
      className={classes}
      style={{ width: size }}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      data-mascot-anime={mascot}
      data-mascot-state={shown}
    >
      {inner}
    </span>
  );
});

/**
 * Orbite dressing (17/12/2026): Jules wears a planet ring, the seven other
 * agents are moons with a dotted orbit and a travelling satellite. Two layers
 * sandwich the body so the ring and the satellite pass behind it at the top
 * of the orbit and in front at the bottom. Motion lives in mascot-anime.css,
 * keyed by the etat-* class; reduced motion parks everything.
 */
function orbitalLayers(mascot: MascotId, uid: string): { back: ReactElement; front: ReactElement } {
  const color = MASCOTS[mascot].color;
  const suffix = uid.replace(/[^a-zA-Z0-9]/g, "") || "0";
  const cx = 114;
  const cy = 128;
  const rx = 122;
  const ry = 31;
  const planet = mascot === "jules";
  const layer = (half: "back" | "front") => (
    <svg
      className={`orbite-layer orbite-${half}`}
      viewBox="-15 -63 258.541 306.541"
      width="100%"
      height="100%"
      aria-hidden="true"
      focusable="false"
      style={{ color }}
    >
      <defs>
        <clipPath id={`orbite-${suffix}-${half}`}>
          <rect x="-15" y={half === "back" ? -63 : cy} width="258.541" height={half === "back" ? cy + 63 : 306.541 - cy - 63} />
        </clipPath>
      </defs>
      <g className="orbite-system" clipPath={`url(#orbite-${suffix}-${half})`}>
        <g transform={`rotate(-13 ${cx} ${cy})`}>
          {planet ? (
            <>
              <ellipse className="orbite-ring" cx={cx} cy={cy} rx={rx} ry={ry} fill="none" stroke="currentColor" strokeWidth="11" />
              <ellipse cx={cx} cy={cy + 2} rx={rx} ry={ry} fill="none" stroke="#ffffff" strokeOpacity="0.35" strokeWidth="3" />
              <ellipse cx={cx} cy={cy} rx={rx + 9} ry={ry + 3} fill="none" stroke="currentColor" strokeOpacity="0.4" strokeWidth="2" />
            </>
          ) : (
            <ellipse className="orbite-orbit" cx={cx} cy={cy} rx={rx} ry={ry} fill="none" stroke="currentColor" strokeWidth="2.5" strokeDasharray="0.1 8" strokeLinecap="round" />
          )}
          <g transform={`translate(${cx} ${cy}) scale(1 ${ry / rx})`}>
            <g className="orbite-spin">
              <g transform={`translate(${rx} 0) scale(1 ${rx / ry})`}>
                <circle className="orbite-moon" r={planet ? 7 : 8.5} fill={planet ? "#e8eef7" : "currentColor"} />
                <circle r="3" cx="-2.5" cy="-2.5" fill="#ffffff" fillOpacity="0.5" />
              </g>
            </g>
          </g>
        </g>
        {half === "front" && !planet ? (
          <>
            <circle cx="86" cy="176" r="10" fill="#000000" fillOpacity="0.1" />
            <circle cx="146" cy="196" r="7" fill="#000000" fillOpacity="0.08" />
          </>
        ) : null}
        {half === "front" ? (
          <g className="orbite-stars" fill="currentColor">
            <path className="orbite-star orbite-star-1" d="M28 -28 l3.2 8.4 8.4 3.2 -8.4 3.2 -3.2 8.4 -3.2 -8.4 -8.4 -3.2 8.4 -3.2 z" />
            <path className="orbite-star orbite-star-2" d="M204 -44 l2.6 6.8 6.8 2.6 -6.8 2.6 -2.6 6.8 -2.6 -6.8 -6.8 -2.6 6.8 -2.6 z" />
            <path className="orbite-star orbite-star-3" d="M222 44 l2.2 5.8 5.8 2.2 -5.8 2.2 -2.2 5.8 -2.2 -5.8 -5.8 -2.2 5.8 -2.2 z" />
          </g>
        ) : null}
      </g>
    </svg>
  );
  return { back: layer("back"), front: layer("front") };
}
