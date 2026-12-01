// TIU numerik batch 2 (pola HOTS Al Faiz tema 6–11) — dibangkitkan program, seed berbeda dari tiu-gen.js; kunci dihitung langsung.
// sehingga ID soal stabil). Setiap soal dihitung langsung → kunci jawaban & pembahasan pasti konsisten.
// Tipe mengikuti bahan latihan SKD: deret angka/huruf, aritmetika cepat, perbandingan, kecepatan,
// untung-rugi, rata-rata, umur, pekerja-waktu, dan perbandingan kuantitatif (P vs Q).

function rng(seed) { return () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const R = rng(20261202);
const ri = (a, b) => a + Math.floor(R() * (b - a + 1));
const pick = arr => arr[Math.floor(R() * arr.length)];
const fmt = n => {
  const neg = n < 0; n = Math.abs(n);
  const [i, d] = (Math.round(n * 100) / 100).toString().split('.');
  return (neg ? '−' : '') + i.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + (d ? ',' + d : '');
};
const rp = n => 'Rp' + fmt(n);
const LET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

/** Susun 5 opsi: jawaban + pengecoh unik (fungsi gen dipanggil berulang), posisi jawaban acak. */
function opts(ans, gen, show = x => fmt(x)) {
  const set = new Set([show(ans)]), list = [ans];
  for (let t = 0; list.length < 5 && t < 200; t++) {
    const d = gen(t); const s = show(d);
    if (d === undefined || d === null || Number.isNaN(d) || set.has(s)) continue;
    set.add(s); list.push(d);
  }
  let k = 1; while (list.length < 5) { const d = typeof ans === 'number' ? ans + 7 * k++ : ans + k++; if (!set.has(show(d))) { set.add(show(d)); list.push(d); } }
  const pos = ri(0, 4); const o = list.slice(1); o.splice(pos, 0, ans);
  return { options: o.map(show), answer: pos };
}
const near = (a, spread = 6) => t => a + (t % 2 ? 1 : -1) * (1 + Math.floor(t / 2) % spread) * (t > 9 ? 2 : 1);

const OUT = [];
const add = (difficulty, question, o, explanation) => OUT.push({ difficulty, question, options: o.options, answer: o.answer, explanation });

// 1) Deret bertingkat (beda bertambah teratur) — 24
for (let k = 0; k < 24; k++) {
  const a = ri(2, 30), d0 = ri(1, 6), dd = ri(1, 4) * (k % 5 === 4 ? -1 : 1), n = 6;
  const s = [a]; let d = d0; for (let i = 1; i <= n; i++) { s.push(s[i - 1] + d); d += dd; }
  const ans = s[n], shown = s.slice(0, n);
  const diffs = shown.slice(1).map((v, i) => v - shown[i]);
  add(k < 8 ? 'easy' : k < 18 ? 'normal' : 'hard', `Bilangan berikutnya dari deret ${shown.join(', ')}, … adalah…`,
    opts(ans, near(ans, 5)), `Selisih antarsuku: ${diffs.join(', ')} — selisihnya ${dd > 0 ? 'bertambah' : 'berkurang'} ${Math.abs(dd)}. Selisih berikutnya ${d - dd}, jadi ${shown[n - 1]} ${d - dd < 0 ? '−' : '+'} ${Math.abs(d - dd)} = ${ans}.`);
}

// 2) Deret selang-seling (dua pola bergantian) — 24
for (let k = 0; k < 24; k++) {
  const a = ri(1, 20), b = ri(20, 60), da = ri(2, 7), db = pick([-3, -2, 2, 3, 4, 5]) * (k % 3 === 0 ? 2 : 1);
  const s = []; for (let i = 0; i < 8; i++) s.push(i % 2 === 0 ? a + da * (i / 2) : b + db * ((i - 1) / 2));
  const shown = s.slice(0, 7), ans = s[7];
  add(k < 6 ? 'easy' : k < 16 ? 'normal' : 'hard', `Lanjutan deret ${shown.join(', ')}, … adalah…`,
    opts(ans, t => [s[6] + da, ans + db, ans - db, s[6], ans + 2 * db, ans + 1, ans - 1, b][t % 8] + (t > 7 ? t : 0)),
    `Deret terdiri atas dua pola bergantian. Suku ganjil: ${s.filter((_, i) => i % 2 === 0).slice(0, 4).join(', ')} (tiap kali +${da}). Suku genap: ${s.filter((_, i) => i % 2 === 1).slice(0, 3).join(', ')} (tiap kali ${db > 0 ? '+' : '−'}${Math.abs(db)}). Suku ke-8 termasuk pola genap: ${s[5]} ${db > 0 ? '+' : '−'} ${Math.abs(db)} = ${ans}.`);
}

// 3) Deret kali-tambah / geometri — 20
for (let k = 0; k < 20; k++) {
  const m = pick([2, 2, 3, 3, 4]), c = pick([-2, -1, 1, 2, 3, 0]), a = ri(1, 6);
  const s = [a]; for (let i = 1; i < 6; i++) s.push(s[i - 1] * m + c);
  const shown = s.slice(0, 5), ans = s[5];
  add(k < 6 ? 'normal' : k < 15 ? 'hard' : 'prof', `Tentukan bilangan selanjutnya: ${shown.join(', ')}, …`,
    opts(ans, t => [ans + m, ans - m, s[4] * m, s[4] * (m + 1) + c, ans + c * 2 + 1, ans - 2 * m, s[4] + (s[4] - s[3]) * m][t % 7] + (t > 6 ? t : 0)),
    `Polanya: suku sebelumnya × ${m} ${c === 0 ? '' : (c > 0 ? '+ ' + c : '− ' + Math.abs(c))}. Contoh ${shown[0]} × ${m}${c ? (c > 0 ? ' + ' + c : ' − ' + Math.abs(c)) : ''} = ${shown[1]}. Maka ${fmt(shown[4])} × ${m}${c ? (c > 0 ? ' + ' + c : ' − ' + Math.abs(c)) : ''} = ${fmt(ans)}.`);
}

// 4) Deret huruf — 20
for (let k = 0; k < 20; k++) {
  const start = ri(0, 8), step = ri(2, 4), alt = k % 2 === 1;
  const seq = []; let p = start;
  for (let i = 0; i < 6; i++) { seq.push(LET[p % 26]); p += alt ? (i % 2 === 0 ? step : step + 1) : step; }
  const shown = seq.slice(0, 5), ans = seq[5];
  const idx = LET.indexOf(ans);
  const o = opts(idx, t => (idx + [1, -1, 2, -2, 3, 4, -3][t % 7] + 26) % 26, x => LET[x]);
  add(k < 8 ? 'easy' : k < 16 ? 'normal' : 'hard', `Huruf berikutnya dari deret ${shown.join(' – ')} – … adalah…`, o,
    alt ? `Posisi huruf: ${shown.map(h => LET.indexOf(h) + 1).join(', ')}. Lompatannya bergantian +${step} dan +${step + 1}, sehingga huruf berikutnya berada di posisi ${idx + 1} = ${ans}.`
      : `Posisi huruf: ${shown.map(h => LET.indexOf(h) + 1).join(', ')} (tiap kali +${step}). Posisi berikutnya ${idx + 1} = ${ans}.`);
}

// 5) Aritmetika cepat (persen, pecahan, desimal) — 24
for (let k = 0; k < 24; k++) {
  const t = k % 4;
  if (t === 0) { const p = pick([12.5, 15, 25, 35, 45, 62.5, 75]), b = pick([240, 360, 480, 640, 720, 880, 960]), q = pick([10, 20, 30, 40]), c = pick([150, 250, 350, 450]); const ans = p / 100 * b + q / 100 * c;
    add('easy', `Hasil dari ${fmt(p)}% × ${fmt(b)} + ${q}% × ${c} adalah…`, opts(ans, near(ans, 12)), `${fmt(p)}% × ${fmt(b)} = ${fmt(p / 100 * b)} dan ${q}% × ${c} = ${fmt(q / 100 * c)}. Jumlahnya ${fmt(ans)}.`); }
  if (t === 1) { const a = ri(2, 9), b = pick([3, 4, 5, 6, 8]), c = ri(1, 5), d = pick([2, 3, 4, 6]); const num = a * d + c * b, den = b * d; const g = (x, y) => (y ? g(y, x % y) : x); const G = g(num, den);
    const ansS = `${num / G}/${den / G}`;
    const cand = [ansS, ...((a + c) !== (b + d) ? [`${a + c}/${b + d}`] : []), `${a * c}/${den / G}`, `${(num + d) / G}/${den / G}`, `${num / G}/${(den / G) + 1}`, `${(a * d - c * b)}/${den}`, `${num}/${den + b}`];
    const set = [...new Set(cand)].slice(0, 5); while (set.length < 5) set.push(`${num / G + set.length}/${den / G}`);
    const pos = ri(0, 4); const rest = set.slice(1); rest.splice(pos, 0, ansS);
    OUT.push({ difficulty: 'normal', question: `Nilai dari ${a}/${b} + ${c}/${d} adalah…`, options: rest, answer: pos, explanation: `Samakan penyebut: ${a}/${b} = ${a * d}/${den} dan ${c}/${d} = ${c * b}/${den}. Jumlahnya ${num}/${den}${G > 1 ? ` = ${ansS} (disederhanakan dengan FPB ${G})` : ''}.` }); }
  if (t === 2) { const x = pick([0.25, 0.75, 1.25, 2.5, 0.125, 0.375]), y = pick([16, 24, 32, 48, 64, 80]), z = pick([0.5, 1.5, 2.5]); const ans = x * y + z * z * 4;
    add('normal', `Hasil dari ${fmt(x)} × ${y} + (${fmt(z)})² × 4 adalah…`, opts(ans, near(ans, 9)), `${fmt(x)} × ${y} = ${fmt(x * y)}; (${fmt(z)})² = ${fmt(z * z)}, dikali 4 = ${fmt(z * z * 4)}. Total ${fmt(ans)}.`); }
  if (t === 3) { const a = ri(11, 29), b = ri(11, 29); const ans = a * a - b * b;
    add(k > 15 ? 'hard' : 'normal', `Nilai dari ${a}² − ${b}² adalah…`, opts(ans, t2 => ans + [10, -10, (a - b) * 2, a + b, -(a + b), 20, 1][t2 % 7] + (t2 > 6 ? t2 : 0)), `Pakai identitas a² − b² = (a − b)(a + b) = (${a} − ${b})(${a} + ${b}) = ${fmt(a - b)} × ${a + b} = ${fmt(ans)}.`); }
}

// 6) Pekerja–waktu (berbalik nilai) — 20
for (let k = 0; k < 20; k++) {
  const w1 = pick([6, 8, 10, 12, 15, 18, 20]), d1 = pick([12, 15, 18, 20, 24, 30]), total = w1 * d1;
  const w2c = [4, 5, 6, 8, 9, 10, 12, 15, 16, 18, 20, 24, 25, 30, 36, 40].filter(w => w !== w1 && total % w === 0);
  const w2 = pick(w2c.length ? w2c : [w1 * 2]); const ans = total / w2;
  if (k % 2 === 0) add(k < 8 ? 'easy' : 'normal', `Sebuah pekerjaan dapat diselesaikan ${w1} orang dalam ${d1} hari. Jika dikerjakan ${w2} orang dengan kecepatan yang sama, pekerjaan selesai dalam…`,
    opts(ans, near(ans, 6), x => fmt(x) + ' hari'), `Perbandingan berbalik nilai: total pekerjaan = ${w1} × ${d1} = ${total} orang-hari. Dengan ${w2} orang: ${total} ÷ ${w2} = ${fmt(ans)} hari.`);
  else { const done = pick([3, 4, 5, 6]), left = d1 - done, need = pick([2, 3, 4, 5].filter(x => x < left)) || 2, newDays = left - need; const totalLeft = w1 * left; const extra = Math.ceil(totalLeft / newDays) - w1;
    if (newDays > 0 && totalLeft % newDays === 0 && extra > 0) add('hard', `Proyek direncanakan selesai ${d1} hari oleh ${w1} pekerja. Setelah ${done} hari bekerja, proyek diminta selesai ${need} hari lebih cepat dari rencana. Tambahan pekerja yang dibutuhkan adalah…`,
      opts(extra, near(extra, 5), x => fmt(x) + ' orang'), `Sisa pekerjaan = ${w1} × ${left} = ${totalLeft} orang-hari, harus selesai dalam ${left} − ${need} = ${newDays} hari. Pekerja dibutuhkan ${totalLeft} ÷ ${newDays} = ${totalLeft / newDays} orang, jadi tambahan ${totalLeft / newDays} − ${w1} = ${extra} orang.`);
    else add('normal', `Sebanyak ${w1} mesin menghasilkan target produksi dalam ${d1} jam. Jika hanya ${w2} mesin yang bekerja, target tercapai dalam…`, opts(ans, near(ans, 6), x => fmt(x) + ' jam'), `Total kerja ${w1} × ${d1} = ${total} mesin-jam. Dibagi ${w2} mesin = ${fmt(ans)} jam.`); }
}

// 7) Kecepatan–jarak–waktu — 16
for (let k = 0; k < 16; k++) {
  if (k % 2 === 0) { const v1 = pick([40, 45, 50, 60]), v2 = pick([30, 35, 40, 50, 60]), jam = pick([1.5, 2, 2.5, 3]); const jarak = (v1 + v2) * jam;
    add(k < 6 ? 'normal' : 'hard', `Kota A dan B berjarak ${fmt(jarak)} km. Andi berangkat dari A pukul 07.00 dengan kecepatan ${v1} km/jam, Budi dari B pada saat yang sama dengan kecepatan ${v2} km/jam menuju A. Mereka berpapasan pukul…`,
      opts(jam, t => jam + [0.5, -0.5, 1, 0.25, -0.25, 1.5][t % 6], x => { const h = 7 + Math.floor(x), m = Math.round((x % 1) * 60); return `${String(h).padStart(2, '0')}.${String(m).padStart(2, '0')}`; }),
      `Waktu berpapasan = jarak ÷ (v₁ + v₂) = ${fmt(jarak)} ÷ (${v1} + ${v2}) = ${fmt(jam)} jam. 07.00 + ${fmt(jam)} jam = pukul ${String(7 + Math.floor(jam)).padStart(2, '0')}.${String(Math.round((jam % 1) * 60)).padStart(2, '0')}.`); }
  else { const v1 = pick([40, 60, 80]), v2 = pick([60, 80, 120].filter(v => v !== v1)), d = v1 * v2 / 20 * pick([1, 2]); const t1 = d / v1, t2 = d / v2, avg = 2 * d / (t1 + t2);
    add('hard', `Seseorang pergi ke kota tujuan dengan kecepatan ${v1} km/jam dan pulang melalui jalan yang sama dengan kecepatan ${v2} km/jam. Kecepatan rata-rata pulang-pergi adalah…`,
      opts(avg, t => [ (v1 + v2) / 2, avg + 2, avg - 2, avg + 4, avg - 4, avg + 6][t % 6], x => fmt(x) + ' km/jam'),
      `Kecepatan rata-rata = total jarak ÷ total waktu, bukan rata-rata biasa. Misal jarak ${fmt(d)} km: waktu pergi ${fmt(t1)} jam, pulang ${fmt(t2)} jam. Rata-rata = ${fmt(2 * d)} ÷ ${fmt(t1 + t2)} = ${fmt(avg)} km/jam (rumus cepat 2v₁v₂ ÷ (v₁ + v₂)).`); }
}

// 8) Untung–rugi & diskon — 20
for (let k = 0; k < 20; k++) {
  const t = k % 4;
  if (t === 0) { const beli = pick([80000, 120000, 150000, 200000, 250000]), u = pick([10, 15, 20, 25, 30]); const jual = beli * (1 + u / 100);
    add('easy', `Pedagang membeli barang seharga ${rp(beli)} dan ingin untung ${u}%. Harga jualnya adalah…`, opts(jual, t2 => jual + [5000, -5000, 10000, beli * u / 100 - jual + beli * 2, 2500, -10000][t2 % 6], rp), `Untung ${u}% × ${rp(beli)} = ${rp(beli * u / 100)}. Harga jual ${rp(beli)} + ${rp(beli * u / 100)} = ${rp(jual)}.`); }
  if (t === 1) { const harga = pick([200000, 250000, 300000, 400000, 500000]), d1 = pick([20, 25, 30]), d2 = pick([10, 15, 20]); const akhir = harga * (1 - d1 / 100) * (1 - d2 / 100); const salah = harga * (1 - (d1 + d2) / 100);
    add('normal', `Sebuah tas berharga ${rp(harga)} mendapat diskon ${d1}% lalu diskon tambahan ${d2}%. Harga yang dibayar adalah…`, opts(akhir, t2 => [salah, akhir + 10000, akhir - 10000, harga * (1 - d1 / 100), akhir + 5000][t2 % 5] + (t2 > 4 ? 1000 * t2 : 0), rp),
      `Diskon bertingkat dihitung berurutan, bukan dijumlahkan. ${rp(harga)} × ${100 - d1}% = ${rp(harga * (1 - d1 / 100))}; lalu × ${100 - d2}% = ${rp(akhir)}. (Menjumlahkan diskon menjadi ${d1 + d2}% adalah jebakan.)`); }
  if (t === 2) { const jual = pick([138000, 172500, 230000, 276000, 345000]), u = pick([15, 20, 25]); const beli = jual / (1 + u / 100);
    if (Number.isInteger(beli)) add('hard', `Barang dijual ${rp(jual)} dan pedagang memperoleh untung ${u}% dari harga beli. Harga belinya adalah…`, opts(beli, t2 => [jual * (1 - u / 100), beli + 5000, beli - 5000, beli + 10000, beli * 1.05][t2 % 5] + (t2 > 4 ? 1000 * t2 : 0), rp),
      `Harga jual = ${100 + u}% dari harga beli. Harga beli = ${rp(jual)} ÷ ${fmt(1 + u / 100)} = ${rp(beli)}. Jebakannya: mengurangi ${u}% dari harga jual.`);
    else { const b2 = 160000, j2 = 200000; add('hard', `Barang dibeli ${rp(b2)} dan dijual ${rp(j2)}. Persentase keuntungannya adalah…`, opts(25, t2 => [20, 30, 15, 40, 22.5][t2 % 5], x => fmt(x) + '%'), `Untung ${rp(j2 - b2)}; persentase = ${rp(j2 - b2)} ÷ ${rp(b2)} × 100% = 25%.`); } }
  if (t === 3) { const n = pick([24, 36, 48, 60]), hb = pick([2500, 3000, 4000]), laku = pick([18, 30, 40, 45].filter(x => x < n)), hj = pick([4000, 5000, 6000]); const modal = n * hb, hasil = laku * hj, sel = hasil - modal;
    add('normal', `Ani membeli ${n} kue seharga ${rp(hb)} per buah. Sebanyak ${laku} kue terjual dengan harga ${rp(hj)} per buah, sisanya tidak laku. Ani mengalami…`,
      opts(sel, t2 => sel + [5000, -5000, 10000, -10000, 2000][t2 % 5] + (t2 > 4 ? 1000 * t2 : 0), x => (x >= 0 ? 'untung ' : 'rugi ') + rp(Math.abs(x))),
      `Modal ${n} × ${rp(hb)} = ${rp(modal)}. Hasil penjualan ${laku} × ${rp(hj)} = ${rp(hasil)}. Selisih ${rp(hasil)} − ${rp(modal)} = ${sel >= 0 ? 'untung' : 'rugi'} ${rp(Math.abs(sel))}.`); }
}

// 9) Rata-rata — 16
for (let k = 0; k < 16; k++) {
  const n = pick([5, 6, 8, 10]), avg = pick([70, 72, 75, 78, 80]), newAvg = avg + pick([1, 2, -1, 3]), add1 = (n + 1) * newAvg - n * avg;
  if (k % 2 === 0) add(k < 6 ? 'easy' : 'normal', `Rata-rata nilai ${n} siswa adalah ${avg}. Setelah nilai satu siswa baru ditambahkan, rata-ratanya menjadi ${newAvg}. Nilai siswa baru tersebut adalah…`,
    opts(add1, near(add1, 6)), `Jumlah awal ${n} × ${avg} = ${fmt(n * avg)}. Jumlah baru ${n + 1} × ${newAvg} = ${fmt((n + 1) * newAvg)}. Nilai siswa baru = ${fmt((n + 1) * newAvg)} − ${fmt(n * avg)} = ${add1}.`);
  else { const a = pick([20, 25, 30]), b = pick([10, 15, 18]), ra = pick([70, 75, 80]), rb = pick([60, 65, 85, 90]); const gab = (a * ra + b * rb) / (a + b);
    add('normal', `Kelas A (${a} siswa) memiliki rata-rata ${ra} dan kelas B (${b} siswa) rata-rata ${rb}. Rata-rata gabungan kedua kelas adalah…`, opts(gab, t => [(ra + rb) / 2, gab + 1, gab - 1, gab + 2, gab - 2][t % 5] + (t > 4 ? t / 2 : 0)),
      `Rata-rata gabungan = (${a} × ${ra} + ${b} × ${rb}) ÷ (${a} + ${b}) = ${fmt(a * ra + b * rb)} ÷ ${a + b} = ${fmt(gab)}. Bukan rata-rata biasa (${fmt((ra + rb) / 2)}) karena jumlah siswa berbeda.`); }
}

// 10) Perbandingan kuantitatif P vs Q — 20
const PQ = ['P lebih besar dari Q', 'P lebih kecil dari Q', 'P sama dengan Q', 'Tidak dapat ditentukan', 'P dua kali nilai Q'];
for (let k = 0; k < 20; k++) {
  const t = k % 4; let P, Q, why;
  if (t === 0) { let a, b, c, d; do { a = pick([20, 25, 30, 40]); b = pick([60, 80, 120, 150]); c = pick([30, 40, 50, 60]); d = pick([50, 90, 100, 110]); P = a / 100 * b; Q = c / 100 * d; } while (P === 2 * Q); why = `P = ${a}% × ${b} = ${fmt(P)}; Q = ${c}% × ${d} = ${fmt(Q)}.`; }
  if (t === 1) { const x = [3, 5, 6, 7, 8][Math.floor(k / 4) % 5]; P = x * x; Q = Math.pow(2, x - 1) > 200 ? x * 10 : Math.pow(2, x - 1); why = `x = ${x}: P = ${x}² = ${P}; Q = ${Q === x * 10 ? x + ' × 10' : '2^(' + x + '−1)'} = ${Q}.`; }
  if (t === 2) { const r = pick([7, 14, 21]), s = pick([11, 22, 44]); P = Math.round(22 / 7 * r * r); Q = s * s; if (P === 2 * Q) Q += 1; why = `P = luas lingkaran jari-jari ${r} = 22/7 × ${r}² = ${P}; Q = luas persegi sisi ${s} = ${Q}.`; }
  if (t === 3 && k > 3) { const a = ri(2, 9), b = a + ri(1, 5); P = a / b; Q = (a + 1) / (b + 1); why = `P = ${a}/${b} = ${fmt(P)}; Q = ${a + 1}/${b + 1} = ${fmt(Q)}.`; P = Math.round(P * 1e4); Q = Math.round(Q * 1e4); } else if (t === 3) { P = null; why = 'Bilangan real positif bisa lebih dari 1, kurang dari 1, atau tepat 1. Untuk x = 2: x² > x; untuk x = 0,5: x² < x; untuk x = 1: x² = x. Karena hubungannya berubah-ubah, tidak dapat ditentukan.'; }
  let ans; if (P === null) ans = 3; else ans = P > Q ? 0 : P < Q ? 1 : 2;
  const qtext = t === 1 ? `Jika x = bilangan asli tertentu sesuai keterangan, P = x² dan Q = 2^(x−1) (gunakan x = ${why.match(/x = (\d+)/)[1]}). Hubungan P dan Q adalah…`
    : t === 2 ? `P = luas lingkaran berjari-jari ${why.match(/jari-jari (\d+)/)[1]} cm (π = 22/7), Q = luas persegi bersisi ${why.match(/sisi (\d+)/)[1]} cm. Hubungan P dan Q adalah…`
    : t === 3 && P !== null ? `P = ${why.match(/P = (\d+\/\d+)/)[1]}, Q = ${why.match(/Q = (\d+\/\d+)/)[1]}. Hubungan P dan Q adalah…`
    : t === 3 ? `x adalah bilangan real positif. P = x², Q = x. Hubungan P dan Q adalah…`
    : `P = ${why.split(';')[0].replace('P = ', '').split(' = ')[0]}, Q = ${why.split(';')[1].trim().replace('Q = ', '').split(' = ')[0]}. Hubungan P dan Q adalah…`;
  if (t === 1) { /* rapikan kalimat */ }
  const o = PQ.slice(); const pos = ans; // urutan tetap (konvensi soal P–Q), jawaban sesuai indeks
  OUT.push({ difficulty: t === 3 ? (P === null ? 'hard' : 'normal') : t === 2 ? 'normal' : 'easy', question: t === 1 ? `Diketahui x = ${why.match(/x = (\d+)/)[1]}, P = x², dan Q = 2^(x−1). Hubungan P dan Q adalah…` : qtext, options: o, answer: pos, explanation: why + (ans === 3 ? '' : ` Jadi ${PQ[ans]}.`) });
}

// 11) Umur — 12
for (let k = 0; k < 12; k++) {
  const anak = ri(6, 15), sel = ri(20, 32), ayah = anak + sel, th = ri(3, 9), kali = (ayah + th) / (anak + th);
  if (Number.isInteger(kali) && kali > 1) {
    add('normal', `Umur ayah sekarang ${sel} tahun lebih tua dari anaknya. ${th} tahun lagi, umur ayah ${kali} kali umur anak. Umur anak sekarang adalah…`, opts(anak, near(anak, 5), x => fmt(x) + ' tahun'),
      `Misal umur anak x. ${th} tahun lagi: (x + ${sel} + ${th}) = ${kali}(x + ${th}) → x + ${sel + th} = ${kali}x + ${kali * th} → ${kali - 1}x = ${sel + th - kali * th} → x = ${anak}.`);
  } else {
    const a = ri(8, 20), b = a + ri(3, 9), j = ri(2, 6);
    add('easy', `Jumlah umur kakak dan adik sekarang ${a + b} tahun, selisihnya ${b - a} tahun. Umur kakak ${j} tahun yang akan datang adalah…`, opts(b + j, near(b + j, 5), x => fmt(x) + ' tahun'),
      `Kakak = (${a + b} + ${b - a}) ÷ 2 = ${b} tahun. ${j} tahun lagi = ${b + j} tahun.`);
  }
}

// 12) Perbandingan senilai & skala — 14
for (let k = 0; k < 14; k++) {
  if (k % 2 === 0) { const a = ri(2, 5), b = ri(3, 7), tot = (a + b) * pick([12, 15, 20, 25, 30]) * 1000; const bagB = tot * b / (a + b);
    add('easy', `Uang ${rp(tot)} dibagi kepada Rina dan Sari dengan perbandingan ${a} : ${b}. Bagian Sari adalah…`, opts(bagB, t => [tot * a / (a + b), bagB + 5000, bagB - 5000, tot / 2, bagB + 10000][t % 5] + (t > 4 ? 1000 * t : 0), rp),
      `Bagian Sari = ${b}/(${a} + ${b}) × ${rp(tot)} = ${rp(bagB)}.`); }
  else { const skala = pick([200000, 250000, 500000, 1000000]), cm = pick([3, 4, 5, 6, 8, 12]); const km = skala * cm / 100000;
    add('normal', `Jarak dua kota pada peta berskala 1 : ${fmt(skala)} adalah ${cm} cm. Jarak sebenarnya adalah…`, opts(km, t => km * [10, 0.1, 2, 0.5, 1.5][t % 5], x => fmt(x) + ' km'),
      `Jarak sebenarnya = ${cm} cm × ${fmt(skala)} = ${fmt(skala * cm)} cm = ${fmt(km)} km (1 km = 100.000 cm).`); }
}

// buang duplikat (kombinasi acak yang kebetulan sama)
const seen = new Set();
export const TIU_GEN2 = OUT.filter(q => { const k = (q.question + q.options.join()).toLowerCase().replace(/[^a-z0-9]/g, ''); if (seen.has(k)) return false; seen.add(k); return true; });
