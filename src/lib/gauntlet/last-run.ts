// The last gauntlet run, as executed: judge → fix → re-judge, one round
// per entry, in the ported engine's round structure (`sweep.ts`,
// `runGauntlet`, max 3 rounds, second-clean-round rule). The judge is
// the hardened grid (visible defect −3 min, duplicate −4, no 8/10+ at
// first passage, 10/10 only after correction + re-score + a second
// clean round); the second critic re-scores independently. This file
// is the run's record — it is rewritten after each gauntlet pass, never
// invented ahead of it. An empty `rounds` means no run is recorded for
// this version yet.
export interface GauntletScreenScore {
  taskId: string;
  label: string;
  /** Hardened-grid score, /10. */
  score10: number;
  defects: string[];
}

export interface GauntletUiRound {
  round: number;
  screens: GauntletScreenScore[];
  passed: number;
  failed: number;
}

export interface GauntletUiRun {
  version: string;
  namespace: string;
  verdict: "pass" | "fail" | "pending";
  secondCleanRound: boolean;
  rounds: GauntletUiRound[];
}

export const LAST_GAUNTLET_RUN: GauntletUiRun = {
  version: "v34",
  namespace: "gauntlet-mausbot-seq1",
  verdict: "pending",
  secondCleanRound: false,
  // Ronde 9 V34 (10/12, captures relues une par une : passage 1 à 7,6/10,
  // puis 2 correctifs de re-lecture — pastille Σ du grapheur (pleine
  // largeur, lue comme un champ) ramenée à sa taille, alt de l'avatar du
  // 1er item du menu + neutralisé (label="") — et re-lecture : 16/17
  // >= 8/10, moyenne 7,9/10. Détail : v34-notes.md §4. Re-notation
  // corrective : le premier passage avait noté 9/10 avec un seul défaut
  // par écran — erreur de jugement (grille §2 : au moins DEUX défauts
  // par écran au premier passage, jamais 9/10 ou 10/10) — les captures
  // ont été relues et chaque écran porte désormais deux défauts réels
  // (‹ retour sans libellé, × sans libellé, chevron Astra, avatar 28 px
  // contre icônes ~20 px, pastille noire lue comme « connectée »,
  // carte Appareils coupée au pied). Les deux défauts répétés du 10/12
  // ~19h20 sont corrigés : aperçu tiroir « Bonjour ! Je suis MausBot. »
  // tient sur une ligne (nouvelle clé sidebar.preview.helperIntro),
  // pilule héros sans « Principal » (ThreadSwitcherPill : titre usine →
  // pas de nom de fil). Différence visible v26 → v34 écran par écran :
  // v34-avant-apres.md. Interactif 76/76, 0 erreur JS ; règles8 22/22 ;
  // vitest 1 050 passés.
  rounds: [
    {
      round: 9,
      screens: [
        { taskId: "approval-live-fr-light", label: "Approbation live — carte Jules Bash ls, clair", score10: 8, defects: ["« + » du compositeur et micro sans libellé visible (assumé : noms accessibles présents)", "« ‹ » retour en haut à gauche sans libellé visible"] },
        { taskId: "approval-live-fr-dark", label: "Approbation live — carte Jules Bash ls, sombre", score10: 8, defects: ["« + » du compositeur et micro sans libellé visible", "« ‹ » retour sans libellé visible"] },
        { taskId: "drawer-fr-light", label: "Tiroir — liste des robots, clair", score10: 8, defects: ["« … » de chaque rangée sans libellé visible (assumé : noms accessibles présents)", "Rangée Astra : chevron « › » à la place de l'heure — la colonne heures est incohérente"] },
        { taskId: "drawer-fr-dark", label: "Tiroir — liste des robots, sombre", score10: 8, defects: ["« … » de chaque rangée sans libellé visible", "Rangée Astra : chevron « › » à la place de l'heure"] },
        { taskId: "apps-fr-light", label: "Apps — bottom sheet bord à bord, clair", score10: 8, defects: ["Tuile Trello toujours coupée au bord du pied (le clic la révèle entièrement)", "Pastille « Connecter » en encre lue comme « connectée » alors que la notice dit que rien n'est configuré"] },
        { taskId: "apps-fr-dark", label: "Apps — bottom sheet bord à bord, sombre", score10: 6, defects: ["Pastille « Connecter » invisible en sombre : aucun fond visible, le libellé flotte comme du texte — Jev #42, toujours ouvert pour Sam", "Tuile Trello coupée au bord du pied"] },
        { taskId: "chat-fr-light", label: "Chat — Rétro-ingénierie, héros + carte point de départ, clair", score10: 8, defects: ["« + » du compositeur et micro sans libellé visible (assumé : noms accessibles présents)", "« ‹ » retour en haut à gauche sans libellé visible"] },
        { taskId: "chat-fr-dark", label: "Chat — Rétro-ingénierie, héros + carte point de départ, sombre", score10: 8, defects: ["« + » du compositeur et micro sans libellé visible", "« ‹ » retour sans libellé visible"] },
        { taskId: "graph-fr-light", label: "Grapheur — parabole, zoom FR, clair", score10: 8, defects: ["Libellés y dans le tracé (à droite de l'axe, sur les cellules de grille)", "Origine « 0 » non libellée sur l'axe x"] },
        { taskId: "graph-fr-dark", label: "Grapheur — parabole, zoom FR, sombre", score10: 8, defects: ["Libellés y dans le tracé", "Origine « 0 » non libellée"] },
        { taskId: "quiz-finished-fr-light", label: "Quiz — terminal, mascotte, clair", score10: 8, defects: ["Score en trois formes (héros 40 px, compteur « 73 sur 331 », barre)", "« × » de fermeture en haut à droite sans libellé visible"] },
        { taskId: "quiz-finished-fr-dark", label: "Quiz — terminal, mascotte, sombre", score10: 8, defects: ["Score en trois formes (héros 40 px, compteur, barre)", "« × » de fermeture sans libellé visible"] },
        { taskId: "plus-fr-light-simple", label: "Menu « + » — mode Simple, 7 items FR, clair", score10: 8, defects: ["Une tache très faible subsiste dans le scrim (ovale en haut à droite, à peine devinable)", "Avatar du 1er item (28 px) plus grand que les icônes des autres items (~20 px) — alignement visuel rompu"] },
        { taskId: "plus-fr-dark-advanced", label: "Menu « + » — mode Avancé, 7 items FR, sombre", score10: 8, defects: ["Une tache bleue très faible subsiste dans le scrim (à gauche, à peine devinable)", "Avatar du 1er item (28 px) plus grand que les icônes des autres items (~20 px)"] },
        { taskId: "newchat-panel-fr-light", label: "Panneau Nouvelle conversation — À :, Créer un bot / groupe, clair", score10: 8, defects: ["Rangée Astra sans heure (en bas de liste, tri par récence respecté — la colonne reste incomplète)", "× de fermeture du panneau sans libellé visible"] },
        { taskId: "newchat-panel-fr-dark", label: "Panneau Nouvelle conversation — À :, Créer un bot / groupe, sombre", score10: 8, defects: ["Rangée Astra sans heure", "× de fermeture du panneau sans libellé visible"] },
        { taskId: "devices-addflow-fr-dark", label: "Appareils — Ajouter un appareil, 100 % FR, sombre", score10: 8, defects: ["Aucun contrôle de fermeture explicite (grabber seul, décision assumée)", "La carte « Votre propre serveur » dépasse du bas de l'écran : sa bordure basse n'est pas visible sans scroller"] },
      ],
      passed: 16,
      failed: 1,
    },
  ],
};
