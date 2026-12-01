// Materi Inti dari Diktat CPNS 2024–2025 (dikumpulkan dari beberapa batch), opsi kuis diacak deterministik.
import { DIKTAT1_MATERIALS } from './seed-materials-diktat1.js';
import { DIKTAT2_MATERIALS } from './seed-materials-diktat2.js';
import { DIKTAT3_MATERIALS } from './seed-materials-diktat3.js';
import { DIKTAT4_MATERIALS } from './seed-materials-diktat4.js';
const hash = t => { let h = 7; for (const ch of t) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; };
const mix = q => {
  if (q.options.every(o => /^[\dIVX.,%:\s/−-]+$/.test(o))) return q;
  const target = hash(q.q) % q.options.length;
  const opts = q.options.slice(); const [right] = opts.splice(q.answer, 1); opts.splice(target, 0, right);
  return { ...q, options: opts, answer: target };
};
export const DIKTAT_MATERIALS = [...DIKTAT1_MATERIALS, ...DIKTAT2_MATERIALS, ...DIKTAT3_MATERIALS, ...DIKTAT4_MATERIALS].map(m => ({ ...m, quiz: m.quiz.map(mix) }));
