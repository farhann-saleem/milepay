// Fuzzy match score (0..1) used to rank pages in the Ask palette. This is the "command-score"
// algorithm cal.com bundles: matches at word starts beat matches mid-word, contiguous runs beat
// gaps, and case-exact matches win ties.
const WORD_GAP = /[\\/\-_+.# \t"@[({&]/;
const WORD_GAPS = /[\\/\-_+.# \t"@[({&]/g;

function score(
  text: string,
  query: string,
  lowerText: string,
  lowerQuery: string,
  textIndex: number,
  queryIndex: number,
): number {
  if (queryIndex === query.length) return textIndex === text.length ? 1 : 0.99;
  const char = lowerQuery.charAt(queryIndex);
  let best = 0;
  let at = lowerText.indexOf(char, textIndex);
  while (at >= 0) {
    let s = score(text, query, lowerText, lowerQuery, at + 1, queryIndex + 1);
    if (s > best) {
      if (at === textIndex) {
        s *= 1;
      } else if (WORD_GAP.test(text.charAt(at - 1))) {
        s *= 0.9;
        const gaps = text.slice(textIndex, at - 1).match(WORD_GAPS);
        if (gaps && textIndex > 0) s *= Math.pow(0.999, gaps.length);
      } else {
        s *= WORD_GAP.test(text.slice(textIndex, at - 1)) ? 0 : 0.3;
        if (textIndex > 0) s *= Math.pow(0.999, at - textIndex);
      }
      if (text.charAt(at) !== query.charAt(queryIndex)) s *= 0.9999;
    }
    // Allow a transposed pair of characters, at a heavy discount.
    if (
      s < 0.1 &&
      lowerText.charAt(at - 1) === lowerQuery.charAt(queryIndex + 1) &&
      lowerText.charAt(at - 1) !== lowerQuery.charAt(queryIndex)
    ) {
      const swapped = score(text, query, lowerText, lowerQuery, at + 1, queryIndex + 2);
      if (0.1 * swapped > s) s = 0.1 * swapped;
    }
    if (s > best) best = s;
    at = lowerText.indexOf(char, at + 1);
  }
  return best;
}

export function commandScore(text: string, query: string) {
  return score(text, query, text.toLowerCase(), query.toLowerCase(), 0, 0);
}
