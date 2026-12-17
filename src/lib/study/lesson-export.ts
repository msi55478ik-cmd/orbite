// Offline lesson export — one self-contained HTML file, no script, no
// external request. Pattern from DeepTutor `core/deeptutor/book/export.py`
// (Apache 2.0, HKUDS): every block gets a text projection, labels follow
// the document language, and the export ends in a Sources section naming
// the chapter the content comes from; visual blocks degrade to their
// description plus a pointer instead of being dropped silently. The
// single-file shape follows OpenMAIC
// `lib/export/standalone-html` (MIT): everything embedded, the file
// opens on its own. Content is the locked programme chapter behind a
// lesson card — nothing is generated. Port from the algorithms, zero
// lines copied.
import type { Chapter } from "./programme";

export interface LessonExportLabels {
  points: string;
  formulas: string;
  lesson: string;
  verify: string;
  answer: string;
  sources: string;
  kicker: string;
}

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

/** A chapter's lesson card as one standalone HTML document. */
export function buildLessonHtml(chapter: Chapter, labels: LessonExportLabels, subjectLabel: string): string {
  const quiz = chapter.quiz[0];
  const lines: string[] = [
    "<!DOCTYPE html>",
    '<html lang="fr">',
    "<head>",
    '<meta charset="utf-8">',
    `<title>${escapeHtml(chapter.title)}</title>`,
    "<style>body{font-family:system-ui,sans-serif;max-width:640px;margin:0 auto;padding:24px 16px;color:#111;line-height:1.5}h1{font-size:22px}h2{font-size:16px;margin-top:24px}li{margin:4px 0}.kicker{color:#555;font-size:13px}.sources{margin-top:32px;border-top:1px solid #ccc;padding-top:12px;color:#555;font-size:13px}</style>",
    "</head>",
    "<body>",
    `<p class="kicker">${escapeHtml(labels.kicker.replace("{subject}", subjectLabel).replace("{number}", String(chapter.number)))}</p>`,
    `<h1>${escapeHtml(chapter.title)}</h1>`,
    `<p>${escapeHtml(chapter.summary)}</p>`,
    `<h2>${escapeHtml(labels.points)}</h2>`,
    "<ul>",
    ...chapter.keyPoints.slice(0, 3).map((point) => `  <li>${escapeHtml(point)}</li>`),
    "</ul>",
  ];
  if (chapter.formulas?.length) {
    lines.push(`<h2>${escapeHtml(labels.formulas)}</h2>`, "<ul>");
    for (const formula of chapter.formulas) lines.push(`  <li>${escapeHtml(formula)}</li>`);
    lines.push("</ul>");
  }
  if (chapter.lesson.trim()) {
    lines.push(`<h2>${escapeHtml(labels.lesson)}</h2>`);
    for (const paragraph of chapter.lesson.split("\n\n")) {
      if (paragraph.trim()) lines.push(`<p>${escapeHtml(paragraph.trim())}</p>`);
    }
  }
  if (quiz) {
    lines.push(`<h2>${escapeHtml(labels.verify)}</h2>`, `<p>${escapeHtml(quiz.question)}</p>`, "<ol type=\"A\">");
    for (const choice of quiz.choices) lines.push(`  <li>${escapeHtml(choice)}</li>`);
    lines.push(
      "</ol>",
      `<p><strong>${escapeHtml(labels.answer)} :</strong> ${escapeHtml(quiz.choices[quiz.answer]!)} — ${escapeHtml(quiz.explanation)}</p>`,
    );
  }
  lines.push(
    `<p class="sources">${escapeHtml(labels.sources)} : Programme Terminale D — ${escapeHtml(chapter.title)} (${escapeHtml(chapter.id)}).</p>`,
    "</body>",
    "</html>",
  );
  return `${lines.join("\n")}\n`;
}
