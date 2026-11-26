/* DompetKu — Anggaran Rumah Tangga
   Satu state bersama (anggaran + catatan + tujuan) di localStorage.
   Semua angka konsisten antar halaman: Beranda, Kalkulator, dan Pelacak
   membaca anggaran yang sama; Pelacak membandingkan catatan dengan anggaran itu.
   Tanpa network, tanpa library eksternal. */

'use strict';

/* ---------- Kategori & data contoh (keluarga Indonesia, realistis) ---------- */
const CATEGORIES = [
  { key:'makan',      label:'Makan & Dapur',     short:'Makan',     color:'#e76f51', group:'need' },
  { key:'transport',  label:'Transport',         short:'Transport', color:'#2a9d8f', group:'need' },
  { key:'listrik',    label:'Listrik & Air',     short:'Listrik',   color:'#457b9d', group:'need' },
  { key:'pendidikan', label:'Pendidikan',        short:'Pendidik.', color:'#7c3aed', group:'need' },
  { key:'kesehatan',  label:'Kesehatan',         short:'Kesehatan', color:'#ef476f', group:'need' },
  { key:'hiburan',    label:'Hiburan',           short:'Hiburan',   color:'#f4a261', group:'want' },
  { key:'belanja',    label:'Belanja & Pakaian', short:'Belanja',   color:'#8ab17d', group:'want' },
  { key:'lainnya',    label:'Lainnya',           short:'Lainnya',   color:'#6c757d', group:'want' },
];
const CAT = Object.fromEntries(CATEGORIES.map(c => [c.key, c]));

const DEFAULT_BUDGET = {
  income: 8000000,
  amounts: { makan:2400000, transport:600000, listrik:500000, pendidikan:800000,
             kesehatan:300000, hiburan:500000, belanja:600000, lainnya:300000 },
};
/* Total anggaran = Rp 6.000.000 ; sisa = Rp 2.000.000 (25%). */

const SEED_EXPENSES = [
  { id:'e01', name:'SPP anak',                    cat:'pendidikan', amount:500000, date:'2026-11-02' },
  { id:'e02', name:'Belanja bulanan supermarket',  cat:'makan',      amount:800000, date:'2026-11-03' },
  { id:'e03', name:'Token listrik',                cat:'listrik',    amount:200000, date:'2026-11-05' },
  { id:'e04', name:'Belanja mingguan di pasar',     cat:'makan',      amount:350000, date:'2026-11-07' },
  { id:'e05', name:'Langganan streaming',          cat:'hiburan',    amount:100000, date:'2026-11-08' },
  { id:'e06', name:'Bensin motor',                 cat:'transport',  amount:150000, date:'2026-11-10' },
  { id:'e07', name:'Air PDAM',                     cat:'listrik',    amount:120000, date:'2026-11-12' },
  { id:'e08', name:'Buku & alat tulis',            cat:'pendidikan', amount:250000, date:'2026-11-15' },
  { id:'e09', name:'Baju anak',                    cat:'belanja',    amount:300000, date:'2026-11-16' },
  { id:'e10', name:'Ojek online',                  cat:'transport',  amount:120000, date:'2026-11-18' },
  { id:'e11', name:'Makan siang kantor',           cat:'makan',      amount:250000, date:'2026-11-20' },
  { id:'e12', name:'Obat & vitamin',               cat:'kesehatan',  amount:120000, date:'2026-11-21' },
  { id:'e13', name:'Nonton bioskop',               cat:'hiburan',    amount:150000, date:'2026-11-22' },
  { id:'e14', name:'Potong rambut',                cat:'lainnya',    amount:50000,  date:'2026-11-24' },
];
/* Total tercatat = Rp 3.460.000 (14 catatan). Per kategori semuanya di bawah anggaran. */

const SEED_GOALS = [
  { id:'g1', name:'Dana Darurat',                 target:10000000, saved:4000000, date:'2027-06-30' },
  { id:'g2', name:'Liburan Keluarga ke Yogyakarta', target:5000000, saved:1500000, date:'2027-12-20' },
  { id:'g3', name:'Pendidikan Anak',              target:20000000, saved:6000000, date:'2028-06-30' },
];

const TIPS = [
  { cat:'Dapur',     title:'Masak dan bawa bekal',            text:'Masak di rumah dan bawa bekal kerja 4 kali seminggu. Sekali makan siang di luar Rp 35.000, bekal dari rumah sekitar Rp 15.000.', save:600000 },
  { cat:'Dapur',     title:'Belanja mingguan dengan daftar',  text:'Tulis daftar sebelum ke pasar atau supermarket, dan jangan belanja saat lapar. Daftar menghindarkan beli impulsif.', save:300000 },
  { cat:'Dapur',     title:'Manfaatkan pasar tradisional',    text:'Sayur, buah, dan lauk di pasar tradisional sering 20–30% lebih murah daripada supermarket untuk kualitas yang sama.', save:200000 },
  { cat:'Transport', title:'Naik transportasi umum 2× seminggu', text:'Ganti ojek online dengan bus atau kereta 2 hari seminggu. Sekali ojek Rp 20.000, bus Rp 4.000 — selisihnya terasa.', save:240000 },
  { cat:'Transport', title:'Servis motor rutin',             text:'Motor yang diservis berkala memakai bensin lebih irit dan jarang rusak mendadak. Ganti oli tiap 2.000–3.000 km.', save:100000 },
  { cat:'Listrik',   title:'Matikan lampu, cabut charger',   text:'Cabut charger yang tidak dipakai dan matikan lampu ruangan kosong. Perangkat standby tetap menyedot listrik.', save:75000 },
  { cat:'Listrik',   title:'Atur AC di 25°C',                text:'Setiap 1°C lebih dingin menaikkan tagihan sekitar 6%. Suhu 25°C sudah nyaman untuk tidur.', save:120000 },
  { cat:'Belanja',   title:'Tunggu 3 hari sebelum membeli',  text:'Barang yang bukan kebutuhan ditunda 3 hari dulu. Sering kali keinginannya hilang sendiri — itu tanda memang tidak perlu.', save:400000 },
  { cat:'Belanja',   title:'Beli pakaian di akhir musim',    text:'Diskon akhir musim bisa 30–50%. Beli baju anak satu ukuran lebih besar di obralan untuk dipakai musim depan.', save:150000 },
  { cat:'Umum',      title:'Bayar tagihan tepat waktu',      text:'Denda keterlambatan kartu kredit dan cicilan bisa Rp 50.000–150.000 per tagihan. Pasang pengingat 3 hari sebelum jatuh tempo.', save:100000 },
  { cat:'Umum',      title:'Sisihkan tabungan di awal gajian', text:'Begitu gajian masuk, pindahkan 20% ke rekening terpisah sebelum belanja apa pun. Yang tidak terlihat tidak akan terpakai.', save:1600000 },
  { cat:'Umum',      title:'Audit langganan tiap 3 bulan',   text:'Periksa semua langganan aplikasi dan streaming. Batalkan yang sudah 3 bulan tidak dibuka — uangnya lumayan.', save:150000 },
];
const TIP_CATS = ['Semua', 'Dapur', 'Transport', 'Listrik', 'Belanja', 'Umum'];

const LS_KEY = 'dompetku.v1';
const LS_THEME = 'dompetku.theme';

/* Tantangan Hemat 30 Hari — satu aksi kecil per hari. */
const CHALLENGE_TASKS = [
  'Bawa bekal dari rumah', 'Minum air putih, tanpa minuman manis', 'Matikan lampu yang tidak dipakai',
  'Jalan kaki untuk jarak dekat', 'Masak dengan bahan yang ada di kulkas', 'Hapus 1 langganan yang jarang dipakai',
  'Beli sayur di pasar tradisional', 'Bawa botol minum sendiri', 'Catat pengeluaran hari ini',
  'Tidak jajan online hari ini', 'Naik transportasi umum', 'Cuci baju dengan air dingin',
  'Rencanakan menu seminggu', 'Jual 1 barang yang tidak terpakai', 'Batasi streaming 1 jam',
  'Bawa tas belanja sendiri', 'Manfaatkan promo yang ada', 'Perbaiki barang rusak, jangan beli baru',
  'Minum kopi buatan sendiri', 'Habiskan stok di kulkas', 'Naik sepeda untuk jarak dekat',
  'Matikan AC 1 jam lebih awal', 'Bandingkan harga sebelum beli', 'Masak porsi pas, tanpa sisa',
  'Pakai lampu LED hemat energi', 'Batasi makan di luar minggu ini', 'Catat semua pengeluaran hari ini',
  'Tukar buku/mainan dengan tetangga', 'Buat daftar belanja & patuhi', 'Hitung total hemat bulan ini',
];

/* ---------- Util ---------- */
const $ = s => document.querySelector(s);
const $$ = s => Array.from(document.querySelectorAll(s));
function fmt(n){ return 'Rp ' + Math.round(n).toLocaleString('id-ID'); }
function fmtShort(n){ return 'Rp ' + (n/1000000).toLocaleString('id-ID',{minimumFractionDigits:1, maximumFractionDigits:1}) + ' jt'; }
function fmtNum(n){ return Math.round(n).toLocaleString('id-ID'); }
function parseNum(v){ const n = parseInt(String(v).replace(/[^0-9]/g,''), 10); return isNaN(n) ? 0 : n; }
function pct(part, whole){ return whole > 0 ? (part/whole*100) : 0; }
/* Pembulatan persen dari bilangan bulat (hindari galat floating-point,
   mis. 4600000/8000000*100 yang seharusnya 57,5% bukan 57,4999%). */
function pctRound(part, whole){ return whole > 0 ? Math.round(part * 100 / whole) : 0; }
function uid(p){ return p + Date.now().toString(36) + Math.floor(Math.random()*1e6).toString(36); }
function esc(s){ return String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }

/* ---------- State ---------- */
let state = null;
function seedState(){
  return {
    budget: JSON.parse(JSON.stringify(DEFAULT_BUDGET)),
    expenses: JSON.parse(JSON.stringify(SEED_EXPENSES)),
    goals: JSON.parse(JSON.stringify(SEED_GOALS)),
    sim: { monthly: null, rate: 5, custom: false },
    challenge: Array(30).fill(false),
  };
}
function load(){
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) {
      const s = JSON.parse(raw);
      if (s && s.budget && Array.isArray(s.expenses) && Array.isArray(s.goals)) {
        state = s;
        if (!state.sim) state.sim = { monthly: null, rate: 5, custom: false };
        if (!Array.isArray(state.challenge) || state.challenge.length !== 30) state.challenge = Array(30).fill(false);
        return;
      }
    }
  } catch(e) { /* localStorage rusak / tidak tersedia: pakai contoh */ }
  state = seedState();
  save();
}
function save(){
  try { localStorage.setItem(LS_KEY, JSON.stringify(state)); } catch(e) { /* abaikan */ }
}
function budgetTotal(){ return CATEGORIES.reduce((t,c) => t + (state.budget.amounts[c.key]||0), 0); }
function spentByCat(){
  const m = Object.fromEntries(CATEGORIES.map(c => [c.key, 0]));
  for (const e of state.expenses) if (m[e.cat] !== undefined) m[e.cat] += e.amount;
  return m;
}
function spentTotal(){ return state.expenses.reduce((t,e) => t + e.amount, 0); }
function groupSplit(){
  let need = 0, want = 0;
  for (const c of CATEGORIES) (c.group === 'need' ? need += state.budget.amounts[c.key]||0 : want += state.budget.amounts[c.key]||0);
  return { need, want };
}

/* ---------- Grafik Canvas (murni, tanpa library) ---------- */
/* Warna teks/garis grafik mengikuti tema (gelap/terang) agar tetap terbaca. */
function themeColors(){
  const dark = document.documentElement.dataset.theme === 'dark';
  return dark
    ? { ink:'#f1f5f9', muted:'#94a3b8', grid:'#334155', card:'#1a2438' }
    : { ink:'#1f2937', muted:'#6b7280', grid:'#e5ddd0', card:'#ffffff' };
}
/* Animasi menggambar: progress 0..1 (1 = selesai). Dipanggil lewat animateDraw. */
function animateDraw(fn, dur){
  dur = dur || 550;
  const start = performance.now();
  function frame(t){
    const p = Math.min(1, (t - start) / dur);
    const e = 1 - Math.pow(1 - p, 3); /* easeOutCubic */
    fn(e);
    if (p < 1) requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
function prep(canvas){
  const dpr = window.devicePixelRatio || 1;
  const cw = parseInt(canvas.getAttribute('width'), 10);
  const ch = parseInt(canvas.getAttribute('height'), 10);
  canvas.style.width = cw + 'px';
  canvas.style.height = 'auto';
  canvas.width = Math.round(cw * dpr);
  canvas.height = Math.round(ch * dpr);
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, cw, ch);
  return { ctx, w: cw, h: ch };
}
function drawDonut(canvas, entries, progress){
  progress = (progress === undefined) ? 1 : progress;
  const { ctx, w, h } = prep(canvas);
  const total = entries.reduce((t,e) => t + e.value, 0) || 1;
  const cx = w/2, cy = h/2, R = Math.min(w,h)/2 - 8, r = R * 0.62;
  let a = -Math.PI/2;
  const sweepTotal = Math.PI * 2 * progress;
  let drawn = 0;
  for (const e of entries){
    const sweep = (e.value/total) * Math.PI * 2;
    const take = Math.max(0, Math.min(sweep, sweepTotal - drawn));
    if (take > 0) {
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, R, a, a + take);
      ctx.closePath();
      ctx.fillStyle = e.color; ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
    }
    a += sweep; drawn += sweep;
  }
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI*2); ctx.fillStyle = themeColors().card; ctx.fill();
}
function drawVBar(canvas, entries, fmtVal, progress){
  progress = (progress === undefined) ? 1 : progress;
  const { ctx, w, h } = prep(canvas);
  const C = themeColors();
  const padL = 8, padR = 8, padT = 26, padB = 30;
  const max = Math.max.apply(null, entries.map(e => e.value).concat([1]));
  const cw = w - padL - padR, ch = h - padT - padB;
  const slot = cw / entries.length, bw = Math.min(42, slot * 0.6);
  ctx.font = '600 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  entries.forEach((e, i) => {
    const x = padL + slot*i + slot/2;
    const bh = (e.value/max) * ch * progress;
    const y = padT + (ch - bh);
    ctx.fillStyle = e.color;
    ctx.beginPath();
    const r = 5;
    ctx.moveTo(x-bw/2, y+bh); ctx.lineTo(x-bw/2, y+r); ctx.arcTo(x-bw/2, y, x-bw/2+r, y, r);
    ctx.lineTo(x+bw/2-r, y); ctx.arcTo(x+bw/2, y, x+bw/2, y+r, r); ctx.lineTo(x+bw/2, y+bh); ctx.closePath(); ctx.fill();
    if (progress >= 1) {
      ctx.fillStyle = C.ink;
      ctx.fillText(fmtVal(e.value), x, y - 8);
    }
    ctx.fillStyle = C.muted;
    ctx.font = '10px system-ui, sans-serif';
    ctx.fillText(e.label, x, h - 10);
    ctx.font = '600 11px system-ui, sans-serif';
  });
  ctx.strokeStyle = C.grid; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(padL, padT+ch); ctx.lineTo(w-padR, padT+ch); ctx.stroke();
}
function drawCompare(canvas, rows, progress){
  /* rows: [{label, color, budget, spent}] — batang horizontal berpasangan */
  progress = (progress === undefined) ? 1 : progress;
  const { ctx, w, h } = prep(canvas);
  const C = themeColors();
  const padL = 92, padR = 64, padT = 6, rowH = 34, barH = 10, gap = 4;
  const max = Math.max.apply(null, rows.map(r => Math.max(r.budget, r.spent)).concat([1]));
  const cw = w - padL - padR;
  ctx.font = '11px system-ui, sans-serif';
  rows.forEach((r, i) => {
    const y0 = padT + i*rowH;
    ctx.fillStyle = C.ink; ctx.textAlign = 'right';
    ctx.fillText(r.label, padL - 8, y0 + 13);
    const bw = (r.budget/max) * cw * progress, sw = (r.spent/max) * cw * progress;
    ctx.fillStyle = '#0e7c66';
    ctx.beginPath(); ctx.roundRect(padL, y0, Math.max(bw, 2), barH, 4); ctx.fill();
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath(); ctx.roundRect(padL, y0 + barH + gap, Math.max(sw, 2), barH, 4); ctx.fill();
    if (progress >= 1) {
      ctx.fillStyle = C.muted; ctx.textAlign = 'left';
      ctx.fillText(fmtShort(r.budget), padL + bw + 5, y0 + 9);
      ctx.fillText(fmtShort(r.spent), padL + sw + 5, y0 + barH + gap + 9);
    }
  });
  ctx.fillStyle = C.muted; ctx.textAlign = 'left'; ctx.font = '600 11px system-ui, sans-serif';
  ctx.fillText('■ Anggaran', padL, h - 4);
  ctx.fillStyle = '#b45309';
  ctx.fillText('■ Terlacak', padL + 92, h - 4);
}

/* ---------- Render: Beranda ---------- */
function renderHome(){
  const income = state.budget.income;
  const budget = budgetTotal();
  const spent = spentTotal();
  const save = income - budget;
  const savePct = pct(save, income);
  const spentPct = pct(spent, budget);
  const anim = animateCharts;

  const setVal = (sel, val) => { const el = $(sel); if (anim) countUp(el, val); else el.textContent = fmt(val); };
  setVal('#sumIncome', income);
  setVal('#sumBudget', budget);
  $('#sumBudget').nextElementSibling.textContent = pctRound(budget, income) + '% dari pemasukan';
  setVal('#sumSpent', spent);
  $('#sumSpentSub').textContent = pctRound(spent, budget) + '% dari anggaran belanja';
  setVal('#sumSave', save);
  $('#sumSaveSub').textContent = pctRound(save, income) + '% dari pemasukan';

  const health = $('#healthValue'), note = $('#healthNote'), meter = $('#healthMeter');
  if (save < 0) {
    health.textContent = 'Defisit'; note.textContent = 'Pengeluaran melebihi pemasukan ' + fmt(-save) + ' — kurangi kategori keinginan dulu.';
  } else if (savePct >= 20) {
    health.textContent = 'Sehat'; note.textContent = 'Tabungan ' + pctRound(save, income) + '% dari pemasukan — di atas patokan 20%.';
  } else if (savePct >= 10) {
    health.textContent = 'Cukup'; note.textContent = 'Tabungan ' + pctRound(save, income) + '% — cukup, tapi usahakan sampai 20%.';
  } else {
    health.textContent = 'Tipis'; note.textContent = 'Tabungan hanya ' + pctRound(save, income) + '% — sisakan lebih di awal gajian.';
  }
  meter.style.width = Math.max(0, Math.min(100, savePct)) + '%';

  $('#donutTotal').textContent = fmtShort(budget);
  const entries = CATEGORIES.map(c => ({ label: c.label, value: state.budget.amounts[c.key]||0, color: c.color }));
  if (anim) animateDraw(p => drawDonut($('#chartDonut'), entries, p)); else drawDonut($('#chartDonut'), entries, 1);
  $('#donutLegend').innerHTML = entries.map(e =>
    '<li><span class="dot" style="background:' + e.color + '"></span>' + esc(e.label) +
    '<span class="amt">' + fmt(e.value) + '</span><span class="pct">' + pctRound(e.value, budget) + '%</span></li>'
  ).join('');

  const spentMap = spentByCat();
  const compareRows = CATEGORIES.map(c => ({
    label: c.short, color: c.color,
    budget: state.budget.amounts[c.key]||0, spent: spentMap[c.key]||0,
  }));
  if (anim) animateDraw(p => drawCompare($('#chartCompare'), compareRows, p)); else drawCompare($('#chartCompare'), compareRows, 1);
  $('#compareFoot').textContent = 'Sisa anggaran belanja: ' + fmt(Math.max(0, budget - spent)) + '.';

  const tb = $('#categoryTable tbody');
  tb.innerHTML = CATEGORIES.map(c => {
    const b = state.budget.amounts[c.key]||0, s = spentMap[c.key]||0, left = b - s;
    const used = pctRound(s, b);
    const over = s > b;
    return '<tr><td><span class="dot" style="background:' + c.color + ';width:11px;height:11px;border-radius:4px;display:inline-block;margin-right:7px"></span>' + esc(c.label) + '</td>' +
      '<td class="num">' + fmt(b) + '</td><td class="num">' + fmt(s) + '</td>' +
      '<td class="num">' + fmt(left) + '</td>' +
      '<td><div style="display:flex;align-items:center;gap:8px"><div class="bar-mini"><span class="' + (over ? 'over' : '') + '" style="width:' + Math.min(100, used) + '%"></span></div>' +
      '<span class="pill' + (over ? ' over' : '') + '">' + used + '%</span></div></td></tr>';
  }).join('');

  renderScore();
  renderInsights();
}

/* ---------- Render: Kalkulator ---------- */
function buildBudgetInputs(){
  const box = $('#budgetInputs');
  box.innerHTML = CATEGORIES.map(c =>
    '<label class="field cat-row"><span><span class="swatch" style="background:' + c.color + '"></span>' + esc(c.label) + '</span>' +
    '<input type="text" inputmode="numeric" data-cat="' + c.key + '" value="' + fmtNum(state.budget.amounts[c.key]||0) + '"></label>'
  ).join('');
  $$('#budgetInputs input').forEach(inp => {
    inp.addEventListener('input', () => { recalcFromInputs(); });
    inp.addEventListener('blur', () => { inp.value = fmtNum(parseNum(inp.value)); });
  });
}
function readBudgetInputs(){
  const income = parseNum($('#inIncome').value);
  const amounts = {};
  $$('#budgetInputs input').forEach(inp => { amounts[inp.dataset.cat] = parseNum(inp.value); });
  return { income, amounts };
}
function recalcFromInputs(){
  const { income, amounts } = readBudgetInputs();
  const expense = CATEGORIES.reduce((t,c) => t + (amounts[c.key]||0), 0);
  const remain = income - expense;
  const savePct = pct(remain, income);
  const { need, want } = (() => {
    let n = 0, w = 0;
    for (const c of CATEGORIES) (c.group === 'need' ? n += amounts[c.key]||0 : w += amounts[c.key]||0);
    return { need: n, want: w };
  })();
  $('#calcIncome').textContent = fmt(income);
  $('#calcExpense').textContent = fmt(expense);
  const remEl = $('#calcRemain');
  remEl.textContent = fmt(remain);
  remEl.className = remain >= 0 ? 'good' : 'bad';
  $('#calcSavePct').textContent = pctRound(remain, income) + '%';
  $('#calcRule').textContent = 'Kebutuhan ' + pctRound(need, income) + '% · Keinginan ' + pctRound(want, income) + '% · Tabungan ' + pctRound(remain, income) + '%';
  const v = $('#calcVerdict');
  if (remain < 0) {
    v.textContent = 'Pengeluaran melebihi pemasukan ' + fmt(-remain) + '. Kurangi dulu kategori keinginan (hiburan, belanja) sampai sisa tidak minus.';
    v.classList.add('warn');
  } else if (savePct >= 20) {
    v.textContent = 'Anggaranmu sehat. Tabungan ' + pctRound(remain, income) + '% sudah di atas patokan 20% — pertahankan.';
    v.classList.remove('warn');
  } else if (savePct >= 10) {
    v.textContent = 'Cukup baik — tabungan ' + pctRound(remain, income) + '%. Coba tekan satu kategori keinginan supaya tabungan menyentuh 20%.';
    v.classList.add('warn');
  } else {
    v.textContent = 'Tabungan hanya ' + pctRound(remain, income) + '%. Sisihkan tabungan di awal gajian sebelum belanja apa pun.';
    v.classList.add('warn');
  }
  const budgetEntries = CATEGORIES.map(c => ({ label: c.short, value: amounts[c.key]||0, color: c.color }));
  if (animateCharts) animateDraw(p => drawVBar($('#chartBudget'), budgetEntries, v2 => fmtShort(v2), p));
  else drawVBar($('#chartBudget'), budgetEntries, v2 => fmtShort(v2), 1);
}
function renderCalculator(){
  $('#inIncome').value = fmtNum(state.budget.income);
  buildBudgetInputs();
  recalcFromInputs();
}

/* ---------- Render: Pelacak ---------- */
let currentFilter = 'all';
function renderTracker(){
  const catSel = $('#exCat'), filSel = $('#exFilter');
  if (!catSel.options.length) {
    catSel.innerHTML = CATEGORIES.map(c => '<option value="' + c.key + '">' + esc(c.label) + '</option>').join('');
    filSel.innerHTML = '<option value="all">Semua kategori</option>' +
      CATEGORIES.map(c => '<option value="' + c.key + '">' + esc(c.label) + '</option>').join('');
  }
  const list = state.expenses.filter(e => currentFilter === 'all' || e.cat === currentFilter)
    .slice().sort((a,b) => (b.date||'').localeCompare(a.date||''));
  const total = list.reduce((t,e) => t + e.amount, 0);
  $('#filterTotal').textContent = fmt(total);
  $('#expenseCount').textContent = state.expenses.length + ' catatan · total ' + fmt(spentTotal());
  const ul = $('#expenseList');
  ul.innerHTML = list.length ? list.map(e =>
    '<li><span class="ex-dot" style="background:' + CAT[e.cat].color + '"></span>' +
    '<span class="ex-main"><span class="ex-name">' + esc(e.name) + '</span><br>' +
    '<span class="ex-meta">' + esc(CAT[e.cat].label) + ' · ' + esc(e.date) + '</span></span>' +
    '<span class="ex-amt">' + fmt(e.amount) + '</span>' +
    '<button type="button" class="btn danger small" data-del="' + e.id + '">Hapus</button></li>'
  ).join('') : '<li class="empty">Belum ada catatan untuk filter ini.</li>';
  const trackerEntries = CATEGORIES.map(c => ({
    label: c.short, value: state.expenses.filter(e => e.cat === c.key).reduce((t,e) => t + e.amount, 0), color: c.color,
  }));
  if (animateCharts) animateDraw(p => drawVBar($('#chartTracker'), trackerEntries, v => fmtShort(v), p));
  else drawVBar($('#chartTracker'), trackerEntries, v => fmtShort(v), 1);
}

/* ---------- Render: Tujuan ---------- */
function renderGoals(){
  const box = $('#goalList');
  if (!state.goals.length) { box.innerHTML = '<article class="panel"><p class="empty">Belum ada tujuan. Buat tujuan pertamamu di formulir sebelah.</p></article>'; return; }
  box.innerHTML = state.goals.map(g => {
    const p = pctRound(g.saved, g.target);
    const done = g.saved >= g.target;
    return '<article class="goal-card">' +
      '<div class="goal-top"><div><p class="goal-name">' + esc(g.name) + '</p>' +
      '<p class="goal-date">Target selesai: ' + esc(g.date) + '</p></div>' +
      '<button type="button" class="btn danger small" data-goal-del="' + g.id + '">Hapus</button></div>' +
      '<div class="goal-amounts"><span>Terkumpul <strong>' + fmt(g.saved) + '</strong></span><span>dari <strong>' + fmt(g.target) + '</strong></span></div>' +
      '<div class="goal-bar"><span style="width:' + Math.min(100, p) + '%"></span></div>' +
      '<p class="goal-pct">' + p + '% ' + (done ? '· <span class="goal-done">Tercapai!</span>' : '· kurang ' + fmt(Math.max(0, g.target - g.saved))) + '</p>' +
      '<div class="goal-actions"><div class="goal-add"><input type="text" inputmode="numeric" placeholder="Tambah dana (Rp)" data-goal-add="' + g.id + '" aria-label="Tambah dana untuk ' + esc(g.name) + '">' +
      '<button type="button" class="btn small" data-goal-addbtn="' + g.id + '">+ Tambah</button></div></div>' +
      '</article>';
  }).join('');
}

/* ---------- Render: Tips ---------- */
let tipFilter = 'Semua';
function renderTips(){
  $('#tipChips').innerHTML = TIP_CATS.map(c =>
    '<button type="button" class="chip' + (c === tipFilter ? ' active' : '') + '" data-tip="' + c + '">' + c + '</button>'
  ).join('');
  const list = TIPS.filter(t => tipFilter === 'Semua' || t.cat === tipFilter);
  $('#tipsGrid').innerHTML = list.map(t =>
    '<article class="tip-card"><p class="tip-cat">' + esc(t.cat) + '</p><h3>' + esc(t.title) + '</h3>' +
    '<p>' + esc(t.text) + '</p><p class="tip-save">Perkiraan hemat: <strong>' + fmt(t.save) + '/bulan</strong></p></article>'
  ).join('');
}

/* ---------- Animasi angka (count-up) ---------- */
function countUp(el, target, dur){
  dur = dur || 500;
  const start = performance.now();
  function frame(t){
    const p = Math.min(1, (t - start) / dur);
    const e = 1 - Math.pow(1 - p, 3);
    el.textContent = fmt(target * e);
    if (p < 1) requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
let animateCharts = false; /* true saat halaman baru dibuka (grafik beranimasi) */

/* ---------- Gamifikasi: Skor Hemat + Lencana ---------- */
function computeScore(){
  const income = state.budget.income;
  const budget = budgetTotal();
  const spent = spentTotal();
  const save = income - budget;
  const savePct = pct(save, income);
  let s = 0;
  s += Math.min(40, Math.max(0, savePct / 25 * 40));                    /* tabungan: maks 40 */
  const over = CATEGORIES.filter(c => (spentByCat()[c.key]||0) > (state.budget.amounts[c.key]||0)).length;
  s += Math.max(0, 30 - over * 10);                                     /* patuh anggaran: maks 30 */
  s += state.expenses.length >= 10 ? 15 : state.expenses.length >= 5 ? 10 : state.expenses.length >= 1 ? 5 : 0; /* konsisten mencatat: maks 15 */
  const avgGoal = state.goals.length ? state.goals.reduce((t,g) => t + Math.min(100, g.saved/g.target*100), 0) / state.goals.length : 0;
  s += Math.round(avgGoal / 100 * 15);                                  /* progres tujuan: maks 15 */
  return Math.max(0, Math.min(100, Math.round(s)));
}
function longestStreak(){
  let best = 0, cur = 0;
  for (const d of state.challenge) { cur = d ? cur + 1 : 0; best = Math.max(best, cur); }
  return best;
}
function renderScore(){
  const score = computeScore();
  const arc = $('#scoreArc');
  const C = 2 * Math.PI * 44;
  arc.style.transition = 'stroke-dashoffset .8s ease';
  arc.style.strokeDashoffset = String(C * (1 - score / 100));
  const numEl = $('#scoreNum');
  if (animateCharts) {
    const start = performance.now();
    (function frame(t){
      const p = Math.min(1, (t - start) / 600);
      numEl.textContent = String(Math.round(score * (1 - Math.pow(1 - p, 3))));
      if (p < 1) requestAnimationFrame(frame);
    })(start);
  } else numEl.textContent = String(score);
  $('#scoreText').textContent =
    score >= 90 ? 'Luar biasa — pertahankan kebiasaan ini, tabunganmu di jalur yang tepat.' :
    score >= 75 ? 'Sangat baik — tinggal sedikit lagi menuju skor sempurna.' :
    score >= 60 ? 'Baik — ada ruang untuk naik dengan mencatat lebih rajin.' :
    score >= 40 ? 'Cukup — mulai dari sisihkan tabungan di awal gajian.' :
    'Perlu diperbaiki — kurangi kategori keinginan dan catat setiap pengeluaran.';
  const streak = longestStreak();
  const badges = [
    { icon:'💰', name:'Penabung Disiplin', desc:'Tabungan ≥ 20% dari pemasukan', earned: pct(state.budget.income - budgetTotal(), state.budget.income) >= 20 },
    { icon:'📝', name:'Pencatat Rajin', desc:'10+ pengeluaran tercatat', earned: state.expenses.length >= 10 },
    { icon:'⚖️', name:'Anggaran Sehat', desc:'Tidak ada kategori yang jebol', earned: CATEGORIES.every(c => (spentByCat()[c.key]||0) <= (state.budget.amounts[c.key]||0)) },
    { icon:'🎯', name:'Target Tercapai', desc:'Satu tujuan tabungan mencapai 100%', earned: state.goals.some(g => g.saved >= g.target) },
    { icon:'🔥', name:'Hemat 7 Hari', desc:'Selesaikan 7 hari tantangan berturut-turut', earned: streak >= 7 },
  ];
  $('#badgeList').innerHTML = badges.map(b =>
    '<div class="badge' + (b.earned ? ' earned' : ' locked') + '">' +
    '<span class="b-ico">' + (b.earned ? b.icon : '🔒') + '</span>' +
    '<span><b>' + esc(b.name) + '</b><small>' + esc(b.desc) + '</small></span></div>'
  ).join('');
}

/* ---------- Wawasan otomatis ---------- */
function renderInsights(){
  const spentMap = spentByCat();
  const spent = spentTotal();
  const budget = budgetTotal();
  const items = [];
  /* Kategori terbesar yang terlacak */
  let top = CATEGORIES[0];
  for (const c of CATEGORIES) if ((spentMap[c.key]||0) > (spentMap[top.key]||0)) top = c;
  items.push({ icon:'👑', title:'Kategori terbesar: ' + top.label,
    html:'Terlacak <strong>' + fmt(spentMap[top.key]||0) + '</strong> (' + pctRound(spentMap[top.key]||0, spent) + '% dari total). Wajar — ini kebutuhan pokok.' });
  /* Paling mendekati batas anggaran */
  let near = CATEGORIES[0], nearPct = -1;
  for (const c of CATEGORIES) {
    const p = pct(spentMap[c.key]||0, state.budget.amounts[c.key]||0);
    if (p > nearPct) { nearPct = p; near = c; }
  }
  items.push({ icon:'⚠️', title:'Paling mendekati batas: ' + near.label,
    html:'Sudah <strong>' + pctRound(spentMap[near.key]||0, state.budget.amounts[near.key]||0) + '%</strong> dari anggaran (' + fmt(spentMap[near.key]||0) + ' dari ' + fmt(state.budget.amounts[near.key]||0) + '). Sisakan ' + fmt(Math.max(0, (state.budget.amounts[near.key]||0) - (spentMap[near.key]||0))) + ' sampai akhir bulan.' });
  /* Proyeksi akhir bulan dari laju harian (hari ini 26 Nov, bulan 30 hari) */
  const day = 26, daysInMonth = 30;
  const daily = spent / day;
  const projected = Math.round(daily * daysInMonth);
  items.push({ icon:'📈', title:'Proyeksi akhir bulan: ' + fmt(projected),
    html:'Dengan laju ' + fmt(Math.round(daily)) + '/hari, bulan ini berakhir di <strong>' + fmt(projected) + '</strong> — ' +
    (projected <= budget ? 'di bawah anggaran <strong>' + fmt(budget - projected) + '</strong>. Aman.' : 'melewati anggaran <strong>' + fmt(projected - budget) + '</strong>. Rem sekarang.') });
  /* Saran hemat spesifik dari kategori keinginan terbesar */
  let want = null;
  for (const c of CATEGORIES) if (c.group === 'want' && (!want || (state.budget.amounts[c.key]||0) > (state.budget.amounts[want.key]||0))) want = c;
  const cut = Math.round((state.budget.amounts[want.key]||0) * 0.2 / 1000) * 1000;
  items.push({ icon:'💡', title:'Saran hemat: kurangi ' + want.label,
    html:'Potong 20% anggaran ' + want.label.toLowerCase() + ' (' + fmt(cut) + '/bulan) = <strong>' + fmt(cut * 12) + '/tahun</strong> tambahan untuk tabungan.' });
  $('#insightList').innerHTML = items.map(i =>
    '<li><span class="i-ico">' + i.icon + '</span><span><b>' + esc(i.title) + '</b><span>' + i.html + '</span></span></li>'
  ).join('');
}

/* ---------- Simulasi Masa Depan ---------- */
function fvAnnuity(monthly, annualRate, years){
  const r = annualRate / 100 / 12, n = years * 12;
  if (r === 0) return monthly * n;
  return monthly * ((Math.pow(1 + r, n) - 1) / r);
}
function simMonthly(){
  if (state.sim.custom && state.sim.monthly) return state.sim.monthly;
  return Math.max(0, state.budget.income - budgetTotal());
}
function renderSim(){
  const monthly = simMonthly();
  const rate = state.sim.rate;
  const inp = $('#simMonthly');
  if (document.activeElement !== inp) inp.value = fmtNum(monthly);
  $$('#simRate .chip').forEach(ch => ch.classList.toggle('active', parseFloat(ch.dataset.rate) === rate));
  const y1 = fvAnnuity(monthly, rate, 1), y5 = fvAnnuity(monthly, rate, 5), y10 = fvAnnuity(monthly, rate, 10);
  $('#sim1y').textContent = fmtShort(y1);
  $('#sim5y').textContent = fmtShort(y5);
  $('#sim10y').textContent = fmtShort(y10);
  const invested = monthly * 120, interest = Math.max(0, y10 - invested);
  $('#simNote').textContent = 'Dengan setoran ' + fmt(monthly) + '/bulan dan imbal hasil ' + rate + '%/tahun, dalam 10 tahun tabunganmu mencapai ' + fmtShort(y10) + ' — ' + fmtShort(interest) + ' di antaranya adalah bunga.';
  const entries = [
    { label:'1 thn', value:y1, color:'#2a9d8f' },
    { label:'5 thn', value:y5, color:'#0e7c66' },
    { label:'10 thn', value:y10, color:'#f59e0b' },
  ];
  if (animateCharts) animateDraw(p => drawVBar($('#chartSim'), entries, v => fmtShort(v), p));
  else drawVBar($('#chartSim'), entries, v => fmtShort(v), 1);
}

/* ---------- Tantangan Hemat 30 Hari ---------- */
function renderChallenge(){
  const done = state.challenge.filter(Boolean).length;
  const streak = longestStreak();
  $('#streakLabel').textContent = '🔥 Streak ' + streak + ' hari';
  $('#chalBar').style.width = (done / 30 * 100) + '%';
  $('#chalFoot').textContent = done + ' dari 30 hari selesai.' + (streak >= 7 ? ' Lencana “Hemat 7 Hari” terbuka!' : ' Selesaikan 7 hari berturut-turut untuk membuka lencana.');
  const firstOpen = state.challenge.findIndex(d => !d);
  $('#chalGrid').innerHTML = CHALLENGE_TASKS.map((t, i) =>
    '<button type="button" class="chal-day' + (state.challenge[i] ? ' done' : '') + (i === firstOpen ? ' today' : '') + '" data-day="' + i + '" aria-pressed="' + !!state.challenge[i] + '">' +
    '<b>Hari ' + (i + 1) + '</b><small>' + esc(t) + '</small></button>'
  ).join('');
}

/* ---------- Tema gelap / terang ---------- */
function applyTheme(theme){
  document.documentElement.dataset.theme = theme;
  try { localStorage.setItem(LS_THEME, theme); } catch(e) {}
  $('#themeLabel').textContent = theme === 'dark' ? 'Terang' : 'Gelap';
  /* grafik memakai warna teks sesuai tema — gambar ulang */
  renderHome(); renderCalculator(); renderTracker(); renderSim();
}
function initTheme(){
  let theme = 'light';
  try { theme = localStorage.getItem(LS_THEME) || theme; } catch(e) {}
  if (!theme || (theme !== 'dark' && theme !== 'light')) {
    theme = (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) ? 'dark' : 'light';
  }
  document.documentElement.dataset.theme = theme;
  $('#themeLabel').textContent = theme === 'dark' ? 'Terang' : 'Gelap';
}

/* ---------- Router ---------- */
const PAGES = ['beranda','kalkulator','pelacak','tujuan','simulasi','tips','tentang'];
function showPage(){
  let id = (location.hash || '#beranda').slice(1);
  if (!PAGES.includes(id)) id = 'beranda';
  PAGES.forEach(p => { $('#page-' + p).hidden = (p !== id); });
  $$('#mainNav a, .bottomnav a').forEach(a => a.classList.toggle('active', a.dataset.nav === id));
  $('#mainNav').classList.remove('open');
  $('#navToggle').classList.remove('open');
  $('#navToggle').setAttribute('aria-expanded', 'false');
  animateCharts = true;
  if (id === 'beranda') renderHome();
  if (id === 'kalkulator') renderCalculator();
  if (id === 'pelacak') renderTracker();
  if (id === 'tujuan') { renderGoals(); renderChallenge(); }
  if (id === 'simulasi') renderSim();
  if (id === 'tips') renderTips();
  animateCharts = false;
  window.scrollTo(0, 0);
}

/* ---------- Events ---------- */
function bind(){
  window.addEventListener('hashchange', showPage);

  $('#navToggle').addEventListener('click', () => {
    const nav = $('#mainNav'), btn = $('#navToggle');
    const open = !nav.classList.contains('open');
    nav.classList.toggle('open', open);
    btn.classList.toggle('open', open);
    btn.setAttribute('aria-expanded', String(open));
    btn.setAttribute('aria-label', open ? 'Tutup menu' : 'Buka menu');
  });
  $$('#mainNav a, .footer nav a').forEach(a => a.addEventListener('click', () => {
    $('#mainNav').classList.remove('open');
    $('#navToggle').classList.remove('open');
  }));

  $('#inIncome').addEventListener('input', recalcFromInputs);
  $('#inIncome').addEventListener('blur', e => { e.target.value = fmtNum(parseNum(e.target.value)); });
  $('#btnSaveBudget').addEventListener('click', () => {
    const { income, amounts } = readBudgetInputs();
    if (income <= 0) { $('#budgetSavedNote').textContent = 'Pemasukan harus lebih dari 0.'; $('#budgetSavedNote').classList.add('err'); return; }
    state.budget = { income, amounts };
    save();
    $('#budgetSavedNote').textContent = 'Anggaran tersimpan. Beranda dan Pelacak sekarang memakai angka ini.';
    $('#budgetSavedNote').classList.remove('err');
    renderHome();
  });
  $('#btnResetBudget').addEventListener('click', () => {
    state.budget = JSON.parse(JSON.stringify(DEFAULT_BUDGET));
    save();
    renderCalculator();
    renderHome();
    $('#budgetSavedNote').textContent = 'Anggaran dikembalikan ke contoh (pemasukan Rp 8.000.000).';
    $('#budgetSavedNote').classList.remove('err');
  });

  $('#expenseForm').addEventListener('submit', e => {
    e.preventDefault();
    const name = $('#exName').value.trim();
    const amount = parseNum($('#exAmount').value);
    const cat = $('#exCat').value;
    const date = $('#exDate').value || '2026-11-26';
    const note = $('#expenseNote');
    if (!name) { note.textContent = 'Isi dulu nama pengeluarannya.'; note.classList.add('err'); return; }
    if (amount <= 0) { note.textContent = 'Jumlah harus lebih dari 0.'; note.classList.add('err'); return; }
    state.expenses.push({ id: uid('e'), name, cat, amount, date });
    save();
    note.textContent = 'Pengeluaran "' + name + '" (' + fmt(amount) + ') ditambahkan.';
    note.classList.remove('err');
    e.target.reset();
    $('#exDate').value = '2026-11-26';
    renderTracker(); renderHome();
  });
  $('#exFilter').addEventListener('change', e => { currentFilter = e.target.value; renderTracker(); });
  $('#expenseList').addEventListener('click', e => {
    const btn = e.target.closest('[data-del]');
    if (!btn) return;
    state.expenses = state.expenses.filter(x => x.id !== btn.dataset.del);
    save(); renderTracker(); renderHome();
  });

  $('#goalForm').addEventListener('submit', e => {
    e.preventDefault();
    const name = $('#goalName').value.trim();
    const target = parseNum($('#goalTarget').value);
    const saved = parseNum($('#goalSaved').value);
    const date = $('#goalDate').value || '2027-06-30';
    const note = $('#goalNote');
    if (!name) { note.textContent = 'Isi dulu nama tujuannya.'; note.classList.add('err'); return; }
    if (target <= 0) { note.textContent = 'Target harus lebih dari 0.'; note.classList.add('err'); return; }
    if (saved < 0 || saved > target * 5) { note.textContent = 'Jumlah terkumpul tidak wajar.'; note.classList.add('err'); return; }
    state.goals.push({ id: uid('g'), name, target, saved, date });
    save();
    note.textContent = 'Tujuan "' + name + '" tersimpan.';
    note.classList.remove('err');
    e.target.reset();
    $('#goalSaved').value = '0';
    $('#goalDate').value = '2027-06-30';
    renderGoals();
  });
  $('#goalList').addEventListener('click', e => {
    const del = e.target.closest('[data-goal-del]');
    if (del) { state.goals = state.goals.filter(g => g.id !== del.dataset.goalDel); save(); renderGoals(); return; }
    const add = e.target.closest('[data-goal-addbtn]');
    if (add) {
      const input = document.querySelector('[data-goal-add="' + add.dataset.goalAddbtn + '"]');
      const amt = parseNum(input ? input.value : '0');
      if (amt <= 0) return;
      const g = state.goals.find(x => x.id === add.dataset.goalAddbtn);
      if (!g) return;
      g.saved += amt;
      save(); renderGoals();
    }
  });

  $('#tipChips').addEventListener('click', e => {
    const chip = e.target.closest('[data-tip]');
    if (!chip) return;
    tipFilter = chip.dataset.tip;
    renderTips();
  });

  /* Tema gelap / terang */
  $('#themeToggle').addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    applyTheme(next);
  });

  /* Simulasi masa depan */
  $('#simMonthly').addEventListener('input', e => {
    state.sim.monthly = parseNum(e.target.value);
    state.sim.custom = true;
    save(); renderSim();
  });
  $('#simMonthly').addEventListener('blur', e => { e.target.value = fmtNum(parseNum(e.target.value)); });
  $('#simRate').addEventListener('click', e => {
    const chip = e.target.closest('[data-rate]');
    if (!chip) return;
    state.sim.rate = parseFloat(chip.dataset.rate);
    save(); renderSim();
  });

  /* Tantangan 30 hari */
  $('#chalGrid').addEventListener('click', e => {
    const day = e.target.closest('[data-day]');
    if (!day) return;
    const i = parseInt(day.dataset.day, 10);
    state.challenge[i] = !state.challenge[i];
    save(); renderChallenge(); renderScore();
  });
}

/* ---------- Init ---------- */
load();
initTheme();
bind();
renderTips();
showPage();
