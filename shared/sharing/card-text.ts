/** Break a wish into lines of similar length, so no word is left alone at the end. */
export function balancedLines(measure: (text: string) => number, text: string, maxWidth: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);

  const wrap = (width: number): string[] => {
    const lines: string[] = [];
    let line = '';
    for (const word of words) {
      const next = line ? `${line} ${word}` : word;
      if (line && measure(next) > width) {
        lines.push(line);
        line = word;
      } else {
        line = next;
      }
    }
    if (line) lines.push(line);
    return lines;
  };

  const fewest = wrap(maxWidth).length;
  let low = maxWidth * 0.4;
  let high = maxWidth;
  for (let i = 0; i < 14; i += 1) {
    const middle = (low + high) / 2;
    const lines = wrap(middle);
    if (lines.length <= fewest && lines.every((line) => measure(line) <= maxWidth)) high = middle;
    else low = middle;
  }
  return wrap(high);
}
