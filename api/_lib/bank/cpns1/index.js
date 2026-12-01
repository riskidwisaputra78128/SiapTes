// 📚 Paket Soal CPNS Tahap 1 (Des 2026) — diramu dari 10 paket "Simulasi CPNS 2024" kiriman admin:
// fakta, konsep, tipe & tingkat kesulitan mengikuti soal asli; kalimat, urutan, opsi, dan pembahasan disusun ulang
// (kunci yang keliru di bahan asli sudah dikoreksi). File ini DIBANGKITKAN otomatis — jangan disunting manual.
// Format batch TWK/TIU: [level, soal, [5 opsi], indexJawaban, pembahasan, idSumber]
// Format batch TKP    : [level, soal, [5 opsi urut skor 5→1], pembahasan, idSumber]
import { TIU_GEN } from './tiu-gen.js';
import tiu_01 from './tiu-01.js';
import tiu_02 from './tiu-02.js';
import tiu_03 from './tiu-03.js';
import tiu_04 from './tiu-04.js';
import tiu_05 from './tiu-05.js';
import tiu_06 from './tiu-06.js';
import tiu_07 from './tiu-07.js';
import tiu_08 from './tiu-08.js';
import tiu_09 from './tiu-09.js';
import tiu_10 from './tiu-10.js';
import tiu_11 from './tiu-11.js';
import tiu_12 from './tiu-12.js';
import tiu_13 from './tiu-13.js';
import tkp_01 from './tkp-01.js';
import tkp_02 from './tkp-02.js';
import tkp_03 from './tkp-03.js';
import tkp_04 from './tkp-04.js';
import tkp_05 from './tkp-05.js';
import tkp_06 from './tkp-06.js';
import tkp_07 from './tkp-07.js';
import tkp_08 from './tkp-08.js';
import twk_01 from './twk-01.js';
import twk_02 from './twk-02.js';
import twk_03 from './twk-03.js';
import twk_04 from './twk-04.js';
import twk_05 from './twk-05.js';
import twk_06 from './twk-06.js';
import twk_07 from './twk-07.js';
import twk_08 from './twk-08.js';
import twk_09 from './twk-09.js';
import twk_10 from './twk-10.js';
const LV = { e: 'easy', n: 'normal', h: 'hard', p: 'prof' };
const PARTS = {
  twk: [twk_01, twk_02, twk_03, twk_04, twk_05, twk_06, twk_07, twk_08, twk_09, twk_10, ],
  tiu: [tiu_01, tiu_02, tiu_03, tiu_04, tiu_05, tiu_06, tiu_07, tiu_08, tiu_09, tiu_10, tiu_11, tiu_12, tiu_13, ],
  tkp: [tkp_01, tkp_02, tkp_03, tkp_04, tkp_05, tkp_06, tkp_07, tkp_08, ],
};
export const CPNS1 = [];
for (const [cat, parts] of Object.entries(PARTS)) {
  let p = 0, s = 0;
  for (const part of parts) for (const row of part) {
    if (cat === 'tkp') {
      const [d, question, options, explanation, src] = row;
      CPNS1.push({ id: `b-tkp-c1s${++s}`, type: 'pg', category: 'tkp', difficulty: LV[d] || 'normal', question, options: [...options], answer: 0, scores: [5, 4, 3, 2, 1], explanation, cpns: 1, src });
    } else {
      const [d, question, options, answer, explanation, src] = row;
      CPNS1.push({ id: `b-${cat}-c1p${++p}`, type: 'pg', category: cat, difficulty: LV[d] || 'normal', question, options: [...options], answer, explanation, cpns: 1, src });
    }
  }
}
// tambahan: TIU numerik terbangkit (deret, aritmetika, perbandingan, soal cerita) — di luar 1.000 soal ramuan
TIU_GEN.forEach((q, i) => CPNS1.push({ id: `b-tiu-c1g${i + 1}`, type: 'pg', category: 'tiu', difficulty: q.difficulty, question: q.question, options: q.options, answer: q.answer, explanation: q.explanation, cpns: 1 }));
