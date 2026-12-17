import { useMemo, type ReactNode } from "react";
import katex from "katex";
import "katex/dist/katex.min.css";
import { mathSegments } from "@/lib/study/math-tex";

/** Une formule LaTeX rendue comme sur papier. Repli texte brut si KaTeX échoue. */
export function MathTex({ tex, block = false }: { tex: string; block?: boolean }) {
  const html = useMemo(() => {
    try {
      return katex.renderToString(tex, { throwOnError: false, displayMode: block });
    } catch {
      return null;
    }
  }, [tex, block]);
  if (html === null) return <span>{tex}</span>;
  return (
    <span className="study-katex inline-block max-w-full overflow-x-auto align-middle" dangerouslySetInnerHTML={{ __html: html }} />
  );
}

/** Texte mêlé prose + maths : les fragments de maths sont rendus par KaTeX. */
export function MathText({ text, children }: { text: string; children?: ReactNode }) {
  const segments = useMemo(() => mathSegments(text), [text]);
  return (
    <>
      {segments.map((segment, index) =>
        segment.type === "text"
          ? <span key={index}>{segment.value}</span>
          : <MathTex key={index} tex={segment.latex} />,
      )}
      {children}
    </>
  );
}
