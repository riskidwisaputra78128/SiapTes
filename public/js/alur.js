// Halaman "Alur CPNS 2026": panduan langkah demi langkah dari pembuatan akun SSCASN sampai kartu peserta ujian.
// Ringkasan dari Buku Panduan Peserta SSCASN (BKN), Versi 1.1. Selalu cek ulang di portal resmi karena ketentuan dapat berubah.
import { $, esc } from './ui.js';

const STEPS = [
  { ico: '🧾', title: 'Buat akun SSCASN', where: 'sscasn.bkn.go.id → Buat Akun',
    points: ['Cek identitas: NIK, nomor KK, nama, tempat/tanggal lahir, dan kabupaten/kota penerbit KTP harus sama dengan KTP. Data dicocokkan langsung ke Ditjen Dukcapil.', 'Lengkapi data: unggah scan KTP (JPG/JPEG, maks. 200 KB), data ijazah (nama tanpa gelar, tanggal lahir, kabupaten/kota lahir), kata sandi 8–64 karakter (huruf besar, kecil, angka, simbol), dan dua pasang pertanyaan pengaman.', 'Swafoto dengan liveness detection: ikuti instruksi arah wajah di kamera, pastikan wajah di dalam bingkai dan cahaya cukup.', 'Konfirmasi: periksa ringkasan data, centang persetujuan EULA, lalu tekan "Selesaikan Pendaftaran". Setelah diproses, nama dan tanggal lahir tidak bisa diubah.', 'Selesai: cetak informasi pendaftaran. Satu NIK hanya bisa mendaftar satu kali.'] },
  { ico: '🔐', title: 'Login & aktivasi MFA', where: 'daftar-sscasn.bkn.go.id/login',
    points: ['Masuk memakai NIK (sebagai User ID), kata sandi, dan kode CAPTCHA.', 'Aktivasi MFA (TOTP) hanya sekali: pasang aplikasi authenticator (Google Authenticator, Authy, atau Microsoft Authenticator), pindai QR Code, lalu masukkan kode 6 digit.', 'Login berikutnya: masukkan kode OTP yang aktif dari aplikasi authenticator. Jika ganti HP, gunakan tautan reset MFA atau Buku Petunjuk MFA di support-siasn.bkn.go.id.'] },
  { ico: '👤', title: 'Lengkapi profil', where: 'Beranda Pendaftaran → tab Profile',
    points: ['Biodata diri: unggah pasfoto resmi terbaru, lengkapi agama dan status perkawinan, pilih jenis disabilitas sesuai kondisi (disabilitas wajib mengunggah tautan video), serta alamat sesuai KTP dan domisili.', 'Riwayat pendidikan: pilih jenjang minimal sesuai formasi. Nama perguruan tinggi dan program studi dipilih dari daftar referensi BKN, bukan diketik bebas. Unggah ijazah dan transkrip.', 'Jika profil belum lengkap, tombol "Mulai Pendaftaran" akan menampilkan pesan "Profil Belum Lengkap".'] },
  { ico: '🗂️', title: 'Pilih formasi', where: 'Mulai Pendaftaran → tab Jenis Seleksi',
    points: ['Langkah 1: pilih event seleksi (misalnya Seleksi CASN atau Sekolah Kedinasan). Hanya satu jenis seleksi dalam waktu yang sama, dan pilihan tidak bisa diubah setelah Resume diakhiri.', 'Langkah 2: pilih instansi. Langkah 3: pilih jenis pengadaan (CPNS, PPPK Guru, PPPK Teknis, atau PPPK Tenaga Kesehatan) dan perhatikan periode pendaftaran.', 'Langkah 4: pilih jenis formasi, pendidikan, dan jabatan (atau program studi untuk sekolah kedinasan), serta lokasi formasi.', 'Langkah 5: pilih lokasi ujian SKD/CAT dan isi data ijazah. Peserta lulusan SMA di dalam negeri untuk sekolah kedinasan wajib mengisi NISN dan NPSN.', 'Khusus sekolah kedinasan, ada tambahan tab Orang Tua (data ayah dan ibu) dan Nilai Mata Pelajaran.'] },
  { ico: '📎', title: 'Unggah dokumen', where: 'tab Dokumen',
    points: ['Unggah sesuai daftar persyaratan yang ditetapkan instansi, misalnya surat lamaran, ijazah asli, transkrip nilai, dan pasfoto.', 'Format PDF atau JPEG sesuai jenis dokumen. Ukuran minimal 80 KB dan maksimal mengikuti ketentuan tiap berkas. Jika terlalu besar, perkecil resolusi tetapi pastikan tulisan tetap terbaca.', 'Dokumen yang butuh meterai: pilih e-Meterai (divalidasi otomatis) atau meterai konvensional (tempel).', 'Salah unggah atau berkas tidak terbaca menjadi tanggung jawab peserta. Anda masih bisa mengunggah ulang sebelum pendaftaran diakhiri.'] },
  { ico: '✅', title: 'Resume & akhiri pendaftaran', where: 'tab Resume',
    points: ['Periksa formasi, identitas, riwayat pendidikan, dan dokumen. Centang setiap butir yang sudah benar.', 'Centang "Saya Setuju dan Bertanggung Jawab Atas Kebenaran Seluruh Data", lalu tekan "Akhiri Proses Pendaftaran" dan konfirmasi.', 'Setelah diakhiri, biodata, pilihan formasi, dan dokumen tidak dapat diubah. Cetak Kartu Pendaftaran SSCASN sebagai bukti.'] },
  { ico: '📢', title: 'Pengumuman seleksi administrasi', where: 'Resume Pendaftaran',
    points: ['Lulus: status "LULUS" muncul di Resume. Untuk sekolah kedinasan ada tahap PNBP CAT, dengan kode billing yang dikeluarkan sesuai jadwal BKN dan dapat gratis (Rp0) bagi yang memenuhi kriteria.', 'Tidak Memenuhi Syarat (TMS): Resume menampilkan catatan verifikator, persyaratan yang tidak terpenuhi, dan periode sanggah.', 'Sanggah diajukan dengan mengisi alasan yang jelas dan sesuai dokumen yang diunggah. Sanggah bukan untuk memperbaiki kesalahan unggah. Jika tidak menyanggah dalam batas waktu, peserta dianggap menerima hasil.'] },
  { ico: '🎫', title: 'Cetak kartu peserta ujian', where: 'Resume Pendaftaran',
    points: ['Tombol "Cetak Kartu Peserta Ujian Seleksi Kompetensi CAT" aktif setelah pengumuman pasca sanggah dan jadwal ujian ditetapkan instansi.', 'Kartu ini wajib dibawa untuk mengikuti Seleksi Kompetensi Dasar (SKD).'] },
];

const TIPS = [
  'Data di semua langkah harus sama dengan KTP dan ijazah. Ketidaksesuaian membuat pendaftaran tertahan.',
  'Jangan bagikan NIK, kata sandi, atau kode OTP kepada siapa pun.',
  'Pantau terus jadwal dan pengumuman resmi dari instansi dan BKN.',
  'Gunakan laptop dengan kamera untuk swafoto agar deteksi wajah lebih stabil.',
  'Bila ada perbedaan persyaratan di SSCASN dengan pengumuman instansi, laporkan ke instansi atau Helpdesk BKN sebelum melanjutkan.',
];

export function renderAlur(app) {
  app.innerHTML = `
  <div class="page alur fade-in">
    <header class="alur-head">
      <p class="eyebrow">🇮🇩 Seleksi CASN 2026</p>
      <h1>Alur CPNS 2026</h1>
      <p class="dim">Panduan langkah demi langkah dari membuat akun SSCASN sampai kartu peserta ujian, dirangkum dari Buku Panduan Peserta SSCASN (BKN) versi 1.1.</p>
      <div class="alur-links">
        <a class="btn sm" href="https://sscasn.bkn.go.id/" target="_blank" rel="noopener">🌐 Portal SSCASN</a>
        <a class="btn ghost sm" href="https://helpdesk-sscasn.bkn.go.id/" target="_blank" rel="noopener">🛟 Helpdesk</a>
      </div>
    </header>
    <ol class="alur-steps">
      ${STEPS.map((s, i) => `
      <li class="glass card alur-step">
        <div class="alur-num">${i + 1}</div>
        <div class="alur-body">
          <h2><span aria-hidden="true">${s.ico}</span> ${esc(s.title)}</h2>
          <p class="alur-where">📍 ${esc(s.where)}</p>
          <ul>${s.points.map(p => `<li>${esc(p)}</li>`).join('')}</ul>
        </div>
      </li>`).join('')}
    </ol>
    <section class="glass card alur-tips">
      <h2>💡 Tips penting</h2>
      <ul>${TIPS.map(t => `<li>${esc(t)}</li>`).join('')}</ul>
      <p class="dim alur-foot">Ketentuan dapat berubah sesuai kebijakan BKN dan instansi. Selalu rujuk pengumuman resmi.</p>
    </section>
  </div>`;
  app.querySelectorAll('.alur-step').forEach(el => el.classList.add('tilt'));
}
