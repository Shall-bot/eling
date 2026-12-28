import { upright } from '../core/orient';
import { S } from '../content/strings';
import { el, root, txt } from './gt';

/** Layar "Putar HP-mu" yang menutup semuanya selama HP dipegang tegak, termasuk dialog yang sedang terbuka. */
export function guardOrientation(): void {
  const page = el('dialog', 'putar', { oncancel: (e: Event) => e.preventDefault() }, el('i'), txt(el('b'), S.rotate), txt(el('p'), S.rotateWhy));
  root.append(page);
  const sync = () => {
    if (upright.matches === page.open) return;
    page.classList.toggle('tampil', upright.matches);
    // Modal, supaya ketukan tidak tembus ke dialog di belakangnya.
    if (upright.matches) page.showModal(); else page.close();
  };
  upright.addEventListener('change', sync);
  sync();
}
