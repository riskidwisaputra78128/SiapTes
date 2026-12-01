// Bank soal bawaan (offline): ±100 soal per kategori — tetap bisa latihan walau Firebase/AI sedang tidak tersedia.
// Format per kategori (file ./<kategori>.js):
//   pg: [level, soal, [A,B,C,D(,E)], indexJawaban, pembahasan]
//   es: [level, soal, [poin kunci], jawabanAcuan]
//   ix: [level, jenis, soal, data, pembahasan]   jenis: order | match | fill | tf | odd | sort
// level: e = easy, n = normal, h = hard, p = prof
import twk from './twk.js';
import tiu from './tiu.js';
import tkp from './tkp.js';
import ojk from './ojk.js';
import bi from './bi.js';
import bumn from './bumn.js';
import telkom from './telkom.js';
import keuangan from './keuangan.js';
import english from './english.js';
import isu from './isu.js';
import psikologi from './psikologi.js';
import twk26 from './twk-2026.js';
import tiu26 from './tiu-2026.js';
import tkp26 from './tkp-2026.js';
import { CPNS1 } from './cpns1/index.js';
import { HOTS } from './hots.js';
import { TIU_2023 } from './tiu-2023.js';
import { TWK_CAT18 } from './twk-cat18.js';
import { TIU_GEN2 } from './tiu-gen2.js';
import { TIU_GEN } from './cpns1/tiu-gen.js';
import { TWK_AF } from './twk-alfaiz.js';
import { TIU_AF } from './tiu-alfaiz.js';
import { TWK_DK, TIU_DK } from './twk-diktat.js';
import { TKP_AF } from './tkp-alfaiz.js';

const LV = { e: 'easy', n: 'normal', h: 'hard', p: 'prof' };
const SETS = { twk, tiu, tkp, ojk, bi, bumn, telkom, keuangan, english, isu, psikologi };

export const BANK = [];
for (const [cat, set] of Object.entries(SETS)) {
  (set.pg || []).forEach(([d, question, options, answer, explanation], i) =>
    BANK.push({ id: `b-${cat}-p${i + 1}`, type: 'pg', category: cat, difficulty: LV[d] || 'normal', question, options, answer, explanation }));
  (set.es || []).forEach(([d, question, keyPoints, modelAnswer], i) =>
    BANK.push({ id: `b-${cat}-e${i + 1}`, type: 'essay', category: cat, difficulty: LV[d] || 'normal', question, keyPoints, modelAnswer, explanation: '' }));
  (set.ix || []).forEach(([d, kind, question, data, explanation], i) =>
    BANK.push({ id: `b-${cat}-i${i + 1}`, type: 'interactive', kind, category: cat, difficulty: LV[d] || 'normal', question, ...data, explanation }));
}

// Soal inti CPNS sesuai kisi-kisi Kepmen PANRB 674/2026 (SKD 2026)
//   tkp5: [level, soal, [5 pilihan urut skor 5→1], pembahasan] → setiap pilihan punya skor 1–5 (seperti CAT BKN)
const SKD26 = { twk: twk26, tiu: tiu26, tkp: tkp26 };
for (const [cat, set] of Object.entries(SKD26)) {
  (set.pg || []).forEach(([d, question, options, answer, explanation], i) =>
    BANK.push({ id: `b-${cat}-k26p${i + 1}`, type: 'pg', category: cat, difficulty: LV[d] || 'normal', question, options: [...options], answer, explanation, skd26: true }));
  (set.tkp5 || []).forEach(([d, question, options, explanation], i) =>
    BANK.push({ id: `b-${cat}-k26s${i + 1}`, type: 'pg', category: cat, difficulty: LV[d] || 'normal', question, options: [...options], answer: 0, scores: [5, 4, 3, 2, 1], explanation, skd26: true }));
}

// Paket CPNS tahap 1 (soal original dari bahan belajar SKD kiriman admin)
BANK.push(...CPNS1);
// Soal TIU CPNS 2023–2024 (batch 1)
TIU_2023.forEach(([d, question, options, answer, explanation], i) =>
  BANK.push({ id: `b-tiu-t23-${i + 1}`, type: 'pg', category: 'tiu', difficulty: LV[d] || 'normal', question, options: [...options], answer, explanation, cpns: 1, src: 'TIU CPNS 2023-2024' }));
TWK_CAT18.forEach(([d, question, options, answer, explanation], i) =>
  BANK.push({ id: `b-twk-c18-${i + 1}`, type: 'pg', category: 'twk', difficulty: LV[d] || 'normal', question, options: [...options], answer, explanation, cpns: 1, src: 'CAT SKD 2018' }));
// TIU numerik batch 2 (dibangkitkan program; hanya yang belum ada di batch 1)
{
  const q0 = new Set(TIU_GEN.map(q => q.question));
  TIU_GEN2.filter(q => !q0.has(q.question)).forEach((q, i) =>
    BANK.push({ id: `b-tiu-g2-${i + 1}`, type: 'pg', category: 'tiu', difficulty: q.difficulty, question: q.question, options: [...q.options], answer: q.answer, explanation: q.explanation, cpns: 1, src: 'TIU Numerik (pola HOTS)' }));
}
// Soal ala SKD HOTS 2023–2024 (TWK, TIU verbal/penalaran, TKP). Format TWK/TIU: jawaban benar di depan → posisinya diacak deterministik.
{
  const h = s => { let x = 7; for (const ch of s) x = (x * 31 + ch.charCodeAt(0)) >>> 0; return x; };
  const place = (cat, tag, rows, src) => rows.forEach(([d, question, right, wrong, explanation], i) => {
    const pos = h(question) % 5, options = wrong.slice(); options.splice(pos, 0, right);
    BANK.push({ id: `b-${cat}-${tag}${i + 1}`, type: 'pg', category: cat, difficulty: LV[d] || 'normal', question, options, answer: pos, explanation, cpns: 1, src });
  });
  place('twk', 'af', TWK_AF, 'SKD HOTS 2023-2024');
  place('tiu', 'af', TIU_AF, 'SKD HOTS 2023-2024');
  place('twk', 'dk', TWK_DK, 'Diktat CPNS 2024-2025');
  place('tiu', 'dk', TIU_DK, 'Diktat CPNS 2024-2025');
  TKP_AF.forEach(([d, question, options, explanation], i) =>
    BANK.push({ id: `b-tkp-afs${i + 1}`, type: 'pg', category: 'tkp', difficulty: LV[d] || 'normal', question, options: [...options], answer: 0, scores: [5, 4, 3, 2, 1], explanation, cpns: 1, src: 'SKD HOTS 2023-2024' }));
}
// Bank Soal Pembahasan HOTS SKD CPNS (50 soal: TWK 25 + TIU 25)
for (const [cat, rows] of Object.entries(HOTS)) rows.forEach(([d, question, options, answer, explanation], i) =>
  BANK.push({ id: `b-${cat}-hots${i + 1}`, type: 'pg', category: cat, difficulty: LV[d] || 'normal', question, options: [...options], answer, explanation, cpns: 1, src: 'HOTS SKD CPNS' }));
