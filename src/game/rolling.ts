import { Yard, type Cell, type Step } from './yard.ts';

/** Seperti halaman peti, tapi batunya menggelinding terus sampai tertahan atau jatuh ke genangan. */
export class Rolling extends Yard {
  /** Tempat berhenti batu yang terakhir didorong. */
  last: Cell = { c: 0, r: 0 };

  override push(i: number, dc: number, dr: number): Step | null {
    let how: Step | null = null;
    for (;;) {
      const was = this.crates[i], step = super.push(i, dc, dr);
      if (!step) return how;
      this.last = { c: was!.c + dc, r: was!.r + dr }; how = step;
      if (step === 'sink') return how;
    }
  }
}
