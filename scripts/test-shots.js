/* Uji fungsional + screenshot DompetKu (Playwright headless).
   Jalankan: node scripts/test-shots.js
   - Membuka app/index.html dari file lokal (tanpa network).
   - Menguji semua kontrol (navigasi, kalkulator, pelacak, tujuan, tips, menu HP,
     tema gelap, skor/lencana, wawasan, simulasi, tantangan, nav bawah).
   - Mengambil 6 screenshot ke screenshots/. */
const { chromium } = require('/home/hatch/muse-web3-bot/node_modules/playwright-core');
const path = require('path');

const SITE = 'file://' + path.resolve(__dirname, '../app/index.html');
const SHOTS = path.resolve(__dirname, '../screenshots');
const CHROME = '/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome';

let pass = 0, fail = 0;
function check(name, ok, extra) {
  if (ok) { pass++; console.log('  PASS  ' + name); }
  else { fail++; console.log('  FAIL  ' + name + (extra ? ' — ' + extra : '')); }
}

(async () => {
  const browser = await chromium.launch({ executablePath: CHROME, headless: true });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 1000 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });

  await page.goto(SITE, { waitUntil: 'load' });
  await page.waitForTimeout(900);

  console.log('== 1. Muat & angka awal ==');
  check('judul halaman', (await page.title()).includes('DompetKu'));
  check('pemasukan Rp 8.000.000', (await page.textContent('#sumIncome')) === 'Rp 8.000.000');
  check('anggaran Rp 6.000.000', (await page.textContent('#sumBudget')) === 'Rp 6.000.000');
  check('terlacak Rp 3.460.000', (await page.textContent('#sumSpent')) === 'Rp 3.460.000');
  check('sisa Rp 2.000.000', (await page.textContent('#sumSave')) === 'Rp 2.000.000');
  check('donat tergambar', await page.evaluate(() => {
    const c = document.querySelector('#chartDonut');
    const x = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    let n = 0; for (let i = 3; i < x.length; i += 4) if (x[i] > 0) n++;
    return n > 1000;
  }));
  check('grafik banding tergambar', await page.evaluate(() => {
    const c = document.querySelector('#chartCompare');
    const x = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    let n = 0; for (let i = 3; i < x.length; i += 4) if (x[i] > 0) n++;
    return n > 1000;
  }));
  check('tabel 8 kategori', (await page.$$('#categoryTable tbody tr')).length === 8);

  console.log('== 2. Navigasi ==');
  for (const [hash, id] of [['#kalkulator','page-kalkulator'],['#pelacak','page-pelacak'],['#tujuan','page-tujuan'],['#simulasi','page-simulasi'],['#tips','page-tips'],['#tentang','page-tentang'],['#beranda','page-beranda']]) {
    await page.click('a[href="' + hash + '"]');
    await page.waitForTimeout(150);
    check('nav ' + hash + ' tampil', await page.evaluate(i => !document.getElementById(i).hidden, id));
  }

  console.log('== 3. Screenshot desktop (data contoh) ==');
  await page.goto(SITE + '#beranda', { waitUntil: 'load' }); await page.waitForTimeout(800);
  await page.screenshot({ path: SHOTS + '/01-home-desktop.png' });
  await page.goto(SITE + '#kalkulator', { waitUntil: 'load' }); await page.waitForTimeout(800);
  await page.screenshot({ path: SHOTS + '/02-calculator-desktop.png' });
  await page.goto(SITE + '#pelacak', { waitUntil: 'load' }); await page.waitForTimeout(800);
  await page.screenshot({ path: SHOTS + '/03-tracker-desktop.png' });
  await page.goto(SITE + '#simulasi', { waitUntil: 'load' }); await page.waitForTimeout(800);
  await page.screenshot({ path: SHOTS + '/04-simulation-desktop.png' });
  console.log('  4 screenshot desktop tersimpan');

  console.log('== 4. Kalkulator ==');
  await page.goto(SITE + '#kalkulator', { waitUntil: 'load' }); await page.waitForTimeout(400);
  await page.fill('#inIncome', '9000000');
  await page.waitForTimeout(200);
  check('ubah pemasukan -> total ikut', (await page.textContent('#calcIncome')) === 'Rp 9.000.000');
  check('sisa jadi Rp 3.000.000', (await page.textContent('#calcRemain')) === 'Rp 3.000.000');
  await page.click('#btnSaveBudget');
  await page.waitForTimeout(200);
  check('simpan -> beranda ikut', (await page.evaluate(() => { location.hash = '#beranda'; return document.querySelector('#sumIncome').textContent; })) === 'Rp 9.000.000');
  await page.goto(SITE + '#kalkulator', { waitUntil: 'load' }); await page.waitForTimeout(300);
  await page.click('#btnResetBudget');
  await page.waitForTimeout(200);
  check('reset -> kembali Rp 8.000.000', (await page.textContent('#calcIncome')) === 'Rp 8.000.000');

  console.log('== 5. Pelacak ==');
  await page.goto(SITE + '#pelacak', { waitUntil: 'load' }); await page.waitForTimeout(400);
  const before = await page.textContent('#expenseCount');
  check('awal 14 catatan', before.includes('14 catatan'));
  await page.fill('#exName', 'Kopi susu gula aren');
  await page.selectOption('#exCat', 'makan');
  await page.fill('#exAmount', '25000');
  await page.click('#expenseForm button[type="submit"]');
  await page.waitForTimeout(300);
  check('tambah -> 15 catatan', (await page.textContent('#expenseCount')).includes('15 catatan'));
  check('total jadi Rp 3.485.000', (await page.textContent('#expenseCount')).includes('Rp 3.485.000'));
  await page.selectOption('#exFilter', 'makan');
  await page.waitForTimeout(200);
  check('filter makan -> Rp 1.425.000', (await page.textContent('#filterTotal')) === 'Rp 1.425.000');
  await page.selectOption('#exFilter', 'all');
  await page.waitForTimeout(200);
  // hapus item yang baru ditambah (tombol hapus pertama pada baris "Kopi susu gula aren")
  await page.evaluate(() => {
    const rows = Array.from(document.querySelectorAll('#expenseList li'));
    const row = rows.find(r => r.textContent.includes('Kopi susu gula aren'));
    if (row) row.querySelector('[data-del]').click();
  });
  await page.waitForTimeout(300);
  check('hapus -> kembali 14 catatan', (await page.textContent('#expenseCount')).includes('14 catatan'));
  // localStorage bertahan setelah reload
  await page.reload({ waitUntil: 'load' }); await page.waitForTimeout(400);
  await page.goto(SITE + '#pelacak', { waitUntil: 'load' }); await page.waitForTimeout(300);
  check('reload -> tetap 14 catatan (localStorage)', (await page.textContent('#expenseCount')).includes('14 catatan'));

  console.log('== 6. Tujuan tabungan ==');
  await page.goto(SITE + '#tujuan', { waitUntil: 'load' }); await page.waitForTimeout(400);
  check('awal 3 tujuan', (await page.$$('.goal-card')).length === 3);
  await page.fill('#goalName', 'HP baru');
  await page.fill('#goalTarget', '3000000');
  await page.fill('#goalSaved', '0');
  await page.click('#goalForm button[type="submit"]');
  await page.waitForTimeout(300);
  check('tambah tujuan -> 4', (await page.$$('.goal-card')).length === 4);
  await page.evaluate(() => {
    const cards = Array.from(document.querySelectorAll('.goal-card'));
    const card = cards.find(c => c.textContent.includes('HP baru'));
    const inp = card.querySelector('[data-goal-add]');
    inp.value = '500000';
    card.querySelector('[data-goal-addbtn]').click();
  });
  await page.waitForTimeout(300);
  check('tambah dana -> progres 17%', await page.evaluate(() => {
    const cards = Array.from(document.querySelectorAll('.goal-card'));
    const card = cards.find(c => c.textContent.includes('HP baru'));
    return card && card.textContent.includes('17%');
  }));
  await page.evaluate(() => {
    const cards = Array.from(document.querySelectorAll('.goal-card'));
    const card = cards.find(c => c.textContent.includes('HP baru'));
    if (card) card.querySelector('[data-goal-del]').click();
  });
  await page.waitForTimeout(300);
  check('hapus tujuan -> kembali 3', (await page.$$('.goal-card')).length === 3);

  console.log('== 7. Tips ==');
  await page.goto(SITE + '#tips', { waitUntil: 'load' }); await page.waitForTimeout(300);
  check('awal 12 tips', (await page.$$('.tip-card')).length === 12);
  await page.click('[data-tip="Dapur"]');
  await page.waitForTimeout(200);
  check('filter Dapur -> 3 tips', (await page.$$('.tip-card')).length === 3);
  await page.click('[data-tip="Semua"]');
  await page.waitForTimeout(200);
  check('filter Semua -> 12 tips', (await page.$$('.tip-card')).length === 12);

  console.log('== 7b. Fitur inovatif: skor, lencana, wawasan ==');
  await page.goto(SITE + '#beranda', { waitUntil: 'load' }); await page.waitForTimeout(900);
  check('skor hemat = 90', (await page.textContent('#scoreNum')) === '90');
  check('5 lencana tampil', (await page.$$('.badge')).length === 5);
  check('3 lencana terbuka', (await page.$$('.badge.earned')).length === 3);
  check('4 wawasan tampil', (await page.$$('#insightList li')).length === 4);
  check('wawasan: kategori terbesar Makan', (await page.textContent('#insightList')).includes('Makan & Dapur'));
  check('wawasan: proyeksi akhir bulan', (await page.textContent('#insightList')).includes('Proyeksi akhir bulan'));
  check('wawasan: saran hemat Rp/tahun', (await page.textContent('#insightList')).includes('/tahun'));

  console.log('== 7c. Fitur inovatif: simulasi masa depan ==');
  await page.goto(SITE + '#simulasi', { waitUntil: 'load' }); await page.waitForTimeout(600);
  check('simulasi default = Rp 2.000.000/bln', (await page.inputValue('#simMonthly')) === '2.000.000');
  check('simulasi 1 thn Rp 24,6 jt', (await page.textContent('#sim1y')) === 'Rp 24,6 jt');
  check('simulasi 5 thn Rp 136,0 jt', (await page.textContent('#sim5y')) === 'Rp 136,0 jt');
  check('simulasi 10 thn Rp 310,6 jt', (await page.textContent('#sim10y')) === 'Rp 310,6 jt');
  check('grafik simulasi tergambar', await page.evaluate(() => {
    const c = document.querySelector('#chartSim');
    const x = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    let n = 0; for (let i = 3; i < x.length; i += 4) if (x[i] > 0) n++;
    return n > 500;
  }));
  await page.click('[data-rate="8"]');
  await page.waitForTimeout(300);
  check('ganti imbal 8% -> 10 thn berubah', (await page.textContent('#sim10y')) !== 'Rp 310,6 jt');
  await page.click('[data-rate="5"]');
  await page.waitForTimeout(300);
  check('kembali 5% -> 10 thn Rp 310,6 jt', (await page.textContent('#sim10y')) === 'Rp 310,6 jt');

  console.log('== 7d. Fitur inovatif: tantangan 30 hari ==');
  await page.goto(SITE + '#tujuan', { waitUntil: 'load' }); await page.waitForTimeout(400);
  check('30 hari tantangan tampil', (await page.$$('.chal-day')).length === 30);
  check('streak awal 0 hari', (await page.textContent('#streakLabel')).includes('Streak 0 hari'));
  await page.click('.chal-day[data-day="0"]');
  await page.waitForTimeout(200);
  check('centang hari 1 -> streak 1 hari', (await page.textContent('#streakLabel')).includes('Streak 1 hari'));
  check('progres 1/30', (await page.textContent('#chalFoot')).includes('1 dari 30 hari'));
  await page.click('.chal-day[data-day="0"]');
  await page.waitForTimeout(200);
  check('batalkan hari 1 -> streak 0 hari', (await page.textContent('#streakLabel')).includes('Streak 0 hari'));
  // reload: tantangan tersimpan
  await page.click('.chal-day[data-day="0"]');
  await page.waitForTimeout(200);
  await page.reload({ waitUntil: 'load' }); await page.waitForTimeout(400);
  await page.goto(SITE + '#tujuan', { waitUntil: 'load' }); await page.waitForTimeout(400);
  check('reload -> hari 1 tetap tercentang', (await page.textContent('#streakLabel')).includes('Streak 1 hari'));
  await page.click('.chal-day[data-day="0"]');
  await page.waitForTimeout(200);

  console.log('== 7e. Fitur inovatif: tema gelap ==');
  await page.goto(SITE + '#beranda', { waitUntil: 'load' }); await page.waitForTimeout(400);
  check('tema awal terang', await page.evaluate(() => document.documentElement.dataset.theme === 'light'));
  await page.click('#themeToggle');
  await page.waitForTimeout(400);
  check('toggle -> tema gelap', await page.evaluate(() => document.documentElement.dataset.theme === 'dark'));
  check('label tombol jadi Terang', (await page.textContent('#themeLabel')) === 'Terang');
  await page.reload({ waitUntil: 'load' }); await page.waitForTimeout(400);
  check('reload -> tema gelap tersimpan', await page.evaluate(() => document.documentElement.dataset.theme === 'dark'));
  await page.waitForTimeout(800);
  await page.screenshot({ path: SHOTS + '/06-home-dark.png' });
  console.log('  screenshot dark mode tersimpan');
  await page.click('#themeToggle');
  await page.waitForTimeout(300);
  check('toggle lagi -> kembali terang', await page.evaluate(() => document.documentElement.dataset.theme === 'light'));

  console.log('== 8. Menu HP + nav bawah + screenshot mobile ==');
  const mctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const mp = await mctx.newPage();
  mp.on('pageerror', e => errors.push('mobile pageerror: ' + e.message));
  await mp.goto(SITE + '#beranda', { waitUntil: 'load' }); await mp.waitForTimeout(900);
  check('menu HP tertutup awal', await mp.evaluate(() => !document.querySelector('#mainNav').classList.contains('open')));
  check('nav bawah tampil (5 menu)', (await mp.$$('.bottomnav a')).length === 5);
  check('nav bawah: Beranda aktif', await mp.evaluate(() => document.querySelector('.bottomnav a[data-nav="beranda"]').classList.contains('active')));
  await mp.click('.bottomnav a[data-nav="simulasi"]');
  await mp.waitForTimeout(300);
  check('nav bawah Simulasi -> halaman simulasi tampil', await mp.evaluate(() => !document.getElementById('page-simulasi').hidden));
  await mp.click('.bottomnav a[data-nav="beranda"]');
  await mp.waitForTimeout(300);
  await mp.click('#navToggle');
  await mp.waitForTimeout(200);
  check('menu HP terbuka setelah klik', await mp.evaluate(() => document.querySelector('#mainNav').classList.contains('open')));
  await mp.click('#navToggle');
  await mp.waitForTimeout(200);
  await mp.screenshot({ path: SHOTS + '/05-home-mobile.png' });
  console.log('  screenshot mobile tersimpan');

  console.log('== 9. Error ==');
  check('tanpa pageerror/console error', errors.length === 0, errors.slice(0, 3).join(' | '));

  await browser.close();
  console.log('\nHASIL: ' + pass + ' PASS, ' + fail + ' FAIL');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error('FATAL', e); process.exit(2); });
