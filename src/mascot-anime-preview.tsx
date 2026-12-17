import { StrictMode, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";

import { MascotAnime } from "@/components/mascot-anime/MascotAnime";
import {
  MASCOTS,
  MASCOT_IDS,
  MASCOT_STATES,
  mascotLabelFr,
  type MascotState,
} from "@/components/mascot-anime/mascots";
import "./mascot-anime-preview.css";

const params = new URLSearchParams(location.search);
const skin = params.get("skin") === "midnight" ? "midnight" : "daylight";
document.documentElement.dataset.skin = skin;

const etatParam = params.get("etat") ?? "idle";
const ensemble = etatParam === "ensemble";
const etat: MascotState = (MASCOT_STATES as readonly string[]).includes(etatParam)
  ? (etatParam as MascotState)
  : "idle";

const STATE_TITLES = {
  idle: "Repos",
  tap: "Tap",
  celebrate: "Célébration",
  think: "Réflexion",
  sleep: "Sommeil",
  alert: "Alerte",
} as const satisfies Record<MascotState, string>;

function Preview() {
  const [ready, setReady] = useState(false);
  const [taps, setTaps] = useState(0);
  useEffect(() => setReady(true), []);

  return (
    <main className="preview" data-preview-ready={ready ? "true" : undefined}>
      <header>
        <h1>{ensemble ? "Les 8 mascottes × 5 états" : `Mascottes animées — ${STATE_TITLES[etat]}`}</h1>
        <p className="sub">
          {skin === "midnight" ? "Midnight (sombre)" : "Daylight (clair)"} · 360×800 ·{" "}
          {ensemble ? "50 px" : "86 px · Jules touchable"}
        </p>
      </header>

      {ensemble ? (
        <div className="ensemble">
          <div className="ensemble-row head">
            <span />
            {MASCOT_STATES.map((state) => (
              <span key={state} className="col-name">
                {STATE_TITLES[state]}
              </span>
            ))}
          </div>
          {MASCOT_IDS.map((id) => (
            <div key={id} className="ensemble-row">
              <span className="row-name">{MASCOTS[id].name}</span>
              {MASCOT_STATES.map((state) => (
                <span key={state} className="ensemble-cell">
                  <MascotAnime mascot={id} state={state} size={50} label={mascotLabelFr(id, state)} />
                </span>
              ))}
            </div>
          ))}
        </div>
      ) : (
        <div className="grid-etat">
          {MASCOT_IDS.map((id) => (
            <div key={id} className="cell">
              {id === "jules" ? (
                <MascotAnime
                  mascot={id}
                  state={etat}
                  size={86}
                  onTap={() => setTaps((count) => count + 1)}
                />
              ) : (
                <MascotAnime mascot={id} state={etat} size={86} label={mascotLabelFr(id, etat)} />
              )}
              <span className="name">
                {MASCOTS[id].name} <span className="hex">{MASCOTS[id].color}</span>
              </span>
              <span className="meta">{MASCOTS[id].role}</span>
            </div>
          ))}
        </div>
      )}

      <footer>
        {ensemble
          ? "Repos · Tap · Célébration · Réflexion · Sommeil — mouvement réduit : poses figées par état."
          : `Jules touché ${taps} fois — rebond de 0,6 s puis l'état courant reprend.`}
      </footer>
    </main>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Preview />
  </StrictMode>,
);
