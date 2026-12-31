/** Spreadsheets run cells that start with these signs as formulas, so visitor text gets a harmless quote in front. */
const FORMULA = /^[=+\-@\t\r]/;

export function toCsv(titles: readonly string[], rows: readonly (readonly (string | number)[])[]): string {
  const cell = (value: string | number): string => {
    const text = typeof value === 'string' && FORMULA.test(value) ? `'${value}` : String(value);
    return `"${text.replaceAll('"', '""')}"`;
  };
  return [titles, ...rows].map((row) => row.map(cell).join(',')).join('\r\n');
}

export function download(name: string, csv: string): void {
  // The mark at the start tells Excel that the file contains letters from every language.
  const url = URL.createObjectURL(new Blob(['\ufeff', csv], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
