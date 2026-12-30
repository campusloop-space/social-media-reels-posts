// The texts of the bibles, the scripts and the playbook. They are Markdown, and only the parts used there are known. It makes elements, never HTML.
import { h } from './dom.js';

/** `**bold**` and `*marked*` words in a line. */
export const rich = (text) => String(text ?? '').split(/(\*\*[^*]+\*\*|\*[^*\s][^*]*\*)/).filter(Boolean)
  .map((part) => (/^\*\*.+\*\*$/s.test(part) ? h('strong', {}, part.slice(2, -2)) : /^\*.+\*$/s.test(part) ? h('em', {}, part.slice(1, -1)) : part));

/** A line that starts with its subject, such as "Wants: 75". */
export function labelled(text) {
  const found = text.match(/^\*?([A-Z][A-Za-z ]{2,24}?)(?::\*?|\*)\s+(.+)$/s);
  return found ? [h('strong', {}, found[1]), ' ', ...rich(found[2])] : rich(text);
}

const BULLET = /^- +/, NUMBER = /^\d+\. +/;

/** Paragraphs and lists. */
export function blocks(text) {
  return text.split(/\n\s*\n/).map((block) => block.trim()).filter(Boolean).flatMap((block) => {
    const rows = block.split('\n');
    for (const [tag, sign] of [['ul', BULLET], ['ol', NUMBER]]) {
      if (rows.every((row) => sign.test(row))) return h(tag, {}, rows.map((row) => h('li', {}, rich(row.replace(sign, '')))));
    }
    return h('p', {}, rich(rows.join(' ')));
  });
}

/** {title, start, parts: [{name, text}]} of a page with one `#` and several `##` headings. */
export function chapters(text) {
  const [head, ...rest] = text.split(/^## +/m);
  const [, title, start] = head.match(/^# +(.+)\n?([\s\S]*)$/) ?? [null, 'Playbook', head];
  return { title, start, parts: rest.map((part) => { const cut = part.indexOf('\n'); return { name: part.slice(0, cut).trim(), text: part.slice(cut) }; }) };
}
