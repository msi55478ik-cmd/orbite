/**
 * Prepares one bundled mascot SVG for inline rendering: the embedded style
 * block moves to mascot-anime.css, face parts become data-part hooks, and the
 * gradient and clip ids take the instance suffix so several mascots, or the
 * same mascot twice, never share a definition.
 */
export function prepareMascotSvg(raw: string, uid: string): string {
  const suffix = uid.replace(/[^a-zA-Z0-9]/g, "") || "0";
  const viewBox = raw.match(/viewBox="([^"]+)"/)?.[1] ?? "-15 -63 258.541 306.541";
  let svg = raw
    .replace(/<style>[\s\S]*?<\/style>/, "")
    .replace(/<title>[\s\S]*?<\/title>/, "")
    .replace(/<desc>[\s\S]*?<\/desc>/, "");
  svg = svg.replace(/ id="(?![a-z]+-(?:grad|clip)")([^"]+)"/g, ' data-part="$1"');
  svg = svg.replace(/id="[a-z]+-(grad|clip)"/g, `id="ma-${suffix}-$1"`);
  svg = svg.replace(/url\(#[a-z]+-(grad|clip)\)/g, `url(#ma-${suffix}-$1)`);
  svg = svg.replace(
    /<svg[^>]*>/,
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" width="100%" height="100%" aria-hidden="true" focusable="false">`,
  );
  return svg;
}
