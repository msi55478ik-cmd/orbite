// A2UI (Agent-to-User Interface, spec v1.0, a2ui.org, Apache-2.0) — sous-ensemble
// local du protocole : l'agent exprime l'UI en données JSON, jamais en code.
// Messages : createSurface, updateComponents, updateDataModel, deleteSurface.
// Le renderer (A2UISurface.tsx) n'implémente que le catalogue de base listé
// dans SUPPORTED_TYPES ; tout autre type est refusé à la validation, jamais
// rendu. Le renderer Android tiers lmee/A2UI-Android parle v0.10, pas v1.0.
export const A2UI_CATALOG_ID = "https://a2ui.org/specification/v1_0/catalogs/basic/catalog.json";

export type A2UIComponent =
  | { id: string; type: "Text"; text: string; bind?: string; role?: "title" | "body" | "hint" }
  | { id: string; type: "Card"; children: string[] }
  | { id: string; type: "Column"; children: string[] }
  | { id: string; type: "Row"; children: string[] }
  | { id: string; type: "Divider" }
  | { id: string; type: "TextField"; label: string; path: string; inputMode?: "decimal" | "text" }
  | { id: string; type: "ChoicePicker"; path: string; options: { value: string; label: string }[] }
  | { id: string; type: "Button"; label: string; action: string; variant?: "primary" | "secondary" };

export const SUPPORTED_TYPES = ["Text", "Card", "Column", "Row", "Divider", "TextField", "ChoicePicker", "Button"] as const;

export const A2UI_ACTIONS = ["check", "hint", "close", "next"] as const;
export type A2UIAction = (typeof A2UI_ACTIONS)[number];

export interface A2UISurface {
  surfaceId: string;
  catalogId: string;
  components: A2UIComponent[];
  dataModel: Record<string, string>;
}

export type A2UIMessage =
  | { createSurface: { surfaceId: string; catalogId: string } }
  | { updateComponents: { surfaceId: string; components: A2UIComponent[] } }
  | { updateDataModel: { surfaceId: string; path: string; value: string } }
  | { deleteSurface: { surfaceId: string } };

export interface A2UIState {
  surface: A2UISurface | null;
}

/** Erreurs de validation d'une surface : type inconnu, id en double, enfant
 * introuvable, chemin de données absent, action inconnue. */
export function validateSurface(surface: A2UISurface): string[] {
  const problems: string[] = [];
  const ids = new Set<string>();
  for (const component of surface.components) {
    if (!SUPPORTED_TYPES.includes(component.type as (typeof SUPPORTED_TYPES)[number])) {
      problems.push(`unknown component type ${component.type}`);
    }
    if (ids.has(component.id)) problems.push(`duplicate id ${component.id}`);
    ids.add(component.id);
  }
  const byId = new Map(surface.components.map((component) => [component.id, component]));
  for (const component of surface.components) {
    if (component.type === "Card" || component.type === "Column" || component.type === "Row") {
      for (const child of component.children) {
        if (!byId.has(child)) problems.push(`missing child ${child}`);
      }
    }
    if (component.type === "TextField" || component.type === "ChoicePicker") {
      if (!Object.hasOwn(surface.dataModel, component.path)) problems.push(`missing data path ${component.path}`);
    }
    if (component.type === "Text" && component.bind !== undefined && !Object.hasOwn(surface.dataModel, component.bind)) {
      problems.push(`missing data path ${component.bind}`);
    }
    if (component.type === "Button" && !(A2UI_ACTIONS as readonly string[]).includes(component.action)) {
      problems.push(`unknown action ${component.action}`);
    }
  }
  return problems;
}

export function applyA2UIMessage(state: A2UIState, message: A2UIMessage): A2UIState {
  if ("createSurface" in message) {
    return { surface: { surfaceId: message.createSurface.surfaceId, catalogId: message.createSurface.catalogId, components: [], dataModel: {} } };
  }
  if ("deleteSurface" in message) return { surface: null };
  if (!state.surface) return state;
  if ("updateComponents" in message) {
    if (message.updateComponents.surfaceId !== state.surface.surfaceId) return state;
    return { surface: { ...state.surface, components: message.updateComponents.components } };
  }
  if (message.updateDataModel.surfaceId !== state.surface.surfaceId) return state;
  return { surface: { ...state.surface, dataModel: { ...state.surface.dataModel, [message.updateDataModel.path]: message.updateDataModel.value } } };
}

export interface CustomExercise {
  id: string;
  statement: string;
  answer: number;
  hints: string[];
  why: string;
}

export interface CustomExerciseLabels {
  title: string;
  answer: string;
  check: string;
  hint: string;
  close: string;
}

// Exercices générés déterministes, valeurs vérifiées par le calcul :
// f(x) = x³ − 2x → f'(2) = 3×4 − 2 = 10 ; f(x) = x³ − 4x → f'(2) = 12 − 4 = 8 ;
// u_0 = 5, r = 4 → u_10 = 5 + 10×4 = 45.
const CUSTOM_EXERCISES: CustomExercise[] = [
  {
    id: "a2ui-deriv-a",
    statement: "Soit f(x) = x³ − 2x. Calcule f'(2).",
    answer: 10,
    hints: ["Dérive terme à terme : la dérivée de x³ est 3x².", "Remplace x par 2 dans f'(x)."],
    why: "f'(x) = 3x² − 2, donc f'(2) = 3 × 4 − 2 = 10.",
  },
  {
    id: "a2ui-deriv-b",
    statement: "Soit f(x) = x³ − 4x. Calcule f'(2).",
    answer: 8,
    hints: ["Dérive terme à terme : la dérivée de x³ est 3x².", "Remplace x par 2 dans f'(x)."],
    why: "f'(x) = 3x² − 4, donc f'(2) = 3 × 4 − 4 = 8.",
  },
  {
    id: "a2ui-arith",
    statement: "Une suite arithmétique a pour premier terme u_0 = 5 et pour raison r = 4. Calcule u_10.",
    answer: 45,
    hints: ["Pour une suite arithmétique, u_n = u_0 + n × r.", "Remplace n par 10."],
    why: "u_10 = 5 + 10 × 4 = 45.",
  },
];

export const CUSTOM_EXERCISE_COUNT = CUSTOM_EXERCISES.length;

/** Le tuteur émet l'exercice comme une surface A2UI (données JSON). */
export function buildCustomExerciseSurface(index: number, labels: CustomExerciseLabels): { surface: A2UISurface; exercise: CustomExercise } {
  const exercise = CUSTOM_EXERCISES[index % CUSTOM_EXERCISES.length]!;
  const surface: A2UISurface = {
    surfaceId: `study-custom-${exercise.id}`,
    catalogId: A2UI_CATALOG_ID,
    components: [
      { id: "root", type: "Column", children: ["title", "statement", "answer", "feedback", "hint-text", "actions"] },
      { id: "title", type: "Text", text: labels.title, role: "title" },
      { id: "statement", type: "Text", text: exercise.statement, role: "body" },
      { id: "answer", type: "TextField", label: labels.answer, path: "answer", inputMode: "decimal" },
      { id: "feedback", type: "Text", text: "", bind: "feedback", role: "body" },
      { id: "hint-text", type: "Text", text: "", bind: "hint", role: "hint" },
      { id: "actions", type: "Row", children: ["check", "hint-btn", "close"] },
      { id: "check", type: "Button", label: labels.check, action: "check", variant: "primary" },
      { id: "hint-btn", type: "Button", label: labels.hint, action: "hint" },
      { id: "close", type: "Button", label: labels.close, action: "close" },
    ],
    dataModel: { answer: "", feedback: "", hint: "" },
  };
  return { surface, exercise };
}

/** Compare une réponse saisie (virgule décimale acceptée) à la réponse exacte. */
export function gradeNumeric(input: string, answer: number): boolean {
  const value = Number(input.replace(",", ".").trim());
  return Number.isFinite(value) && Math.abs(value - answer) < 0.001;
}
