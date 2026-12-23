/**
 * plainMarkup.ts
 *
 * RichText markup as plain text, for the canvas and for accessible names and descriptions.
 */

const superscripts: Record<string, string> = { "2": "²", "3": "³" };

/**
 * <sup>2</sup> becomes ², a longer power becomes ^(…), innermost first so
 * e<sup>−r<sup>2</sup></sup> reads e^(−r²); other tags are dropped. Only for formulas: an
 * integral's limits are not powers, so describe an integral with spokenIntegral.ts instead.
 */
export function plainMarkup(markup: string): string {
  let text = markup;
  for (let previous = ""; previous !== text; ) {
    previous = text;
    text = text.replace(/<sup>([^<]*)<\/sup>/g, (_, power: string) => superscripts[power] ?? `^(${power})`);
  }
  return text.replace(/<[^>]+>/g, "");
}
