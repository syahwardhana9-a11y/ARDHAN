/* =========================================================
   LOKET SEHAT — script.js
   Semua logika interaktif: login, animasi nomor antrian,
   modal 3 fitur utama, dan chatbot AI "Nia".
   ========================================================= */

/* ---------------------------------------------------------
   Util kecil
   --------------------------------------------------------- */
function showToast(message){
  const toast = document.getElementById('toast');
  if(!toast) return;
  toast.querySelector('span').textContent = message;
  toast.classList.add('show');
  clearTimeout(showToast._t);
  showToast._t = setTimeout(()=> toast.classList.remove('show'), 2600);
}

function pad(n, len){ return String(n).padStart(len, '0'); }

/* ---------------------------------------------------------
   LOGIN PAGE
   --------------------------------------------------------- */
function initLoginPage(){
  const form = document.getElementById('loginForm');
  if(!form) return;

  // animasi angka antrian live di panel kiri (dekorasi, bukan real data)
  const liveNumEl = document.getElementById('liveCounterNum');
  if(liveNumEl){
    let current = 118;
    setInterval(()=>{
      current += 1;
      if(current > 142) current = 118;
      liveNumEl.textContent = 'B-' + pad(current, 3);
    }, 2400);
  }

  form.addEventListener('submit', function(e){
    e.preventDefault();
    const nik = document.getElementById('nik').value.trim();
    const pass = document.getElementById('password').value.trim();
    const errorBox = document.getElementById('loginError');

    if(nik.length < 4 || pass.length < 4){
      errorBox.textContent = 'NIK/No. Rekam Medis dan kata sandi minimal 4 karakter.';
      errorBox.classList.add('show');
      return;
    }
    errorBox.classList.remove('show');

    const btn = form.querySelector('button[type="submit"]');
    const originalText = btn.innerHTML;
    btn.innerHTML = 'Memeriksa data...';
    btn.disabled = true;

    setTimeout(()=>{
      sessionStorage.setItem('loketSehat_patientName', nikToName(nik));
      window.location.href = 'dashboard.html';
    }, 850);
  });

  // Isi cepat demo
  const demoBtn = document.getElementById('fillDemo');
  if(demoBtn){
    demoBtn.addEventListener('click', ()=>{
      document.getElementById('nik').value = '3578012345678900';
      document.getElementById('password').value = 'sehat123';
    });
  }
}

function nikToName(nik){
  // Untuk keperluan demo: nama pasien statis
  return 'Syah Wardhana';
}

/* ---------------------------------------------------------
   DASHBOARD PAGE
   --------------------------------------------------------- */
const POLI_LIST = [
  { code: 'A', name: 'Poli Umum', avgMinutes: 9 },
  { code: 'B', name: 'Poli Gigi', avgMinutes: 14 },
  { code: 'C', name: 'KIA / Ibu & Anak', avgMinutes: 11 },
  { code: 'D', name: 'Poli Lansia', avgMinutes: 8 },
];

function initDashboard(){
  const greetName = document.getElementById('greetName');
  if(!greetName) return; // bukan halaman dashboard

  const savedName = sessionStorage.getItem('loketSehat_patientName') || 'Syah Wardhana';
  greetName.textContent = savedName.split(' ')[0];
  document.getElementById('userChipName').textContent = savedName;

  // inisial avatar
  const initials = savedName.split(' ').map(w=>w[0]).join('').slice(0,2).toUpperCase();
  document.querySelectorAll('.js-avatar-initial').forEach(el => el.textContent = initials);

  setupModals();
  setupAntrianFeature();
  setupBookingFeature();
  setupRiwayatFeature();
  setupFaqShortcuts();
}

/* ---- Modal open/close plumbing ---- */
function setupModals(){
  document.querySelectorAll('[data-open-modal]').forEach(trigger=>{
    trigger.addEventListener('click', ()=>{
      const id = trigger.getAttribute('data-open-modal');
      const overlay = document.getElementById(id);
      if(overlay) overlay.classList.add('open');
    });
  });
  document.querySelectorAll('.modal-overlay').forEach(overlay=>{
    overlay.addEventListener('click', (e)=>{
      if(e.target === overlay) overlay.classList.remove('open');
    });
    overlay.querySelectorAll('[data-close-modal]').forEach(btn=>{
      btn.addEventListener('click', ()=> overlay.classList.remove('open'));
    });
  });
  document.addEventListener('keydown', (e)=>{
    if(e.key === 'Escape'){
      document.querySelectorAll('.modal-overlay.open').forEach(o=>o.classList.remove('open'));
    }
  });
}

/* ---- FITUR 1: Ambil Nomor Antrian ---- */
function setupAntrianFeature(){
  const chipWrap = document.getElementById('poliChips');
  if(!chipWrap) return;
  let selectedPoli = null;

  POLI_LIST.forEach((poli, i)=>{
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'chip';
    chip.textContent = poli.name;
    chip.addEventListener('click', ()=>{
      chipWrap.querySelectorAll('.chip').forEach(c=>c.classList.remove('active'));
      chip.classList.add('active');
      selectedPoli = poli;
      document.getElementById('ambilNomorBtn').disabled = false;
    });
    chipWrap.appendChild(chip);
  });

  document.getElementById('ambilNomorBtn').addEventListener('click', ()=>{
    if(!selectedPoli) return;
    const antrianDepan = Math.floor(Math.random()*8) + 2;
    const nomorSaya = Math.floor(Math.random()*40) + 100;
    const estimasi = antrianDepan * selectedPoli.avgMinutes;

    document.getElementById('stubPoliLabel').textContent = selectedPoli.name;
    document.getElementById('stubBigNum').textContent = selectedPoli.code + '-' + pad(nomorSaya,3);
    document.getElementById('stubAhead').textContent = antrianDepan + ' orang';
    document.getElementById('stubWait').textContent = '~' + estimasi + ' menit';

    const stub = document.getElementById('ticketStub');
    stub.classList.add('show');

    // update banner status di dashboard utama juga
    const bannerNum = document.getElementById('bannerTicketNum');
    if(bannerNum){
      bannerNum.textContent = selectedPoli.code + '-' + pad(nomorSaya,3);
      document.getElementById('bannerTicketPoli').textContent = selectedPoli.name + ' • estimasi ~' + estimasi + ' menit';
    }
    showToast('Nomor antrian berhasil diambil: ' + selectedPoli.code + '-' + pad(nomorSaya,3));
  });
}

/* ---- FITUR 2: Booking Jadwal Poli ---- */
function setupBookingFeature(){
  const chipWrap = document.getElementById('bookingPoliChips');
  if(!chipWrap) return;
  let selectedPoli = null;
  let selectedSlot = null;

  POLI_LIST.forEach(poli=>{
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'chip';
    chip.textContent = poli.name;
    chip.addEventListener('click', ()=>{
      chipWrap.querySelectorAll('.chip').forEach(c=>c.classList.remove('active'));
      chip.classList.add('active');
      selectedPoli = poli;
      checkBookingReady();
    });
    chipWrap.appendChild(chip);
  });

  const slotWrap = document.getElementById('slotGrid');
  const slots = ['08:00','08:30','09:00','09:30','10:00','10:30','13:00','13:30','14:00'];
  const takenSlots = ['09:00','13:30'];
  slots.forEach(time=>{
    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'slot' + (takenSlots.includes(time) ? ' disabled' : '');
    el.textContent = time;
    if(!takenSlots.includes(time)){
      el.addEventListener('click', ()=>{
        slotWrap.querySelectorAll('.slot').forEach(s=>s.classList.remove('active'));
        el.classList.add('active');
        selectedSlot = time;
        checkBookingReady();
      });
    }
    slotWrap.appendChild(el);
  });

  function checkBookingReady(){
    document.getElementById('confirmBookingBtn').disabled = !(selectedPoli && selectedSlot);
  }

  document.getElementById('confirmBookingBtn').addEventListener('click', ()=>{
    if(!selectedPoli || !selectedSlot) return;
    const dateInput = document.getElementById('bookingDate');
    const dateVal = dateInput.value || 'besok';
    showToast('Booking ' + selectedPoli.name + ' pukul ' + selectedSlot + ' berhasil dikonfirmasi.');
    document.getElementById('modalBooking').classList.remove('open');
    // reset ringan
    selectedSlot = null;
    slotWrap.querySelectorAll('.slot').forEach(s=>s.classList.remove('active'));
    document.getElementById('confirmBookingBtn').disabled = true;
  });

  // set tanggal minimum = hari ini
  const dateInput = document.getElementById('bookingDate');
  if(dateInput){
    const today = new Date().toISOString().split('T')[0];
    dateInput.min = today;
    dateInput.value = today;
  }
}

/* ---- FITUR 3: Riwayat & Pembayaran ---- */
function setupRiwayatFeature(){
  const tbody = document.getElementById('riwayatBody');
  if(!tbody) return;

  const data = [
    { tgl: '02 Jul 2026', poli: 'Poli Umum', biaya: 'Rp 15.000', status: 'paid' },
    { tgl: '18 Jun 2026', poli: 'Poli Gigi', biaya: 'Rp 45.000', status: 'paid' },
    { tgl: '05 Jun 2026', poli: 'KIA / Ibu & Anak', biaya: 'Rp 0', status: 'paid' },
    { tgl: '29 Mei 2026', poli: 'Poli Umum', biaya: 'Rp 15.000', status: 'unpaid' },
  ];

  data.forEach(row=>{
    const tr = document.createElement('tr');
    const payAction = row.status === 'unpaid'
      ? `<button class="btn btn-accent btn-sm js-pay-btn">Bayar Sekarang</button>`
      : `<span class="pill paid">Lunas</span>`;
    tr.innerHTML = `
      <td>${row.tgl}</td>
      <td>${row.poli}</td>
      <td>${row.biaya}</td>
      <td>${payAction}</td>
    `;
    tbody.appendChild(tr);
  });

  tbody.querySelectorAll('.js-pay-btn').forEach(btn=>{
    btn.addEventListener('click', function(){
      const cell = this.closest('td');
      cell.innerHTML = '<span class="pill paid">Lunas</span>';
      showToast('Pembayaran berhasil dikonfirmasi. Terima kasih.');
    });
  });
}

/* ---- Klik pertanyaan FAQ singkat langsung buka chatbot ---- */
function setupFaqShortcuts(){
  document.querySelectorAll('.js-faq-open').forEach(item=>{
    item.addEventListener('click', ()=>{
      const q = item.getAttribute('data-question');
      openChat();
      setTimeout(()=> sendUserMessage(q), 300);
    });
  });
}

/* =========================================================
   CHATBOT "NIA" — pencocokan pola sederhana (rule-based),
   berjalan sepenuhnya di sisi klien untuk keperluan demo.
   ========================================================= */
const NIA_RULES = [
  { keys: ['jam buka','jam operasional','buka jam','tutup jam','jam berapa'],
    reply: 'Puskesmas buka Senin–Sabtu pukul 07.30–14.00 WIB, kecuali hari libur nasional. Layanan gawat darurat tetap siaga 24 jam.' },
  { keys: ['ambil nomor','cara antri','cara ambil antrian','daftar antrian'],
    reply: 'Gampang! Buka menu "Ambil Nomor Antrian" di dasbor, pilih poli tujuan, lalu tekan tombol Ambil Nomor. Tiket digital langsung muncul lengkap dengan estimasi waktu tunggu.' },
  { keys: ['biaya','tarif','bayar berapa','gratis','harga'],
    reply: 'Untuk pemegang KTP setempat dan BPJS aktif, sebagian besar layanan dasar gratis. Tindakan tertentu seperti Poli Gigi dikenakan retribusi sesuai Perda, biasanya Rp 15.000–Rp 50.000.' },
  { keys: ['bpjs','kartu bpjs','peserta bpjs'],
    reply: 'BPJS aktif bisa langsung digunakan. Pastikan status kepesertaan aktif di aplikasi Mobile JKN sebelum kedatangan agar prosesnya lebih cepat.' },
  { keys: ['dokter jaga','dokter hari ini','siapa dokter'],
    reply: 'Jadwal dokter jaga berbeda tiap poli dan hari. Untuk kepastian jadwal dokter hari ini, cek menu "Booking Jadwal Poli" — jadwal dokter ditampilkan saat memilih slot waktu.' },
  { keys: ['lokasi','alamat','dimana puskesmas'],
    reply: 'Puskesmas berlokasi di pusat kecamatan, mudah diakses angkutan umum. Titik lokasi lengkap tersedia di menu Kontak pada aplikasi.' },
  { keys: ['booking','jadwal poli','reservasi'],
    reply: 'Fitur Booking Jadwal Poli memungkinkan Anda memilih poli dan slot waktu kunjungan tanpa perlu mengantre dari pagi. Konfirmasi akan langsung muncul setelah slot dipilih.' },
  { keys: ['batal','batalkan antrian','cancel'],
    reply: 'Untuk membatalkan antrian atau booking, buka riwayat kunjungan Anda dan pilih opsi batalkan pada jadwal terkait, minimal 1 jam sebelum waktu kunjungan.' },
  { keys: ['halo','hai','hi','pagi','siang','sore','malam'],
    reply: 'Halo, selamat datang di Loket Sehat! Ada yang bisa saya bantu terkait antrian, jadwal, atau layanan puskesmas hari ini?' },
  { keys: ['terima kasih','makasih','thanks'],
    reply: 'Sama-sama! Semoga sehat selalu. Jangan ragu bertanya lagi kalau ada yang perlu dibantu ya.' },
];

const NIA_FALLBACK = 'Maaf, saya belum sepenuhnya memahami pertanyaan itu. Anda bisa bertanya tentang jam buka, cara ambil nomor antrian, biaya layanan, BPJS, atau jadwal dokter. Untuk kasus mendesak, silakan hubungi petugas loket langsung.';

function matchNiaReply(text){
  const t = text.toLowerCase();
  for(const rule of NIA_RULES){
    if(rule.keys.some(k => t.includes(k))) return rule.reply;
  }
  return NIA_FALLBACK;
}

function initChatbot(){
  const launcher = document.getElementById('chatLauncher');
  if(!launcher) return;

  launcher.addEventListener('click', ()=>{
    const panel = document.getElementById('chatPanel');
    panel.classList.contains('open') ? closeChat() : openChat();
  });
  document.getElementById('chatCloseBtn').addEventListener('click', closeChat);

  const form = document.getElementById('chatInputForm');
  form.addEventListener('submit', (e)=>{
    e.preventDefault();
    const input = document.getElementById('chatInput');
    const val = input.value.trim();
    if(!val) return;
    sendUserMessage(val);
    input.value = '';
  });

  document.querySelectorAll('.chat-suggest button').forEach(btn=>{
    btn.addEventListener('click', ()=> sendUserMessage(btn.textContent));
  });
}

function openChat(){
  document.getElementById('chatPanel').classList.add('open');
  document.getElementById('chatLauncher').querySelector('.ping').style.display = 'none';
}
function closeChat(){
  document.getElementById('chatPanel').classList.remove('open');
}

function appendMsg(text, sender){
  const body = document.getElementById('chatBody');
  const div = document.createElement('div');
  div.className = 'msg ' + sender;
  div.textContent = text;
  body.appendChild(div);
  body.scrollTop = body.scrollHeight;
  return div;
}

function sendUserMessage(text){
  appendMsg(text, 'user');
  const body = document.getElementById('chatBody');
  const typingEl = document.createElement('div');
  typingEl.className = 'msg bot typing';
  typingEl.innerHTML = '<span></span><span></span><span></span>';
  body.appendChild(typingEl);
  body.scrollTop = body.scrollHeight;

  const delay = 500 + Math.random()*500;
  setTimeout(()=>{
    typingEl.remove();
    appendMsg(matchNiaReply(text), 'bot');
  }, delay);
}

/* ---------------------------------------------------------
   Boot
   --------------------------------------------------------- */
document.addEventListener('DOMContentLoaded', ()=>{
  initLoginPage();
  initDashboard();
  initChatbot();
});
