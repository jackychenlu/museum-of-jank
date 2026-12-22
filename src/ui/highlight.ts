const KEYWORDS = new Set(('export function const let var return if else for while of in new class private readonly constructor number boolean void this true false null ' +
  'public static float int double bool using sealed string ref get set func extends and or not elif float static').split(' '));
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Just enough colour to read a twenty-line snippet. */
export function highlight(code: string, gd: boolean): string {
  const comment = gd ? '#[^\\n]*' : '\\/\\*[\\s\\S]*?\\*\\/|\\/\\/[^\\n]*';
  const re = new RegExp(`(${comment})|("[^"\\n]*"|'[^'\\n]*')|(\\b\\d[\\d.]*f?\\b)|([A-Za-z_]\\w*)`, 'g');
  let out = '';
  let last = 0;
  for (const m of code.matchAll(re)) {
    out += esc(code.slice(last, m.index));
    const s = esc(m[0]);
    out += m[1] ? `<i>${s}</i>` : m[2] || m[3] ? `<b>${s}</b>` : KEYWORDS.has(m[0]) ? `<em>${s}</em>` : s;
    last = m.index + m[0].length;
  }
  return out + esc(code.slice(last));
}
