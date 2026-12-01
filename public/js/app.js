import { FX_LEVELS, fxChoice, setFx, autoFx } from './perf.js';
import { api, session, getInfo, cachedApi } from './api.js';
import { $, $$, esc, toast, bindTilt, icons, fmt, timeAgo, countUp, avatar, sheet } from './ui.js';
import { CATEGORIES, TARGETS, catByKey } from './data.js';
import { initBackground } from './three-bg.js';
import { renderSetup, renderQuiz, renderResult, practice } from './practice.js';
import { renderStats, renderLeaderboard } from './stats.js';
import { renderTech } from './tech.js';
import { renderAlur } from './alur.js';
import { renderMateri, getMaterials } from './materi.js';
import { renderDuel } from './duel.js';
import { renderPsikotes } from './psikotes.js';
import { renderAdminLive } from './admin-live.js';
import { startPresence, onlineWidget, isHidden, setHidden, presence, refreshPresence } from './presence.js';
import { applyTheme, currentTheme, openThemePicker, THEMES, applyServerDefault, TIME_SLOTS, slotAt } from './theme.js';
import { mountDock, setDockVisible } from './dock.js';
import { syncScene, sceneRoute } from './scene.js';
import { setMood, sfx } from './sound.js';
import { quotaCard, bindQuotaCard } from './quota.js';
import { renderLegal, legalLinks, LEGAL } from './legal.js';
import { renderLangganan, tierNow, TIER_NAME, TIER_ICO, untilText, subBanner, upgradeNudge, bindUpgradeNudge, adminSubSheet, adminPayCard, bindAdminPayCard, upgradeSheet, refreshMe } from './plan.js';
import { renderAds, adSlot, bindAdSlots } from './ads.js';
import { renderIntro, introCarousel, introSeen } from './intro.js';

// suasana musik per halaman
const MOOD_OF = { '': 'normal', kantor: 'normal', command: 'normal', login: 'normal', teknologi: 'normal', latihan: 'normal',
  profil: 'calm', materi: 'calm', psikotes: 'calm', evaluasi: 'calm', quiz: 'tense', duel: 'tense', peringkat: 'happy' };
let lastPath = null;

const app = $('#app');
const NAV = [
  { href: '#/', key: '', label: 'Beranda', ico: icons.home },
  { href: '#/latihan', key: 'latihan', label: 'Latihan', ico: icons.play },
  { href: '#/materi', key: 'materi', label: 'Materi', ico: icons.book },
  { href: '#/duel', key: 'duel', label: 'Duel', ico: icons.swords },
  { href: '#/kantor', key: 'kantor', label: 'Kantor', ico: icons.building, desktopOnly: true },
  { href: '#/evaluasi', key: 'evaluasi', label: 'Evaluasi', ico: icons.chart },
  { href: '#/peringkat', key: 'peringkat', label: 'Peringkat', ico: icons.trophy, desktopOnly: true },
  { href: '#/alur', key: 'alur', label: 'Alur CPNS', ico: icons.book, desktopOnly: true },
  { href: '#/teknologi', key: 'teknologi', label: 'Teknologi', ico: icons.chip, desktopOnly: true },
  { href: '#/profil', key: 'profil', label: 'Profil', ico: icons.user },
];

// Kantor Live: khusus admin & pengguna yang diberi akses admin
export const canKantor = () => !!(session.user?.admin || session.user?.kantor);

function chrome(show, active) {
  $('#topbar').hidden = !show;
  $('#bottomnav').hidden = !show;
  if (!show) return;
  const nav = NAV.filter(n => n.key !== 'kantor' || canKantor());
  const links = nav.filter(n => !n.desktopOnly).map(n => `<a href="${n.href}" class="${n.key === active ? 'on' : ''}">${n.ico}<span>${n.label}</span></a>`).join('');
  $('#bottomnav').innerHTML = links;
  $('#topnav').innerHTML = nav.map(n => `<a href="${n.href}" class="${n.key === active ? 'on' : ''}">${n.label}</a>`).join('');
  const u = session.user;
  paintAvatarBtn();
}
function paintAvatarBtn() {
  const u = session.user, b = $('#avatarBtn');
  if (!b) return;
  b.classList.toggle('has-photo', !!u?.avatar);
  b.innerHTML = u?.avatar ? `<img src="${esc(u.avatar)}" alt="Profil" onerror="this.parentNode.classList.remove('has-photo');this.replaceWith(document.createTextNode('${esc((u.name || '?').trim()[0].toUpperCase())}'))">`
    : esc(u ? (u.name || '?').trim()[0].toUpperCase() : '👤');
}

async function route() {
  const [path, qs] = location.hash.replace(/^#\/?/, '').split('?');
  const params = new URLSearchParams(qs || '');
  const authed = session.loggedIn || session.guest;
  const pub = path === 'teknologi' || path === 'alur' || path in LEGAL;
  if (!authed && path !== 'login' && !pub) { location.hash = '#/login'; return; }
  if (session.loggedIn && path === 'login') { location.hash = '#/'; return; }
  window.scrollTo(0, 0);
  const inQuiz = path === 'quiz';
  setDockVisible(path !== 'login' && !inQuiz);
  // di HP, sembunyikan kapsul tombol saat sedang duel agar tidak menutupi soal/keypad
  document.body.classList.toggle('focus-mode', path === 'duel' && params.has('code'));
  sceneRoute(path);
  if (path === 'hasil') setMood((practice.result?.score ?? 0) >= 60 ? 'happy' : 'calm');
  else setMood(MOOD_OF[path] || 'normal');
  if (lastPath !== null && lastPath !== path) sfx('nav');
  lastPath = path;
  chrome(path !== 'login' && !inQuiz && (authed || !pub), path);
  app.innerHTML = '';
  try {
    switch (path) {
      case 'login': renderAuth(); break;
      case 'langganan': await renderLangganan(app, params); break;
      case 'iklan': if (!session.user?.admin) { location.hash = '#/'; break; } await renderAds(app); break;
      case 'latihan': renderSetup(app, params); break;
      case 'quiz': renderQuiz(app); break;
      case 'hasil': renderResult(app); break;
      case 'evaluasi': await renderStats(app); break;
      case 'peringkat': await renderLeaderboard(app); break;
      case 'profil': renderProfile(); break;
      case 'teknologi': renderTech(app); break;
      case 'alur': renderAlur(app); break;
      case 'syarat': case 'privasi': case 'refund': await renderLegal(app, path); break;
      case 'materi': await renderMateri(app, params); break;
      case 'duel': await renderDuel(app, params); break;
      case 'psikotes': renderPsikotes(app, params); break;
      case 'command': case 'kantor':
        if (!canKantor()) { app.innerHTML = `<div class="glass card empty fade-in"><p style="font-size:34px;margin:0">🏢🔒</p><p><b>Kantor Live khusus admin</b></p><p class="dim">Minta admin untuk memberi akses Kantor ke akunmu.</p><a class="btn sm" href="#/">Kembali ke beranda</a></div>`; break; }
        await renderAdminLive(app); break;
      default: await renderHome();
    }
  } catch (e) {
    app.innerHTML = `<div class="glass card empty fade-in"><p>⚠️ ${esc(e.message)}</p><button class="btn sm" onclick="location.reload()">Muat ulang</button></div>`;
  }
  bindTilt(app);
  app.focus({ preventScroll: true });
  if (session.loggedIn && !['login', 'quiz', 'duel'].includes(path)) setTimeout(maybeDaily, 700);
}

/* ───────── Pop-up harian: muncul sekali setelah login pertama tiap hari ───────── */
let dailyBusy = false;
async function maybeDaily() {
  if (dailyBusy || !session.loggedIn || /^#\/(langganan|login)/.test(location.hash)) return;   // jangan ganggu saat kembali dari pembayaran
  const today = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
  const key = 'sl_daily_' + (session.user?.uid || session.user?.email || 'u');
  try { if (localStorage.getItem(key) === today) return; } catch { return; }
  dailyBusy = true;
  try {
    const d = (await getInfo())?.daily;
    if (!d || !session.loggedIn || ['#/login', '#/quiz'].some(h => location.hash.startsWith(h))) return;
    try { localStorage.setItem(key, today); } catch {}
    const name = (session.user?.name || '').split(' ')[0];
    const hour = new Date(Date.now() + 7 * 3600e3).getUTCHours();
    const greet = hour < 11 ? 'Selamat pagi' : hour < 15 ? 'Selamat siang' : hour < 19 ? 'Selamat sore' : 'Selamat malam';
    const total = d.materials + d.news + d.questions;
    const cat = k => catByKey[k]?.ico || '📘';
    sheet(`
      <div class="daily">
        <div class="daily-burst">${total ? '🎁' : '☀️'}</div>
        <h3 class="h2" style="text-align:center;margin:6px 0 2px">${greet}${name ? ', ' + esc(name) : ''}!</h3>
        <p class="dim" style="text-align:center;margin:0 0 14px">${total ? 'Ini update terbaru di SiapLolos hari ini:' : 'Belum ada update baru hari ini — saatnya mengulang materi favoritmu.'}</p>
        <div class="daily-grid">
          <a href="#/materi" class="glass daily-stat" data-close><b data-n="${d.materials}">0</b><span>📚 Materi baru</span></a>
          <a href="#/" class="glass daily-stat" data-close><b data-n="${d.news}">0</b><span>🗞️ Isu terkini</span></a>
          <a href="#/latihan" class="glass daily-stat" data-close><b data-n="${d.questions}">0</b><span>📝 Soal baru</span></a>
        </div>
        ${d.materialTitles?.length ? `<div class="daily-list"><div class="dim" style="font-size:12px;font-weight:800;letter-spacing:.06em;margin-bottom:6px">MATERI TERBARU</div>
          ${d.materialTitles.map(m => `<a href="#/materi?id=${encodeURIComponent(m.id)}" data-close>${cat(m.category)} ${esc(m.title)}</a>`).join('')}</div>` : ''}
        ${d.newsTitles?.length ? `<div class="daily-list"><div class="dim" style="font-size:12px;font-weight:800;letter-spacing:.06em;margin-bottom:6px">ISU TERKINI</div>
          ${d.newsTitles.map(t => `<div>• ${esc(t)}</div>`).join('')}</div>` : ''}
        <div class="row" style="gap:8px;margin-top:14px">
          <a href="#/latihan" class="btn block" data-close>🚀 Mulai latihan</a>
          <button class="btn ghost" data-close>Nanti saja</button>
        </div>
      </div>`, (el, close) => {
      import('./sound.js').then(m => m.sfx('notify')).catch(() => {});
      $$('[data-n]', el).forEach(b => countUp(b, +b.dataset.n));
      $$('[data-close]', el).forEach(b => b.addEventListener('click', () => close?.()));
    });
  } catch (e) { console.warn('daily', e); } finally { dailyBusy = false; }
}

/* ───────── Auth ───────── */
function renderAuth() {
  let mode = 'login';
  app.innerHTML = `
  <section class="auth">
    <div class="fade-in">
      <div class="row" style="gap:10px;margin-bottom:6px"><span class="brand-gem"></span><b style="font-size:20px">Siap<span class="grad-text">Lolos</span></b></div>
      <span class="hero-tag">⚡ Soal diperbarui otomatis dari berita terkini</span>
      <h1 class="hero-title">Latihan cerdas,<br><span class="grad-text">lolos seleksi impian.</span></h1>
      <p class="muted" style="max-width:520px">Satu tempat untuk persiapan tes OJK, Bank Indonesia, Telkom, CPNS, BUMN, dan TKD. Pilih gaya belajarmu: ujian klasik, arena game, atau esai yang dikoreksi.</p>
      <div class="exam-badges"><span>CPNS SKD</span><span>BUMN</span><span>OJK</span><span>Bank Indonesia</span><span>Telkom</span><span>TKD</span></div>
      <div class="bank-pill" id="bankPill" hidden></div>
      <div class="glass intro-carousel" id="introCar"></div>
      <button type="button" class="link-btn" id="replayIntro" style="font-size:13px;margin-top:8px">▶ Putar ulang intro</button>
    </div>
    <div class="glass auth-card tilt fade-in" style="animation-delay:.1s">
      <div class="tabs" role="tablist"><button data-m="login" class="on">Masuk</button><button data-m="register">Daftar</button></div>
      <form id="authForm" novalidate>
        <div class="field reg" hidden><label for="fName">Nama lengkap</label><input id="fName" class="input" autocomplete="name" placeholder="Nama kamu"></div>
        <div class="field"><label for="fEmail">Email</label><input id="fEmail" class="input" type="email" autocomplete="email" inputmode="email" placeholder="nama@email.com" required></div>
        <div class="field"><div class="row between"><label for="fPass">Kata sandi</label><button type="button" class="link-btn dim log" id="forgotBtn" style="font-size:13px">Lupa kata sandi?</button></div>
          ${pwInput('fPass', 'Minimal 6 karakter', 'current-password')}</div>
        <div class="field reg" hidden><label for="fTarget">Target tes</label>
          <select id="fTarget" class="input">${TARGETS.map(t => `<option>${t}</option>`).join('')}</select></div>
        <div class="field reg" hidden><label for="fRef">Kode referal <span class="dim">(opsional)</span></label><input id="fRef" class="input" maxlength="32" autocomplete="off" placeholder="Punya kode? Dapat trial Plus gratis"></div>
        <button class="btn block" id="authBtn" type="submit">Masuk</button>
        <p class="dim" style="text-align:center;margin:0">Belum mau daftar? <button type="button" class="link-btn" id="guestBtn">Coba sebagai tamu</button><br><small>(progres tamu tidak tersimpan)</small><br><a href="#/teknologi" class="link-btn" style="font-size:13px">⚙️ Teknologi di balik SiapLolos</a> · <button type="button" class="link-btn" id="authTheme" style="font-size:13px">🎨 Ganti tema</button><br>${legalLinks('sm')}</p>
      </form>
    </div>
  </section>`;
  const setMode = m => {
    mode = m;
    $$('.tabs button', app).forEach(b => b.classList.toggle('on', b.dataset.m === m));
    $$('.reg', app).forEach(el => (el.hidden = m !== 'register'));
    $$('.log', app).forEach(el => (el.hidden = m !== 'login'));
    $('#authBtn').textContent = m === 'login' ? 'Masuk' : 'Buat Akun';
    $('#fPass').autocomplete = m === 'login' ? 'current-password' : 'new-password';
  };
  $$('.tabs button', app).forEach(b => (b.onclick = () => setMode(b.dataset.m)));
  $('#guestBtn').onclick = () => { session.setGuest(); location.hash = '#/'; };
  introCarousel($('#introCar'));
  $('#replayIntro').onclick = () => renderIntro();
  if (!introSeen()) renderIntro();
  if (/daftar=1/.test(location.hash)) setMode('register');
  $('#authTheme').onclick = openThemePicker;
  $('#forgotBtn').onclick = () => renderForgot($('.auth-card'), $('#fEmail').value);
  bindPwToggles(app);
  getInfo().then(d => {
    const el = $('#bankPill'); if (!el || !d.bank) return;
    el.hidden = false;
    el.innerHTML = `📚 <b>${fmt(d.bank.total)}</b> soal tersedia${d.bank.today ? ` · ✨ <b>${fmt(d.bank.today)}</b> baru hari ini` : ''}`;
  }).catch(() => {});
  $('#authForm').onsubmit = async e => {
    e.preventDefault();
    const btn = $('#authBtn'); btn.disabled = true; const label = btn.textContent; btn.innerHTML = '<span class="spinner"></span>';
    try {
      const data = await api('/auth', {
        method: 'POST',
        body: { action: mode, name: $('#fName').value, email: $('#fEmail').value, password: $('#fPass').value, target: $('#fTarget').value, ...(mode === 'register' && $('#fRef')?.value.trim() ? { ref: $('#fRef').value.trim() } : {}) },
      });
      session.set(data.token, data.user);
      toast(mode === 'login' ? `Selamat datang kembali, ${data.user.name}!` : data.trialStarted ? `Akun berhasil dibuat 🎉 Kode referal benar — trial ${data.user.tier === 'pro' ? 'Pro' : 'Plus'} ${data.trialStarted} hari aktif!` : 'Akun berhasil dibuat 🎉', 'ok');
      window.dispatchEvent(new Event('bg:burst'));
      // animasi "masuk ke aplikasi"
      $('.auth')?.classList.add('auth-enter');
      setTimeout(() => (location.hash = '#/'), 520);
    } catch (err) {
      toast(err.message, 'err');
    } finally { btn.disabled = false; btn.textContent = label; }
  };
}

/* ───────── Input kata sandi dengan tombol lihat/sembunyikan ───────── */
function pwInput(id, placeholder, ac) {
  return `<div class="pw-wrap"><input id="${id}" class="input" type="password" autocomplete="${ac}" placeholder="${placeholder}" required>
    <button type="button" class="pw-eye" data-for="${id}" aria-label="Tampilkan kata sandi">👁️</button></div>`;
}
function bindPwToggles(root) {
  $$('.pw-eye', root).forEach(b => (b.onclick = () => {
    const inp = $('#' + b.dataset.for); const show = inp.type === 'password';
    inp.type = show ? 'text' : 'password';
    b.textContent = show ? '🙈' : '👁️';
    b.setAttribute('aria-label', show ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi');
  }));
}

/* ───────── Lupa kata sandi ───────── */
function renderForgot(card, prefill = '') {
  let email = prefill;
  const back = () => renderAuth();
  const step1 = () => {
    card.innerHTML = `
      <button class="link-btn" id="backBtn" style="font-size:13px">← Kembali ke Masuk</button>
      <h2 class="h2" style="margin-top:12px">Lupa kata sandi?</h2>
      <p class="muted" style="margin:6px 0 0">Masukkan email akunmu. Kami akan mengirim kode 6 digit untuk membuat kata sandi baru.</p>
      <form id="fgForm" novalidate>
        <div class="field"><label for="fgEmail">Email</label><input id="fgEmail" class="input" type="email" inputmode="email" autocomplete="email" value="${esc(email)}" placeholder="nama@email.com"></div>
        <button class="btn block" id="fgBtn" type="submit">Kirim kode</button>
      </form>`;
    $('#backBtn').onclick = back;
    $('#fgForm').onsubmit = async e => {
      e.preventDefault();
      email = $('#fgEmail').value.trim();
      const btn = $('#fgBtn'); btn.disabled = true; btn.innerHTML = '<span class="spinner"></span>';
      try {
        const r = await api('/auth', { method: 'POST', body: { action: 'forgot', email } });
        toast(r.message, 'ok');
        step2(r.devCode);
      } catch (err) { toast(err.message, 'err'); btn.disabled = false; btn.textContent = 'Kirim kode'; }
    };
  };
  const step2 = devCode => {
    card.innerHTML = `
      <button class="link-btn" id="backBtn" style="font-size:13px">← Kembali ke Masuk</button>
      <h2 class="h2" style="margin-top:12px">Buat kata sandi baru</h2>
      <p class="muted" style="margin:6px 0 0">Kode dikirim ke <b style="color:var(--text)">${esc(email)}</b>. Berlaku 15 menit — cek juga folder Spam.</p>
      ${devCode ? `<p class="dim">Mode dev: kode = <b>${devCode}</b></p>` : ''}
      <form id="rsForm" novalidate>
        <div class="field"><label for="rsCode">Kode 6 digit</label>
          <input id="rsCode" class="input" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="••••••" style="letter-spacing:10px;font-family:var(--num);font-size:22px;text-align:center"></div>
        <div class="field"><label for="rsPass">Kata sandi baru</label>${pwInput('rsPass', 'Minimal 6 karakter', 'new-password')}</div>
        <div class="field"><label for="rsPass2">Ulangi kata sandi baru</label>${pwInput('rsPass2', 'Ketik ulang', 'new-password')}</div>
        <button class="btn block" id="rsBtn" type="submit">Simpan & Masuk</button>
        <p class="dim" style="text-align:center;margin:0">Tidak menerima kode? <button type="button" class="link-btn" id="resendBtn">Kirim ulang</button></p>
      </form>`;
    bindPwToggles(card);
    $('#backBtn').onclick = back;
    $('#resendBtn').onclick = step1;
    $('#rsCode').oninput = e => (e.target.value = e.target.value.replace(/\D/g, ''));
    $('#rsForm').onsubmit = async e => {
      e.preventDefault();
      const code = $('#rsCode').value, p1 = $('#rsPass').value, p2 = $('#rsPass2').value;
      if (code.length !== 6) return toast('Kode harus 6 digit', 'err');
      if (p1.length < 6) return toast('Kata sandi minimal 6 karakter', 'err');
      if (p1 !== p2) return toast('Kedua kata sandi tidak sama', 'err');
      const btn = $('#rsBtn'); btn.disabled = true; btn.innerHTML = '<span class="spinner"></span>';
      try {
        const data = await api('/auth', { method: 'POST', body: { action: 'reset', email, code, password: p1 } });
        session.set(data.token, data.user);
        toast('Kata sandi berhasil diganti. Selamat datang kembali!', 'ok');
        location.hash = '#/';
      } catch (err) { toast(err.message, 'err'); btn.disabled = false; btn.textContent = 'Simpan & Masuk'; }
    };
  };
  step1();
}

/* ───────── Jumlah bank soal (publik) ───────── */
function renderBank(bank) {
  const el = $('#bankCard'); if (!el || !bank) return;
  el.innerHTML = `
    <div class="bank-row">
      <div class="bank-big"><span class="bank-ico">📚</span><div><div class="bank-num" id="bankNum">0</div><div class="dim">soal tersedia untuk semua pengguna</div></div></div>
      <div class="bank-stats">
        <div><b>${fmt(bank.seed)}</b><span class="dim">bank inti</span></div>
        <div><b class="grad-text">${fmt(bank.generated)}</b><span class="dim">dari berita</span></div>
        <div><b style="color:var(--green)">+${fmt(bank.today)}</b><span class="dim">baru hari ini</span></div>
      </div>
    </div>`;
  countUp($('#bankNum'), bank.total, 1000);
  $$('[data-count]').forEach(c => { const n = bank.byCategory?.[c.dataset.count]; if (n != null) c.textContent = `${fmt(n)} soal`; });
}

/* ───────── Beranda ───────── */
async function renderHome() {
  const u = session.user;
  const hour = new Date().getHours();
  const greet = hour < 11 ? 'Selamat pagi' : hour < 15 ? 'Selamat siang' : hour < 19 ? 'Selamat sore' : 'Selamat malam';
  app.innerHTML = `
  <section class="hello fade-in">
    <div class="glass hero-card tilt">
      <p class="dim" style="margin:0">${greet} 👋</p>
      <h1 class="h1">${u ? esc(u.name.split(' ')[0]) : 'Tamu'}, siap latihan hari ini?</h1>
      <p class="muted" style="margin:0 0 16px">${u?.target ? `Target: <b style="color:var(--text)">${esc(u.target)}</b> · ` : ''}Konsisten 15 menit sehari lebih baik dari 3 jam sekali seminggu.</p>
      <div class="row wrap"><a class="btn" href="#/latihan">🚀 Mulai Latihan</a><a class="btn ghost" href="#/latihan?mode=game&category=campuran&difficulty=normal">🎮 Arena Cepat</a><a class="btn ghost" href="#/duel">⚔️ Duel</a></div>
    </div>
    <div class="glass card" id="levelCard">
      ${session.loggedIn ? '<div class="skeleton" style="height:120px"></div>' : `
        <h3 class="h2">👀 Mode Tamu</h3><p class="muted">Kamu hanya bisa melihat-lihat: latihan, simulasi, dan sebagian besar materi terkunci. Daftar gratis untuk mulai latihan, menyimpan progres, dan masuk peringkat.</p>
        <div class="row wrap"><button class="btn sm" id="toLogin">Daftar gratis</button><a class="btn ghost sm" href="#/langganan">Lihat paket</a></div>`}
    </div>
  </section>

  ${subBanner() ? `<section class="section">${subBanner()}</section>` : upgradeNudge() ? `<section class="section">${upgradeNudge()}</section>` : ''}
  ${adSlot('home')}
  <section class="section" id="onlineBox" hidden></section>

  <section class="section" id="todayStats" ${session.loggedIn ? '' : 'hidden'}>
    <div class="grid g4">
      ${['Soal hari ini', 'Akurasi hari ini', 'Soal minggu ini', 'Poin bulan ini'].map(l => `<div class="glass stat"><div class="v">–</div><div class="l">${l}</div></div>`).join('')}
    </div>
  </section>

  <section class="section">
    <div class="section-head"><h2 class="h2">📖 Materi terbaru</h2><a href="#/materi">Semua materi →</a></div>
    <div class="mat-strip" id="matStrip"><div class="skeleton" style="height:120px"></div></div>
  </section>

  <section class="section">
    <div class="section-head"><h2 class="h2">Pilih mode belajar</h2></div>
    <div class="quick">
      <a class="glass mode-card tilt" href="#/latihan?mode=pg"><span class="mode-icon mi-pg">📝</span><span><b>Pilihan Ganda</b><br><span class="dim">Simulasi ujian A–D + pembahasan</span></span></a>
      <a class="glass mode-card tilt" href="#/latihan?mode=game"><span class="mode-icon mi-game">🎮</span><span><b>Arena Game</b><br><span class="dim">Nyawa, combo, power-up</span></span></a>
      <a class="glass mode-card tilt" href="#/latihan?mode=essay"><span class="mode-icon mi-essay">✍️</span><span><b>Esai + Koreksi</b><br><span class="dim">Jawab sendiri, dikoreksi maksudnya</span></span></a>
      <a class="glass mode-card tilt" href="#/latihan?mode=interaktif"><span class="mode-icon mi-visual">🧩</span><span><b>Interaktif Visual</b><br><span class="dim">Susun, cocokkan, bangun grafik</span></span></a>
    </div>
  </section>

  <section class="section"><div class="glass bank-card" id="bankCard"><div class="skeleton" style="height:56px"></div></div></section>

  <section class="section">
    <div class="section-head"><h2 class="h2">Materi tes</h2><a href="#/latihan">Lihat semua →</a></div>
    <div class="cat-grid">
      ${CATEGORIES.slice(1).map(c => `
        <a class="glass cat-card has-img tilt" href="#/latihan?category=${c.key}">
          <span class="cat-img"><img src="/img/cat/${c.key}.svg" alt="" loading="lazy"></span>
          <b>${c.name}</b><small>${c.tags}${c.fresh ? ' · <span class="chip new" style="padding:1px 6px">BARU</span>' : ''}</small>
          <span class="cat-count" data-count="${c.key}"></span>
        </a>`).join('')}
    </div>
  </section>

  <section class="section grid md-g2">
    <div class="glass card">
      <div class="section-head"><h2 class="h2">📰 Isu terkini</h2><a href="#/latihan?category=isu&fresh=1">Latihan isu →</a></div>
      <div id="newsList"><div class="skeleton" style="height:160px"></div></div>
    </div>
    <div class="glass card">
      <div class="section-head"><h2 class="h2">🏆 Top minggu ini</h2><a href="#/peringkat">Semua →</a></div>
      <div id="lbMini"><div class="skeleton" style="height:160px"></div></div>
    </div>
  </section>

  ${canKantor() ? `<section class="section"><a class="glass card row tilt office-card" href="#/kantor" style="gap:14px"><span style="font-size:34px">🏢</span>
    <div style="flex:1"><b>Kantor Live SiapLolos</b><div class="dim">Lihat kantor 3D: siapa yang sedang latihan, duel, membaca, atau rehat ngopi</div></div><span class="grad-text" style="font-weight:800">Masuk →</span></a></section>` : ''}

  <section class="section"><a class="glass card row tilt" href="#/alur" style="gap:14px"><span style="font-size:30px">🧭</span>
    <div style="flex:1"><b>Alur CPNS 2026</b><div class="dim">Panduan langkah demi langkah: buat akun SSCASN, login MFA, pilih formasi, unggah dokumen, sampai kartu ujian</div></div><span class="grad-text" style="font-weight:800">→</span></a></section>

  <section class="section"><a class="glass card row tilt" href="#/teknologi" style="gap:14px"><span style="font-size:30px">⚙️</span>
    <div style="flex:1"><b>Teknologi di balik SiapLolos</b><div class="dim">Vercel, GitHub, Firebase, Apps Script, Gemini, dan lainnya</div></div><span class="grad-text" style="font-weight:800">→</span></a></section>`;

  $('#toLogin')?.addEventListener('click', () => { session.clear(); location.hash = '#/login'; });
  onlineWidget($('#onlineBox'));
  bindAdSlots();
  bindUpgradeNudge();

  getMaterials().then(d => {
    const el = $('#matStrip'); if (!el) return;
    const list = (d.daily.length ? d.daily : d.core).slice(0, 6);
    const isDaily = d.daily.length > 0;
    el.innerHTML = list.map(m => {
      const c = catByKey[m.category] || {};
      const fb = `/img/cat/${catByKey[m.category] ? m.category : 'isu'}.svg`;
      const isToday = isDaily && m.day === new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
      return `<a class="glass mat-mini has-img ${m.basis === 'dasar' ? 'is-dasar' : ''}" href="#/materi?id=${encodeURIComponent(m.id)}">
        <span class="mm-img"><img src="${esc(m.cover || fb)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.onerror=null;this.src='${fb}'">
          <span class="mm-cat">${c.ico || '📘'} ${esc(c.name || '')}</span>${isToday ? '<span class="mm-new">BARU</span>' : ''}</span>
        <span class="mm-body"><b>${esc(m.title)}</b>${m.highlight ? `<span class="mm-hl">✨ ${esc(m.highlight)}</span>` : ''}</span></a>`;
    }).join('') + (isDaily ? '' : '<div class="dim" style="align-self:center;padding:0 8px">Materi harian dari berita muncul setiap pagi 06.00 WIB</div>');
  }).catch(() => { const el = $('#matStrip'); if (el) el.innerHTML = ''; });

  getInfo().then(d => {
    renderBank(d.bank);
    const el = $('#newsList'); if (!el) return;
    el.innerHTML = d.items.length ? d.items.slice(0, 5).map(n => `
      <a class="news-item" href="${esc(n.link)}" target="_blank" rel="noopener">${newsThumb(n)}<div style="min-width:0">
        <span class="nt">${esc(n.title)}</span>
        <div class="dim">${esc(n.source || '')} · ${timeAgo(n.date)}</div></div></a>`).join('')
      : `<div class="empty">Berita belum tersedia. Soal isu terkini dibuat otomatis setiap pagi.</div>`;
  }).catch(() => { const el = $('#newsList'); if (el) el.innerHTML = '<div class="empty">Gagal memuat berita.</div>'; });

  cachedApi('/leaderboard?period=week', 30000).then(d => {
    const el = $('#lbMini'); if (!el) return;
    el.innerHTML = d.top.length ? d.top.slice(0, 5).map(r => `
      <div class="lb-row ${r.me ? 'me' : ''}"><span class="rank ${r.rank <= 3 ? 'r' + r.rank : ''}">${r.rank}</span>${avatar(r, 'md')}
      <b style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(r.name)}</b><span class="dim">${r.accuracy}%</span><b style="font-family:var(--num)">${fmt(r.points)}</b></div>`).join('')
      : '<div class="empty">Belum ada peserta minggu ini. Jadilah yang pertama! 🚀</div>';
  }).catch(() => {});

  if (session.loggedIn) {
    cachedApi('/stats', 60000).then(s => {
      const lc = $('#levelCard'); if (!lc) return;
      lc.innerHTML = `
        <div class="row between"><div class="streak"><span class="flame">🔥</span><div><div style="font-family:var(--num);font-size:28px;font-weight:700;line-height:1">${s.streak}</div><div class="dim">hari beruntun</div></div></div>
        <div style="text-align:right"><div class="dim">Level</div><div class="grad-text" style="font-family:var(--num);font-size:30px;font-weight:700;line-height:1">${s.level.level}</div></div></div>
        <div style="margin-top:16px" class="row between dim"><span>${fmt(s.level.points)} poin</span><span>${fmt(s.level.next)} untuk level ${s.level.level + 1}</span></div>
        <div class="xp-bar" style="margin-top:6px"><i style="width:0"></i></div>
        ${s.tips[0] ? `<p class="dim" style="margin:12px 0 0">💡 ${esc(s.tips[0].text)}</p>` : ''}`;
      requestAnimationFrame(() => { const b = $('.xp-bar i', lc); if (b) b.style.width = Math.max(3, s.level.progress) + '%'; });
      const vals = [s.summary.today.questions, s.summary.today.accuracy, s.summary.week.questions, s.summary.month.points];
      $$('#todayStats .v').forEach((el, i) => { countUp(el, vals[i]); if (i === 1) setTimeout(() => (el.textContent = vals[i] + '%'), 950); });
    }).catch(() => {});
  }
}

/* Thumbnail berita: foto dari sumber bila ada, kalau tidak ilustrasi topik + logo media */
function newsThumb(n) {
  const cat = catByKey[n.cat] ? n.cat : 'isu';
  const fav = n.site ? `<img class="fav" src="https://www.google.com/s2/favicons?domain=${encodeURIComponent(n.site)}&sz=64" alt="" loading="lazy" onerror="this.remove()">` : '';
  const fb = `<img src="/img/cat/${cat}.svg" alt="" loading="lazy">${fav}`;
  return `<span class="news-thumb">${n.image
    ? `<img src="${esc(n.image)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.parentNode.innerHTML='<img src=&quot;/img/cat/${cat}.svg&quot; alt=&quot;&quot;>'">`
    : fb}</span>`;
}

/* ───────── Foto profil ───────── */
function loadImage(file) {
  return new Promise((ok, no) => {
    const url = URL.createObjectURL(file); const img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); ok(img); };
    img.onerror = () => { URL.revokeObjectURL(url); no(new Error('File bukan gambar yang didukung. Coba JPG atau PNG.')); };
    img.src = url;
  });
}
// Editor foto: geser untuk memposisikan, zoom pakai slider / scroll / cubit 2 jari
function openCropper(img) {
  return new Promise(resolve => {
    const S = 280, OUT = 256;
    let done = false;
    const closeSheet = sheet(`
      <div class="row between"><h3 class="h2">✂️ Atur foto profil</h3><span class="dim">Geser & zoom</span></div>
      <div class="crop-stage" id="cropStage"><canvas id="cropCv" width="${S * 2}" height="${S * 2}"></canvas><div class="crop-mask"></div></div>
      <div class="crop-ctl">
        <button class="btn ghost sm" id="czOut" aria-label="Perkecil">−</button>
        <input type="range" id="cropZoom" min="1" max="4" step="0.01" value="1" aria-label="Zoom">
        <button class="btn ghost sm" id="czIn" aria-label="Perbesar">+</button>
        <button class="btn ghost sm" id="cRot" aria-label="Putar">⟳</button>
      </div>
      <div class="row" style="gap:8px;margin-top:12px"><button class="btn ghost" id="cCancel" style="flex:1">Batal</button><button class="btn" id="cSave" style="flex:2">💾 Simpan foto</button></div>`,
    (el, close) => {
      const cv = $('#cropCv', el), ctx = cv.getContext('2d'), stage = $('#cropStage', el), zoom = $('#cropZoom', el);
      let rot = 0, z = 1, ox = 0, oy = 0;
      const dims = () => rot % 180 ? [img.naturalHeight, img.naturalWidth] : [img.naturalWidth, img.naturalHeight];
      const base = () => { const [w, h] = dims(); return S / Math.min(w, h); };
      const clamp = () => {
        const [w, h] = dims(), k = base() * z;
        const mx = Math.max(0, (w * k - S) / 2), my = Math.max(0, (h * k - S) / 2);
        ox = Math.max(-mx, Math.min(mx, ox)); oy = Math.max(-my, Math.min(my, oy));
      };
      const paint = (c, size) => {
        const f = size / S, k = base() * z * f;
        c.save(); c.fillStyle = '#fff'; c.fillRect(0, 0, size, size);
        c.translate(size / 2 + ox * f, size / 2 + oy * f); c.rotate(rot * Math.PI / 180);
        c.drawImage(img, -img.naturalWidth * k / 2, -img.naturalHeight * k / 2, img.naturalWidth * k, img.naturalHeight * k);
        c.restore();
      };
      const draw = () => { clamp(); paint(ctx, S * 2); };
      const setZ = (v, keep = true) => { const nz = Math.max(1, Math.min(4, v)); if (keep) { ox *= nz / z; oy *= nz / z; } z = nz; zoom.value = z; draw(); };
      draw();
      zoom.oninput = () => setZ(+zoom.value);
      $('#czIn', el).onclick = () => setZ(z + 0.25);
      $('#czOut', el).onclick = () => setZ(z - 0.25);
      $('#cRot', el).onclick = () => { rot = (rot + 90) % 360; ox = oy = 0; draw(); };
      stage.addEventListener('wheel', e => { e.preventDefault(); setZ(z * (e.deltaY < 0 ? 1.08 : 0.93)); }, { passive: false });
      const pts = new Map(); let pinch = null;
      stage.addEventListener('pointerdown', e => { stage.setPointerCapture(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); });
      stage.addEventListener('pointermove', e => {
        const prev = pts.get(e.pointerId); if (!prev) return;
        const cur = { x: e.clientX, y: e.clientY }; pts.set(e.pointerId, cur);
        if (pts.size === 2) {
          const [a, b] = [...pts.values()], d = Math.hypot(a.x - b.x, a.y - b.y);
          if (pinch) setZ(z * d / pinch); pinch = d;
        } else { const r = stage.getBoundingClientRect().width / S; ox += (cur.x - prev.x) / r; oy += (cur.y - prev.y) / r; draw(); }
      });
      const up = e => { pts.delete(e.pointerId); if (pts.size < 2) pinch = null; };
      stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
      const finish = v => { if (done) return; done = true; close(); resolve(v); };
      $('#cCancel', el).onclick = () => finish(null);
      $('#cSave', el).onclick = () => {
        const out = document.createElement('canvas'); out.width = out.height = OUT;
        paint(out.getContext('2d'), OUT);
        let d = null; for (const q of [0.88, 0.78, 0.62, 0.45, 0.35]) { d = out.toDataURL('image/jpeg', q); if (d.length < 120000) break; }
        finish(d);
      };
    });
    // tutup lewat klik latar = batal
    const bd = document.querySelector('.sheet-backdrop:last-of-type');
    if (bd) bd.addEventListener('click', () => { if (!done) { done = true; resolve(null); } });
    void closeSheet;
  });
}
function bindPhoto() {
  const file = $('#pfFile'); if (!file) return;
  const pick = () => file.click();
  $('#pfPick').onclick = pick; $('#pfUp').onclick = pick;
  file.onchange = async () => {
    const f = file.files[0]; file.value = ''; if (!f) return;
    let img;
    try {
      if (f.size > 15 * 1024 * 1024) throw new Error('Foto terlalu besar (maks 15 MB)');
      img = await loadImage(f);
    } catch (e) { return toast(e.message, 'err'); }
    const image = await openCropper(img);
    if (!image) return;
    const btn = $('#pfUp'); btn.disabled = true; btn.innerHTML = '<span class="spinner"></span> Mengunggah…';
    try {
      const r = await api('/presence?op=avatar', { method: 'POST', body: { image } });
      session.patch({ avatar: r.avatar });
      toast('Foto profil diperbarui 🎉', 'ok');
      paintAvatarBtn(); renderProfile(); refreshPresence();
    } catch (e) { toast(e.message, 'err'); btn.disabled = false; btn.textContent = '📷 Coba lagi'; }
  };
  const del = $('#pfDel');
  if (del) del.onclick = async () => {
    if (!confirmDelete()) return;
    del.disabled = true;
    try { await api('/presence?op=avatar', { method: 'DELETE' }); session.patch({ avatar: null }); toast('Foto profil dihapus'); paintAvatarBtn(); renderProfile(); }
    catch (e) { toast(e.message, 'err'); del.disabled = false; }
  };
}
function confirmDelete() {
  const b = $('#pfDel');
  if (b.dataset.sure) return true;
  b.dataset.sure = '1'; b.textContent = 'Yakin hapus?'; setTimeout(() => { if (b.isConnected) { delete b.dataset.sure; b.textContent = 'Hapus'; } }, 3000);
  return false;
}
// sinkronkan foto dari server (mis. diganti di perangkat lain)
function syncAvatar() {
  if (!session.loggedIn) return;
  api('/presence?op=avatar&me=1').then(r => { if ((r.avatar || null) !== (session.user?.avatar || null)) { session.patch({ avatar: r.avatar }); paintAvatarBtn(); } }).catch(() => {});
}

/* ───────── Profil ───────── */
function renderProfile() {
  const u = session.user;
  if (!u) {
    app.innerHTML = `<div class="glass card empty fade-in"><div style="font-size:48px">👤</div><h2 class="h2">Kamu sedang dalam Mode Tamu</h2>
      <p class="muted">Progres latihan tidak disimpan. Buat akun gratis untuk evaluasi & peringkat.</p>
      <button class="btn" id="toLogin">Daftar / Masuk</button></div>`;
    $('#toLogin').onclick = () => { session.clear(); location.hash = '#/login'; };
    return;
  }
  app.innerHTML = `
  <section class="stack fade-in">
    <div class="glass card tilt row" style="gap:16px">
      <div class="prof-photo">
        <button class="prof-av" id="pfPick" aria-label="Ganti foto profil">${avatar(u, 'xl')}<span class="prof-cam">📷</span></button>
        <input type="file" id="pfFile" accept="image/jpeg,image/png,image/webp,image/heic,image/*" hidden>
      </div>
      <div style="min-width:0"><h1 class="h2" style="font-size:22px">${esc(u.name)}</h1><div class="dim">${esc(u.email)}</div>
      <div class="row wrap" style="margin-top:6px">${u.target ? `<span class="chip">🎯 ${esc(u.target)}</span>` : ''}${u.admin ? '<span class="chip new">Admin</span>' : ''}</div>
      <div class="row wrap" style="margin-top:10px;gap:6px"><button class="btn sm" id="pfUp">📷 ${u.avatar ? 'Ganti foto' : 'Pasang foto'}</button>${u.avatar ? '<button class="btn ghost sm" id="pfDel">Hapus</button>' : ''}</div></div>
    </div>
    <a class="glass card row tilt sub-card ${tierNow()}" href="#/langganan" style="gap:14px">
      <span class="sub-ico">${TIER_ICO[tierNow()]}</span>
      <div style="flex:1;min-width:0"><b>Paket ${TIER_NAME[tierNow()]}</b><div class="dim">${u.admin ? 'Admin memiliki akses penuh' : tierNow() === 'free' ? 'Upgrade ke Plus/Pro untuk latihan tanpa batas & semua simulasi' : `Aktif sampai ${untilText(u.until)}`}</div></div>
      <span class="grad-text" style="font-weight:800">${tierNow() === 'free' ? 'Upgrade →' : u.admin ? 'Lihat →' : 'Kelola →'}</span></a>
    <div class="grid g3" id="profStats">${['Total soal', 'Akurasi', 'Total poin'].map(l => `<div class="glass stat"><div class="v">–</div><div class="l">${l}</div></div>`).join('')}</div>
    ${u.admin ? `
    <div class="glass card">
      <h2 class="h2">⚙️ Panel Admin</h2>
      <a class="glass card row tilt" href="#/iklan" style="gap:14px;margin:12px 0 0"><span style="font-size:30px">📢</span>
        <div style="flex:1"><b>Iklan & Promosi</b><div class="dim">Pasang banner promosi di beranda dan pantau berapa kali tampil & diklik</div></div><span class="grad-text" style="font-weight:800">Buka →</span></a>
      <a class="glass card row tilt" href="#/command" style="gap:14px;margin:12px 0"><span style="font-size:30px">🏢</span>
        <div style="flex:1"><b>Kantor Live / Command Center</b><div class="dim">Khusus admin — beri akses ke pengguna tertentu lewat Kelola akun di bawah</div></div><span class="grad-text" style="font-weight:800">Buka →</span></a>
      <p class="muted" style="margin:6px 0 12px">Buat soal & materi baru dari berita hari ini (Gemini). Keduanya juga berjalan otomatis setiap hari pukul 06.00 WIB.</p>
      <div id="sysStatus" class="dim">Memuat status…</div>
      <div class="gen-pick">
        <div class="row between wrap" style="gap:6px"><b>🧭 Basis soal & materi</b><span class="dim" id="genBasisInfo"></span></div>
        <div class="pill-group" id="genBasis" style="margin:8px 0 12px">
          <button class="pill" data-gb="campuran">🔀 Campuran</button><button class="pill" data-gb="dasar">📚 Pengetahuan dasar</button><button class="pill" data-gb="terkini">🗞️ Update terkini</button>
        </div>
        <div class="row between wrap" style="gap:6px"><b>🎯 Topik yang di-generate</b><span class="dim" id="genPickInfo"></span></div>
        <div class="pill-group" id="genCats" style="margin-top:8px">
          <button class="pill" data-gc="auto">🔄 Otomatis</button>
          ${CATEGORIES.slice(1).map(c => `<button class="pill" data-gc="${c.key}">${c.ico} ${c.name.replace(/ \(.*\)/, '').replace(' & Berita', '').replace(' & Regulasi Keuangan', '').replace(' & Moneter', '').replace(' & AKHLAK', '').replace(' & Digital', '').replace(' & Keuangan', '')}</button>`).join('')}
        </div>
      </div>
      <div class="gen-grid">
        <button class="gen-btn" data-gen="soal"><span class="gi">📝</span><span><b>Generate Soal</b><small>10 soal × 4 topik (PG, esai, interaktif)</small></span></button>
        <button class="gen-btn" data-gen="materi"><span class="gi">📖</span><span><b>Generate Materi</b><small>1 materi bacaan × 4 topik</small></span></button>
      </div>
      <p class="dim" style="margin:8px 0 0">💡 Jalankan satu per satu, beri jeda ±1 menit agar kuota Gemini tidak cepat habis.</p>
      <pre id="genOut" class="dim" style="white-space:pre-wrap;margin:12px 0 0"></pre><div id="genLinks"></div>
      <div class="ref-admin" id="disgBox"><div class="row between wrap" style="gap:8px"><b>🎭 Samarkan opsi jawaban</b><span class="dim" id="disgStat">memuat…</span></div>
        <p class="dim" style="margin:6px 0 10px;font-size:12.5px">Mencari soal yang jawabannya ketahuan karena kalimatnya paling panjang, lalu Gemini menulis ulang opsi pengecoh agar panjang & gayanya setara. Berjalan juga otomatis setiap hari (±40 soal).</p>
        <div class="disg-track"><i id="disgBar"></i></div>
        <div class="row wrap" style="gap:8px;margin-top:10px"><button class="btn sm" id="disgRun">▶️ Samarkan sekarang</button><button class="btn sm ghost" id="disgStop" hidden>⏹️ Berhenti</button></div>
        <p class="dim" id="disgOut" style="margin:8px 0 0;font-size:12.5px"></p></div>
    </div>
    ${quotaCard()}
    ${adminPayCard()}
    <div class="glass card" id="accCard">
      <div class="row between wrap" style="gap:10px"><h2 class="h2" style="margin:0">👥 Kelola akun</h2><span class="chip" id="accTotal">…</span></div>
      <p class="muted" style="margin:6px 0 10px">Daftar semua akun terdaftar. Admin bisa mengganti kata sandi akun mana pun tanpa kode email, menghapus akun beserta riwayat latihan & peringkatnya, atau memberi/mencabut akses 🏢 Kantor Live.</p>
      <div class="row" style="gap:8px"><input class="input" id="accQ" placeholder="Cari nama atau email…" style="flex:1"><button class="btn ghost sm" id="accReload" title="Muat ulang">↻</button></div>
      <div id="accList" class="acc-list"><div class="skeleton" style="height:120px"></div></div>
    </div>
    <div class="glass card">
      <h2 class="h2">🎨 Tema default pengguna</h2>
      <p class="muted" style="margin:6px 0 10px">Tema yang dilihat pengguna baru & pengguna yang belum memilih tema sendiri. Pengguna tetap bisa mengganti tema lewat tombol 🎨.</p>
      <div class="theme-grid admin-theme" id="defTheme">${THEMES.map(t => `<button class="theme-opt" data-dt="${t.key}"><div class="theme-prev" style="background:${t.prev.bg}"><span class="card-mini" style="background:${t.prev.card}"></span><i style="width:40%;background:${t.prev.a}"></i><i style="width:25%;background:${t.prev.b}"></i></div><div class="theme-meta"><b>${t.ico} ${t.name}</b></div></button>`).join('')}</div>
      <div class="dim" id="defThemeInfo" style="margin-top:8px"></div>
      <div class="ref-admin" id="ttBox">
        <div class="row between wrap" style="gap:10px"><b>🕒 Tema otomatis sesuai jam</b>
          <label class="row" style="gap:8px;cursor:pointer"><input type="checkbox" class="switch" id="ttOn"><b id="ttOnTxt">Nonaktif</b></label></div>
        <p class="dim" style="margin:6px 0 10px;font-size:12.5px">Bila aktif, tema default berganti sendiri mengikuti jam di perangkat pengguna (menggantikan tema default di atas). Pengguna yang sudah memilih tema sendiri tidak terpengaruh.</p>
        <div class="tt-rows">${TIME_SLOTS.map(sl => `<div class="tt-row" data-slot="${sl.key}"><span class="tt-name">${sl.ico} ${sl.name}</span>
          <label class="tt-from">mulai <input class="input" type="number" min="0" max="23" value="${sl.from}" data-from> .00</label>
          <select class="input" data-theme>${THEMES.map(t => `<option value="${t.key}" ${t.key === sl.theme ? 'selected' : ''}>${t.ico} ${t.name}</option>`).join('')}</select></div>`).join('')}</div>
        <div class="row wrap" style="gap:8px;margin-top:10px;align-items:center"><button class="btn sm" id="ttSave">Simpan jadwal tema</button><span class="dim" id="ttNow" style="font-size:12.5px"></span></div>
      </div>
    </div>
    <div class="glass card">
      <div class="row between wrap" style="gap:10px"><h2 class="h2" style="margin:0">🤖 Mentor AI di materi</h2>
        <label class="row" style="gap:8px;cursor:pointer"><input type="checkbox" class="switch" id="tutorOn"><b id="tutorOnTxt">…</b></label></div>
      <p class="muted" style="margin:6px 0 10px">Mentor AI memakai kuota Gemini yang sama dengan generate. Matikan bila kuota sedang menipis. Jawaban untuk 4 pertanyaan saran disimpan dan dipakai ulang untuk semua pengguna, jadi tidak memakai kuota lagi dan tidak mengurangi jatah harian.</p>
      <div class="dim psi-lbl">Batas pertanyaan paket Plus per hari (Free: 3 · Pro: 3× Plus, min. 60)</div>
      <div class="pill-group" id="tutorDaily">${[5, 10, 20, 40, 60].map(n => `<button class="pill" data-td="${n}">${n}</button>`).join('')}</div>
      <div class="dim" id="tutorInfo" style="margin-top:8px"></div>
    </div>
    <div class="glass card">
      <h2 class="h2">🧹 Hapus soal massal</h2>
      <p class="muted" style="margin:6px 0 10px">Hapus 100–200 soal hasil generate secara acak. Topik dengan soal <b>paling banyak</b> akan paling banyak dikurangi, agar jumlah soal antar topik lebih seimbang. Soal bawaan (inti) tidak ikut terhapus.</p>
      <div class="row" style="gap:12px;align-items:center"><input type="range" id="purgeN" min="100" max="200" step="10" value="100" style="flex:1;accent-color:var(--cyan)"><b id="purgeNT" style="font-family:var(--num);min-width:72px;text-align:right">100 soal</b></div>
      <div class="row wrap" style="gap:8px;margin-top:10px"><button class="btn ghost sm" id="purgePlan">👀 Lihat rencana</button><button class="btn danger sm" id="purgeGo">🗑️ Hapus soal</button></div>
      <div id="purgeOut" style="margin-top:10px"></div>
    </div>
    <div class="glass card"><div class="row between"><h2 class="h2">💬 Kritik & Saran</h2><span class="chip" id="fbUnread">…</span></div>
      <p class="dim" style="margin:4px 0 10px">Pesan dari pengguna. Salinannya juga masuk ke Google Sheet, tab "Kritik &amp; Saran".</p>
      <div id="fbList"><div class="skeleton" style="height:80px"></div></div></div>` : ''}
    <div class="glass card">
      <h2 class="h2">Tentang akun</h2>
      <p class="muted" style="margin:6px 0 0">Akun tersimpan aman di Google Sheet melalui Google Apps Script (kata sandi di-hash). Riwayat latihan tersimpan di Firebase.</p>
    </div>
    <button class="glass card row tilt" id="profTheme" style="gap:14px;text-align:left;width:100%"><span style="font-size:28px">🎨</span>
      <div style="flex:1"><b>Tema tampilan</b><div class="dim" id="profThemeName"></div></div><span class="grad-text" style="font-weight:800">Ganti →</span></button>
    <div class="glass card"><div class="row" style="gap:14px"><span style="font-size:26px">✨</span>
      <div style="flex:1"><b>Animasi latar</b><div class="dim">Pilih Hemat bila terasa lag di HP. Otomatis: <span id="fxAutoName"></span></div></div></div>
      <div class="pill-group" id="fxPick" style="margin-top:10px">
        <button class="pill" data-fx="auto">🤖 Otomatis</button>${FX_LEVELS.map(f => `<button class="pill" data-fx="${f.key}" title="${f.desc}">${{ full: '🚀', lite: '🍃', off: '⏸️' }[f.key]} ${f.name}</button>`).join('')}
      </div></div>
    <label class="glass card row" style="gap:14px;cursor:pointer"><span style="font-size:26px">🟢</span>
      <div style="flex:1"><b>Tampilkan saya di daftar online</b><div class="dim">Matikan jika ingin belajar tanpa terlihat orang lain</div></div>
      <input type="checkbox" id="onlineToggle" class="switch" ${isHidden() ? '' : 'checked'}></label>
    ${canKantor() ? '<a class="btn ghost block" href="#/kantor">🏢 Kantor Live</a>' : ''}
    <a class="btn ghost block" href="#/peringkat">🏆 Papan peringkat</a>
    <a class="btn ghost block" href="#/teknologi">⚙️ Teknologi di balik SiapLolos</a>
    <p style="text-align:center;margin:10px 0 0">${legalLinks('sm')}</p>
    <button class="btn ghost block" id="logoutBtn">Keluar</button>
  </section>`;
  const tn = () => { const t = THEMES.find(x => x.key === currentTheme()); $('#profThemeName') && ($('#profThemeName').textContent = `${t.ico} ${t.name} — ${t.desc}`); };
  $('#onlineToggle').onchange = e => { setHidden(!e.target.checked); toast(e.target.checked ? 'Kamu terlihat online' : 'Status online disembunyikan', 'ok'); };
  tn(); $('#profTheme').onclick = openThemePicker; window.addEventListener('theme:change', tn);
  bindPhoto();
  const paintFx = () => { $$('#fxPick [data-fx]').forEach(b => b.classList.toggle('on', b.dataset.fx === fxChoice())); const a = $('#fxAutoName'); if (a) a.textContent = FX_LEVELS.find(f => f.key === autoFx()).name; };
  $$('#fxPick [data-fx]').forEach(b => (b.onclick = () => { setFx(b.dataset.fx); paintFx(); toast('Animasi latar: ' + b.textContent.trim(), 'ok'); }));
  paintFx();
  $('#logoutBtn').onclick = async () => {
    $('#logoutBtn').disabled = true;
    await Promise.race([api('/duel', { method: 'POST', body: { action: 'leaveAll' } }).catch(() => {}), new Promise(r => setTimeout(r, 2500))]);   // keluar dari room duel yang masih diikuti
    session.clear(); toast('Kamu telah keluar'); location.hash = '#/login';
  };
  cachedApi('/stats', 60000).then(s => {
    const v = [s.summary.allTime.questions, s.summary.allTime.accuracy, s.summary.allTime.points];
    $$('#profStats .v').forEach((el, i) => (el.textContent = i === 1 ? v[i] + '%' : fmt(v[i])));
  }).catch(() => {});
  if (u.admin) {
    const loadStatus = () => api('/news?fresh=' + Date.now()).then(d => {
      const st = d.status; const lg = st.lastGenerate;
      $('#sysStatus').innerHTML = `Firebase: <b>${st.firebase ? '✅ aktif' : '⚠️ memori'}</b> · AI: <b>${st.ai ? '✅ aktif' : '⚠️ belum diatur'}</b> · Soal hasil generate: <b>${fmt(st.generatedQuestions)}</b><br>
        ${st.models?.length ? `Model AI (bergiliran): ${st.models.map(m => `<b>${esc(m.id)}</b>${m.restUntil ? ` <span style="color:var(--amber)">⏸ istirahat s/d ${new Date(m.restUntil).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}</span>` : ' ✅'}`).join(' · ')}<br>` : ''}
        Terakhir generate${lg?.type && lg.type !== 'all' ? ' ' + lg.type : ''}: ${lg ? `${new Date(lg.at).toLocaleString('id-ID')} (${lg.total} soal, ${lg.materials || 0} materi)` : 'belum pernah'}`;
    }).catch(() => {});
    loadStatus();
    const TY = { saran: '💡 Saran', kritik: '🗣️ Kritik', bug: '🐞 Bug', pujian: '💖 Pujian' };
    const loadFb = () => api('/presence?op=feedback').then(d => {
      $('#fbUnread').textContent = `${d.unread} baru`;
      $('#fbList').innerHTML = d.items.length ? d.items.map(f => `
        <div class="fb-item ${f.done ? 'done' : ''}"><div class="row between wrap" style="gap:6px"><span class="row" style="gap:6px"><span class="chip">${TY[f.type] || f.type}</span>${f.rating ? `<span class="fb-rt">${'★'.repeat(f.rating)}${'☆'.repeat(5 - f.rating)}</span>` : ''}</span>
          <span class="dim">${esc(f.name)} · ${timeAgo(f.createdAt)}${f.page ? ' · ' + esc(f.page) : ''}</span></div>
          <p>${esc(f.message)}</p>
          <button class="btn ghost sm" data-fb="${esc(f.id)}" data-done="${f.done ? 0 : 1}">${f.done ? '↩️ Tandai belum dibaca' : '✓ Tandai sudah dibaca'}</button></div>`).join('')
        : '<div class="empty">Belum ada pesan masuk.</div>';
      $$('[data-fb]').forEach(b => (b.onclick = async () => { b.disabled = true; await api('/presence?op=feedback', { method: 'POST', body: { action: 'done', id: b.dataset.fb, done: b.dataset.done === '1' } }).catch(e => toast(e.message, 'err')); loadFb(); }));
    }).catch(e => { $('#fbList').innerHTML = `<div class="empty">${esc(e.message)}</div>`; });
    loadFb();
    // ── Tema default ──
    const paintDef = k => { $$('#defTheme [data-dt]').forEach(b => b.classList.toggle('on', b.dataset.dt === k)); const t = THEMES.find(x => x.key === k); $('#defThemeInfo').textContent = t ? `Default saat ini: ${t.ico} ${t.name}` : ''; };
    const readTT = () => ({ on: $('#ttOn').checked, slots: $$('#ttBox [data-slot]').map(r => ({ key: r.dataset.slot, from: +$('[data-from]', r).value, theme: $('[data-theme]', r).value })) });
    const paintTT = () => {
      const on = $('#ttOn').checked; $('#ttOnTxt').textContent = on ? 'Aktif' : 'Nonaktif';
      $('#ttBox .tt-rows').classList.toggle('off', !on);
      const tt = readTT(), sl = slotAt(tt), meta = TIME_SLOTS.find(x => x.key === sl?.key), th = THEMES.find(t => t.key === sl?.theme);
      $('#ttNow').textContent = on && sl ? `Sekarang (${new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}): ${meta?.ico} ${meta?.name} → ${th?.ico} ${th?.name}` : '';
    };
    getInfo(true).then(d => {
      paintDef(d?.settings?.defaultTheme || 'senja');
      const tt = d?.settings?.timeTheme;
      if (tt?.slots) { $('#ttOn').checked = !!tt.on; tt.slots.forEach(x => { const r = $(`#ttBox [data-slot="${x.key}"]`); if (r) { $('[data-from]', r).value = x.from; $('[data-theme]', r).value = x.theme; } }); }
      paintTT();
    }).catch(() => {});
    $('#ttOn').onchange = paintTT;
    $$('#ttBox input, #ttBox select').forEach(el => el.addEventListener('input', paintTT));
    $('#ttSave').onclick = async () => {
      const tt = readTT();
      try {
        await api('/presence?op=settings', { method: 'POST', body: { timeTheme: tt } });
        applyServerDefault(null, tt.on ? tt : null);
        toast(tt.on ? 'Jadwal tema disimpan — tema berganti otomatis sesuai jam' : 'Tema otomatis dinonaktifkan', 'ok');
      } catch (e) { toast(e.message, 'err'); }
    };
    $$('#defTheme [data-dt]').forEach(b => (b.onclick = async () => {
      const k = b.dataset.dt; b.disabled = true;
      try { await api('/presence?op=settings', { method: 'POST', body: { defaultTheme: k } }); paintDef(k); applyServerDefault(k); toast('Tema default disimpan untuk semua pengguna', 'ok'); }
      catch (e) { toast(e.message, 'err'); } finally { b.disabled = false; }
    }));
    bindQuotaCard();
    bindDisguise();
    bindAdminPayCard();
    // ── Kelola akun ──
    let accAll = [];
    const fmtD = ms => ms ? new Date(ms).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';
    const paintAcc = () => {
      const q = $('#accQ').value.trim().toLowerCase();
      const list = accAll.filter(u => !q || u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q));
      $('#accTotal').textContent = `${accAll.length} akun`;
      $('#accList').innerHTML = list.length ? list.map(u => `
        <div class="acc-row">
          ${avatar(u, 'md')}
          <div class="acc-main"><b>${esc(u.name)}${u.me ? ' <span class="chip sm">kamu</span>' : ''}${u.admin ? ' <span class="chip sm acc-adm">admin</span>' : ''} <span class="chip sm tier-chip ${u.sub?.tier || 'free'}">${TIER_ICO[u.sub?.tier || 'free']} ${TIER_NAME[u.sub?.tier || 'free']}${u.sub?.until ? ' · s.d. ' + fmtD(u.sub.until) : ''}</span>${u.online ? ' <span class="acc-on" title="Sedang online"></span>' : ''}</b>
            <span class="dim">${esc(u.email)}${u.target ? ' · 🎯 ' + esc(u.target) : ''}</span>
            <span class="dim acc-meta">Daftar ${fmtD(u.createdAt)} · Login terakhir ${fmtD(u.lastLogin)} · ${u.loginCount || 0}× login</span></div>
          <div class="acc-act">${u.admin ? '' : `<button class="btn ghost sm" data-sub="${esc(u.email)}">💎 Langganan</button>`}<button class="btn ghost sm" data-pw="${esc(u.email)}">🔑 Ganti sandi</button>
            ${u.admin ? '' : `<button class="btn ghost sm acc-kan${u.kantor ? ' on' : ''}" data-kan="${esc(u.email)}" title="${u.kantor ? 'Cabut akses Kantor Live' : 'Beri akses Kantor Live'}">🏢 ${u.kantor ? 'Cabut Kantor' : 'Beri Kantor'}</button>`}
            ${u.me || u.admin ? '' : `<button class="btn ghost sm acc-del" data-del="${esc(u.email)}">🗑️ Hapus</button>`}</div>
        </div>`).join('') : `<div class="empty">${q ? 'Tidak ada akun yang cocok.' : 'Belum ada akun.'}</div>`;
      $$('#accList [data-pw]').forEach(b => (b.onclick = () => accPassword(accAll.find(u => u.email === b.dataset.pw))));
      $$('#accList [data-del]').forEach(b => (b.onclick = () => accDelete(accAll.find(u => u.email === b.dataset.del))));
      $$('#accList [data-kan]').forEach(b => (b.onclick = () => accKantor(accAll.find(u => u.email === b.dataset.kan), b)));
      $$('#accList [data-sub]').forEach(b => (b.onclick = () => adminSubSheet(accAll.find(u => u.email === b.dataset.sub), paintAcc)));
    };
    async function accKantor(u, b) {
      if (!u) return;
      b.disabled = true;
      try {
        const r = await api('/auth', { method: 'POST', body: { action: 'admin-kantor', uid: u.uid, email: u.email, on: !u.kantor } });
        u.kantor = r.kantor; paintAcc();
        toast(r.kantor ? `🏢 ${u.name} kini bisa membuka Kantor Live` : `Akses Kantor ${u.name} dicabut`, 'ok');
      } catch (e) { toast(e.message, 'err'); b.disabled = false; }
    }
    const loadAcc = async () => {
      $('#accList').innerHTML = '<div class="skeleton" style="height:120px"></div>';
      try { accAll = (await api('/auth', { method: 'POST', body: { action: 'admin-list' } })).users; paintAcc(); }
      catch (e) { $('#accTotal').textContent = '—'; $('#accList').innerHTML = `<div class="empty">⚠️ ${esc(e.message)}</div>`; }
    };
    const genPw = () => { const c = 'abcdefghjkmnpqrstuvwxyz23456789'; return Array.from(crypto.getRandomValues(new Uint8Array(8)), x => c[x % c.length]).join(''); };
    function accPassword(u) {
      if (!u) return;
      sheet(`<h3 class="h2">🔑 Ganti kata sandi</h3>
        <p class="muted" style="margin:6px 0 12px"><b>${esc(u.name)}</b> · ${esc(u.email)}<br>Kata sandi langsung berubah tanpa kode email.${u.me ? '' : ' Sesi login pemilik akun di semua perangkat akan dikeluarkan.'}</p>
        <div class="field"><label>Kata sandi baru (min. 6 karakter)</label>
          <div class="row" style="gap:8px"><input class="input" id="npw" type="text" minlength="6" maxlength="64" autocomplete="off" style="flex:1"><button class="btn ghost sm" id="npwGen" type="button">🎲 Acak</button></div></div>
        <p class="dim" id="npwErr" style="color:var(--red);min-height:18px;margin:6px 0"></p>
        <div class="row" style="gap:8px"><button class="btn ghost" data-x style="flex:1">Batal</button><button class="btn" id="npwGo" style="flex:1">Simpan sandi</button></div>`,
      (el, close) => {
        const inp = $('#npw', el); inp.value = genPw(); inp.select();
        $('#npwGen', el).onclick = () => { inp.value = genPw(); $('#npwErr', el).textContent = ''; };
        inp.oninput = () => ($('#npwErr', el).textContent = '');
        $('[data-x]', el).onclick = close;
        $('#npwGo', el).onclick = async () => {
          const pw = inp.value.trim();
          if (pw.length < 6) { $('#npwErr', el).textContent = 'Kata sandi minimal 6 karakter'; return; }
          const b = $('#npwGo', el); b.disabled = true; b.innerHTML = '<span class="spinner"></span>';
          try {
            await api('/auth', { method: 'POST', body: { action: 'admin-password', email: u.email, password: pw } });
            el.innerHTML = `<h3 class="h2">✅ Kata sandi diganti</h3><p class="muted">Berikan kata sandi baru ini ke <b>${esc(u.name)}</b>:</p>
              <div class="pw-box"><code id="pwShow">${esc(pw)}</code><button class="btn ghost sm" id="pwCopy">Salin</button></div>
              <p class="dim" style="font-size:12.5px">Kata sandi hanya ditampilkan sekali ini. Sarankan pengguna menggantinya lewat "Lupa kata sandi" setelah masuk.</p>
              <button class="btn block" data-x>Selesai</button>`;
            $('#pwCopy', el).onclick = async () => { try { await navigator.clipboard.writeText(pw); toast('Disalin', 'ok'); } catch { toast(pw); } };
            $('[data-x]', el).onclick = close;
          } catch (e) { $('#npwErr', el).textContent = e.message; b.disabled = false; b.textContent = 'Simpan sandi'; }
        };
      });
    }
    function accDelete(u) {
      if (!u) return;
      sheet(`<h3 class="h2">🗑️ Hapus akun?</h3>
        <p class="muted" style="margin:6px 0 10px">Akun <b>${esc(u.name)}</b> (${esc(u.email)}) akan dihapus permanen dari website:</p>
        <ul class="muted" style="margin:0 0 10px;padding-left:18px;font-size:14px"><li>tidak bisa login lagi & sesi aktifnya langsung berakhir</li><li>riwayat latihan, evaluasi & poin peringkatnya dihapus</li><li>foto profil dihapus</li></ul>
        <div class="field"><label>Ketik <b>HAPUS</b> untuk konfirmasi</label><input class="input" id="delConf" autocomplete="off"></div>
        <p class="dim" id="delErr" style="color:var(--red);min-height:18px;margin:6px 0"></p>
        <div class="row" style="gap:8px"><button class="btn ghost" data-x style="flex:1">Batal</button><button class="btn warm" id="delGo" style="flex:1" disabled>Hapus akun</button></div>`,
      (el, close) => {
        const c = $('#delConf', el); c.oninput = () => ($('#delGo', el).disabled = c.value.trim().toUpperCase() !== 'HAPUS');
        $('[data-x]', el).onclick = close;
        $('#delGo', el).onclick = async () => {
          const b = $('#delGo', el); b.disabled = true; b.innerHTML = '<span class="spinner"></span>';
          try {
            const r = await api('/auth', { method: 'POST', body: { action: 'admin-delete', email: u.email } });
            close(); toast(`Akun ${u.name} dihapus${r.attempts ? ` (+${r.attempts} riwayat latihan)` : ''}`, 'ok');
            accAll = accAll.filter(x => x.email !== u.email); paintAcc();
          } catch (e) { $('#delErr', el).textContent = e.message; b.disabled = false; b.textContent = 'Hapus akun'; }
        };
      });
    }
    $('#accQ').oninput = paintAcc;
    $('#accReload').onclick = loadAcc;
    loadAcc();
    // ── Mentor AI ──
    const paintTutor = (on, n) => {
      $('#tutorOn').checked = on; $('#tutorOnTxt').textContent = on ? 'Aktif' : 'Nonaktif';
      $$('#tutorDaily [data-td]').forEach(b => b.classList.toggle('on', +b.dataset.td === n));
      $('#tutorInfo').textContent = on ? `Setiap pengguna bisa bertanya ${n}× per hari (di luar pertanyaan saran).` : 'Tombol Mentor AI disembunyikan dari semua halaman materi.';
    };
    let tCfg = { on: true, n: 20 };
    getInfo().then(d => { tCfg = { on: d?.settings?.tutorEnabled !== false, n: d?.settings?.tutorDaily || 20 }; paintTutor(tCfg.on, tCfg.n); }).catch(() => {});
    const saveTutor = async (patch, msg) => {
      try { await api('/presence?op=settings', { method: 'POST', body: patch }); Object.assign(tCfg, patch.tutorEnabled !== undefined ? { on: patch.tutorEnabled } : {}, patch.tutorDaily ? { n: patch.tutorDaily } : {}); paintTutor(tCfg.on, tCfg.n); getInfo(true).catch(() => {}); toast(msg, 'ok'); }
      catch (e) { toast(e.message, 'err'); paintTutor(tCfg.on, tCfg.n); }
    };
    $('#tutorOn').onchange = e => saveTutor({ tutorEnabled: e.target.checked }, e.target.checked ? 'Mentor AI diaktifkan' : 'Mentor AI dinonaktifkan');
    $$('#tutorDaily [data-td]').forEach(b => (b.onclick = () => saveTutor({ tutorDaily: +b.dataset.td }, `Batas harian: ${b.dataset.td} pertanyaan`)));
    // ── Hapus soal massal ──
    const pN = () => +$('#purgeN').value;
    $('#purgeN').oninput = () => { $('#purgeNT').textContent = pN() + ' soal'; $('#purgeOut').innerHTML = ''; };
    const planTable = d => { const mx = Math.max(1, ...d.plan.map(x => x.before)); return `<div class="purge-plan">${d.plan.map(p => `<div class="pp-row"><span>${catByKey[p.cat]?.ico || ''} ${esc(catByKey[p.cat]?.name || p.cat)}</span>
        <span class="pp-bar"><i style="width:${Math.round(p.after / mx * 100)}%"></i><i class="rm" style="width:${Math.round(p.remove / mx * 100)}%"></i></span>
        <b>${fmt(p.before)} → ${fmt(p.after)}</b>${p.remove ? `<span class="pp-rm">−${p.remove}</span>` : '<span class="pp-rm z">0</span>'}</div>`).join('')}</div>`; };
    const getPlan = () => api('/questions', { method: 'POST', body: { action: 'purge', count: pN(), dry: true } });
    $('#purgePlan').onclick = async () => {
      $('#purgeOut').innerHTML = '<div class="skeleton" style="height:120px"></div>';
      try { const d = await getPlan(); $('#purgeOut').innerHTML = `<p class="dim" style="margin:0 0 6px">${d.count} dari ${fmt(d.total)} soal hasil generate akan dihapus:</p>${planTable(d)}`; }
      catch (e) { $('#purgeOut').innerHTML = `<div class="empty">${esc(e.message)}</div>`; }
    };
    $('#purgeGo').onclick = async () => {
      let d; try { d = await getPlan(); } catch (e) { return toast(e.message, 'err'); }
      if (!d.count) return toast('Belum ada soal hasil generate untuk dihapus', 'err');
      sheet(`<h3 class="h2">🗑️ Hapus ${d.count} soal?</h3><p class="dim" style="margin:6px 0 10px">Dihapus permanen secara acak dari database dan tidak bisa dikembalikan.</p>${planTable(d)}
        <div class="row" style="gap:8px;margin-top:14px"><button class="btn ghost" id="pNo" style="flex:1">Batal</button><button class="btn danger" id="pYes" style="flex:1">Hapus permanen</button></div>`,
      (el, close) => {
        $('#pNo', el).onclick = close;
        $('#pYes', el).onclick = async () => {
          const b = $('#pYes', el); b.disabled = true; b.innerHTML = '<span class="spinner"></span> Menghapus…';
          try {
            const r = await api('/questions', { method: 'POST', body: { action: 'purge', count: d.count } });
            close(); toast(`${r.removed} soal dihapus · sisa ${fmt(r.total)} soal hasil generate`, 'ok');
            $('#purgeOut').innerHTML = `<p class="dim" style="margin:0 0 6px">✅ ${r.removed} soal terhapus.</p>${planTable(r)}`; loadStatus();
          } catch (e) { toast(e.message, 'err'); b.disabled = false; b.textContent = 'Hapus permanen'; }
        };
      });
    };
    // pilihan topik (maks 4 per generate, agar muat dalam batas waktu server ±60 dtk)
    const NEWS = ['isu', 'twk', 'ojk', 'bi', 'bumn', 'telkom', 'keuangan'];
    let pickCats = (() => { try { return JSON.parse(localStorage.getItem('sl_gen_cats') || '[]'); } catch { return []; } })();
    const paintPick = () => {
      $$('#genCats [data-gc]').forEach(b => b.classList.toggle('on', b.dataset.gc === 'auto' ? !pickCats.length : pickCats.includes(b.dataset.gc)));
      $('#genPickInfo').textContent = !pickCats.length ? 'rotasi harian: Isu + 3 topik berita' : `${pickCats.length}/4 dipilih`;
      try { localStorage.setItem('sl_gen_cats', JSON.stringify(pickCats)); } catch {}
    };
    $$('#genCats [data-gc]').forEach(b => (b.onclick = () => {
      const k = b.dataset.gc;
      if (k === 'auto') pickCats = [];
      else if (pickCats.includes(k)) pickCats = pickCats.filter(x => x !== k);
      else if (pickCats.length >= 4) return toast('Maksimal 4 topik per generate (batas waktu server)', 'err');
      else pickCats = [...pickCats, k];
      paintPick();
    }));
    paintPick();
    // basis: campuran | dasar | terkini (tersimpan di perangkat admin)
    let basis = localStorage.getItem('sl_gen_basis') || 'campuran';
    const BINFO = { campuran: 'soal 7 konsep + 3 konteks berita · materi selang-seling modul & berita', dasar: 'dari kurikulum/modul pengetahuan, tanpa berita', terkini: 'dari berita terbaru (tetap fokus konsep)' };
    const paintBasis = () => { $$('#genBasis [data-gb]').forEach(b => b.classList.toggle('on', b.dataset.gb === basis)); $('#genBasisInfo').textContent = BINFO[basis] + (basis === 'terkini' ? ' · TIU/TKP/Inggris/Psikologi otomatis memakai basis dasar' : ''); };
    $$('#genBasis [data-gb]').forEach(b => (b.onclick = () => { basis = b.dataset.gb; try { localStorage.setItem('sl_gen_basis', basis); } catch {} paintBasis(); }));
    paintBasis();
    const genBtns = $$('[data-gen]');
    genBtns.forEach(b => (b.onclick = async () => {
      const type = b.dataset.gen, label = b.innerHTML;
      genBtns.forEach(x => (x.disabled = true));
      b.innerHTML = `<span class="spinner"></span><span><b>${type === 'soal' ? 'Membuat soal…' : 'Membuat materi…'}</b><small>bisa sampai ±1 menit</small></span>`;
      $('#genLinks').innerHTML = '';
      try {
        const cats = pickCats;
        const r = await api('/generate?type=' + type + '&basis=' + basis + (cats.length ? '&cats=' + cats.join(',') : ''), { method: 'POST' });
        $('#genOut').textContent = r.summary.map(s => `${catByKey[s.cat]?.name || s.cat}: ${type === 'soal' ? `${s.saved} soal` : `${s.material || 0} materi`}${s.reason ? ' — ' + s.reason : ''}`).join('\n');
        if (r.message) { toast(r.message, 'err'); $('#genOut').textContent = '⚠️ ' + r.message + '\n\n' + $('#genOut').textContent; }
        // soal baru langsung dicek: yang jawabannya ketahuan dari panjang kalimat disamarkan otomatis
        if (type !== 'materi' && r.total > 0) {
          const out = $('#genOut'); out.textContent += '\n\n🎭 Mengecek panjang opsi soal baru…';
          api('/generate?type=samarkan&since=' + ((r.at || Date.now()) - 180000), { method: 'POST', body: {} })
            .then(d => { out.textContent = out.textContent.replace('🎭 Mengecek panjang opsi soal baru…', d.fixed ? `🎭 ${d.fixed} soal baru disamarkan otomatis (opsi dibuat sama panjang).` : '🎭 Opsi soal baru sudah seimbang — tidak ada yang perlu disamarkan.'); bindDisguise(); })
            .catch(() => { out.textContent = out.textContent.replace('🎭 Mengecek panjang opsi soal baru…', '🎭 Penyamaran otomatis dilewati — akan dicoba lagi lewat jadwal harian.'); });
        }
        else if (type === 'soal') { toast(`${r.total} soal baru ditambahkan`, 'ok'); if (r.total) $('#genLinks').innerHTML = '<a class="btn ghost sm" href="#/latihan?fresh=1&category=' + (cats[0] || 'isu') + '" style="margin-top:10px">🎯 Coba soal terbaru</a>'; }
        else { toast(`${r.materials} materi baru ditambahkan`, 'ok'); if (r.materials) $('#genLinks').innerHTML = '<a class="btn ghost sm" href="#/materi?r=1" style="margin-top:10px">📖 Lihat materi terbaru</a>'; }
      } catch (e) { toast(e.message, 'err'); }
      genBtns.forEach(x => (x.disabled = false)); b.innerHTML = label; loadStatus();
    }));
  }
}

// 🎭 Admin: samarkan opsi jawaban yang terlalu mencolok (berjalan bertahap sampai habis)
function bindDisguise() {
  const stat = $('#disgStat'); if (!stat) return;
  let stop = false;
  const paint = d => {
    const all = d.tell + (d.alreadyFixed ?? d.fixed);
    const pct = all ? Math.round(((d.alreadyFixed ?? d.fixed) / all) * 100) : 100;
    stat.textContent = d.remaining ? `${fmt(d.remaining)} soal masih mencolok · ${fmt(d.alreadyFixed ?? d.fixed)} sudah disamarkan` : `✅ Semua soal seimbang (${fmt(d.alreadyFixed ?? d.fixed)} disamarkan)`;
    $('#disgBar').style.width = pct + '%';
  };
  api('/generate?type=samarkan&status=1').then(paint).catch(e => (stat.textContent = e.message));
  $('#disgStop').onclick = () => { stop = true; $('#disgStop').disabled = true; };
  $('#disgRun').onclick = async () => {
    stop = false; const run = $('#disgRun'), st = $('#disgStop'), out = $('#disgOut');
    run.disabled = true; st.hidden = false; st.disabled = false;
    let total = 0, rounds = 0;
    try {
      while (!stop) {
        out.innerHTML = `<span class="spinner"></span> Putaran ${++rounds}: Gemini sedang menulis ulang pengecoh…`;
        const d = await api('/generate?type=samarkan', { method: 'POST', body: {} });
        total += d.fixed; paint(d);
        if (d.quota) { out.textContent = `⏸️ Kuota Gemini habis. ${total} soal disamarkan di sesi ini — lanjutkan nanti.`; break; }
        if (!d.remaining || (!d.fixed && !d.failed)) { out.textContent = `✅ Selesai. ${total} soal disamarkan di sesi ini.`; break; }
        out.textContent = `${total} soal disamarkan… jeda sebentar agar kuota aman.`;
        await new Promise(r => setTimeout(r, 4000));
      }
      if (stop) out.textContent = `⏹️ Dihentikan. ${total} soal disamarkan di sesi ini.`;
    } catch (e) { out.textContent = `⚠️ ${e.message}`; }
    run.disabled = false; st.hidden = true;
  };
}

// kembali dari halaman bayar Midtrans → arahkan ke halaman langganan dengan status yang sesuai
(() => {
  const q = new URLSearchParams(location.search);
  if (!q.get('midtrans')) return;
  const ts = q.get('transaction_status') || '';
  const st = ts === 'settlement' || ts === 'capture' ? 'sukses' : ts === 'pending' ? 'pending' : ts ? 'gagal' : 'pending';
  const oid = (q.get('order_id') || '').replace(/[^\w-]/g, '');
  history.replaceState(null, '', `/#/langganan?bayar=${st}${oid ? '&order=' + oid : ''}`);
})();
window.addEventListener('hashchange', route);
// akses Kantor berubah (diberi/dicabut admin) → perbarui menu tanpa memuat ulang
// paket langganan berubah (dibayar / diberi admin / kedaluwarsa) → muat ulang halaman yang bergantung pada paket
window.addEventListener('tier:change', () => {
  const path = location.hash.replace(/^#\/?/, '').split('?')[0];
  if (['', 'latihan', 'profil', 'materi', 'evaluasi', 'psikotes'].includes(path)) route();
});
window.addEventListener('kantor:change', () => {
  const path = location.hash.replace(/^#\/?/, '').split('?')[0];
  if (!$('#topbar').hidden) chrome(true, path);
  if ((path === 'kantor' || path === 'command') && !canKantor()) route();
});
window.addEventListener('auth:expired', () => { toast('Sesi berakhir, silakan masuk lagi', 'err'); location.hash = '#/login'; });
window.addEventListener('beforeunload', e => { if (practice.active) { e.preventDefault(); e.returnValue = ''; } });

applyTheme(currentTheme(), { save: false });
mountDock();
syncScene();
// tema default dari admin (berlaku bila pengguna belum memilih tema sendiri)
getInfo().then(d => applyServerDefault(d?.settings?.defaultTheme, d?.settings?.timeTheme)).catch(() => {});
if (session.loggedIn) { startPresence(); syncAvatar(); }
window.addEventListener('hashchange', () => { if (session.loggedIn) startPresence(); });
$('#themeBtn').onclick = openThemePicker;
route();
initBackground($('#bg3d'));

/* ───────── Pemberitahuan "server sedang penuh" (kuota harian database gratis habis) ───────── */
(() => {
  let lastBusy = 0;
  // kuota Firestore reset tiap tengah malam waktu Pasifik (Amerika) → hitung jamnya dalam WIB
  const resetWIB = () => {
    const now = new Date();
    const la = new Date(now.toLocaleString('en-US', { timeZone: 'America/Los_Angeles' }));
    const msToMidnight = (24 * 3600e3) - ((la.getHours() * 60 + la.getMinutes()) * 60e3 + la.getSeconds() * 1e3);
    const at = new Date(now.getTime() + msToMidnight);
    return { jam: at.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' }), lagi: Math.max(1, Math.round(msToMidnight / 60e3)) };
  };
  const show = () => {
    lastBusy = Date.now();
    if (document.getElementById('busyBar') || sessionStorage.getItem('sl_busy_hide') === new Date().toDateString()) return;
    const r = resetWIB();
    const lagi = r.lagi >= 60 ? `±${Math.round(r.lagi / 60)} jam lagi` : `±${r.lagi} menit lagi`;
    const el = document.createElement('div');
    el.id = 'busyBar'; el.className = 'busy-bar'; el.setAttribute('role', 'status');
    el.innerHTML = `<span class="busy-ico">⏳</span><div><b>Server sedang penuh — ini bukan error.</b>
      <span>Kuota harian database gratis sedang habis, jadi sebagian data (materi, statistik, peringkat) belum bisa dimuat. Data kamu tetap aman. Normal kembali sekitar pukul <b>${r.jam} WIB</b> (${lagi}).</span></div>
      <button aria-label="Tutup">✕</button>`;
    document.body.appendChild(el);
    el.querySelector('button').onclick = () => { el.remove(); try { sessionStorage.setItem('sl_busy_hide', new Date().toDateString()); } catch {} };
  };
  addEventListener('server:busy', show);
  // sembunyikan otomatis bila server sudah normal lagi beberapa menit
  addEventListener('server:ok', () => { if (Date.now() - lastBusy > 4 * 60e3) document.getElementById('busyBar')?.remove(); });
})();
