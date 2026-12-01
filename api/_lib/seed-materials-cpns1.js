// Materi Inti CPNS tahap 1 (50 materi: TWK 21, TIU 17, TKP 12) — disusun dari PDF bahan belajar kiriman admin.
import { CPNS1_TWK } from './seed-materials-cpns1-twk.js';
import { CPNS1_TIU } from './seed-materials-cpns1-tiu.js';
import { CPNS1_TKP } from './seed-materials-cpns1-tkp.js';
const readMin = m => Math.max(3, Math.round((m.summary + m.sections.map(s => s.body).join(' ')).split(/\s+/).length / 180));
const UPDATED = Date.UTC(2026, 11, 1, 13, 0);   // 1 Des 2026 20.00 WIB
// acak urutan opsi kuis secara deterministik agar kunci tidak menumpuk di satu huruf
const hash = t => { let h = 7; for (const ch of t) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; };
const mix = q => {
  if (q.options.every(o => /^[\dIVX.,%:\s/−-]+$/.test(o))) return q;   // opsi berurutan (angka/romawi) dibiarkan
  const target = hash(q.q) % q.options.length;
  const opts = q.options.slice(); const [right] = opts.splice(q.answer, 1); opts.splice(target, 0, right);
  return { ...q, options: opts, answer: target };
};
export const CPNS1_MATERIALS = [...CPNS1_TWK, ...CPNS1_TIU, ...CPNS1_TKP]
  .map(m => ({ core: true, cpns: 1, ...m, quiz: m.quiz.map(mix), updatedAt: UPDATED, readMin: readMin(m) }));
