import { BOOKS, RECEIPTS } from '../content/kenangan';
import type { L } from '../core/i18n';
import { sfx } from '../core/audio';
import { curtain, el, root, txt } from './gt';

/** Papan nota: pilih dua nota untuk menukarnya, sampai tanggalnya urut. Bisa dengan mouse, sentuh, keyboard, dan stik. */
export function sortReceipts(): Promise<void> {
  return new Promise((done) => {
    const inOrder = (a: typeof RECEIPTS) => a.every((r, i) => !i || a[i - 1]!.day < r.day);
    let cards = [...RECEIPTS], held = -1, over = false;
    // Minimal tiga nota salah tempat, supaya selalu ada yang disusun.
    do cards = cards.map((r) => ({ r, k: Math.random() })).sort((a, b) => a.k - b.k).map((x) => x.r); while (cards.filter((r, i) => r !== RECEIPTS[i]).length < 3);
    const row = el('div', 'nota');
    const layer = el('div', 'maju susun', {}, txt(el('p'), BOOKS.sort), row);
    layer.dataset.pad = '';
    const draw = (focus: number) => {
      row.replaceChildren(...cards.map((r, i) => {
        const date: L = { id: `${r.day} ${BOOKS.month.id}`, en: `${r.day} ${BOOKS.month.en}` };
        const b = el('button', '', { type: 'button', onclick: () => pick(i) }, txt(el('b'), date), txt(el('span'), r.item), el('i', '', {}, `Rp${r.sum}`));
        b.setAttribute('aria-pressed', String(i === held));
        return b;
      }));
      (row.children[focus] as HTMLElement).focus({ preventScroll: true });
    };
    const pick = (i: number) => {
      if (over) return;
      sfx('click');
      if (held < 0) held = i;
      else { [cards[held], cards[i]] = [cards[i]!, cards[held]!]; held = -1; }
      draw(i);
      if (held < 0 && inOrder(cards)) { over = true; row.classList.add('beres'); setTimeout(() => { layer.remove(); done(); }, 900); }
    };
    root.insertBefore(layer, curtain.nextSibling);
    draw(0);
  });
}
