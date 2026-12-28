/** Di HP dan tablet, game hanya dimainkan mendatar. Jendela komputer yang sempit tidak terpengaruh. */
export const upright = matchMedia('(orientation: portrait) and (pointer: coarse)');

/** Selesai begitu layar mendatar; langsung selesai kalau memang sudah. */
export function landscape(): Promise<void> {
  if (!upright.matches) return Promise.resolve();
  return new Promise((done) => {
    const check = () => { if (!upright.matches) { upright.removeEventListener('change', check); done(); } };
    upright.addEventListener('change', check);
  });
}
