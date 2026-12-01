/* ==========================================================
   ARTHIX — "Connect your business" demo (demo.html)
   Everything runs in the browser. Nothing is uploaded or stored.
   ========================================================== */
(() => {
  const root = document.getElementById('connect');
  if (!root) return;

  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wait = (ms) => new Promise(r => setTimeout(r, reduceMotion ? 0 : ms));
  const esc = (s) => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* ---------- State ---------- */
  const state = {
    name: '', type: 'd2c', rev: '5to25',
    connected: new Map(),   // appId -> record count
    csvRows: null,          // parsed rows from upload
    csvName: '',
    useSample: false,
  };

  /* ---------- Formatting ---------- */
  const inr = (n) => {
    const a = Math.abs(n), s = n < 0 ? '−' : '';
    if (a >= 1e7) return `${s}₹${(a / 1e7).toFixed(2)} Cr`;
    if (a >= 1e5) return `${s}₹${(a / 1e5).toFixed(1)}L`;
    if (a >= 1e3) return `${s}₹${(a / 1e3).toFixed(1)}K`;
    return `${s}₹${Math.round(a)}`;
  };
  const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const monthLabel = (key) => { const [y, m] = key.split('-'); return `${MONTH_NAMES[+m - 1]} ${y.slice(2)}`; };

  /* ---------- Stepper ---------- */
  const steps = $$('.cstep', root);
  const stepperItems = $$('#stepper li', root);
  const goStep = (n) => {
    steps.forEach(s => s.classList.toggle('active', s.dataset.step === String(n)));
    stepperItems.forEach(li => {
      const s = +li.dataset.s;
      li.classList.toggle('active', s === n);
      li.classList.toggle('done', s < n);
    });
    const top = root.querySelector('.connect').getBoundingClientRect().top + window.scrollY - 90;
    if (Math.abs(window.scrollY - top) > 120) window.scrollTo({ top, behavior: reduceMotion ? 'auto' : 'smooth' });
  };

  /* ---------- Step 1 ---------- */
  const setupChoices = (groupId, key) => {
    $$(`#${groupId} .choice`, root).forEach(btn => btn.addEventListener('click', () => {
      $$(`#${groupId} .choice`, root).forEach(b => { b.classList.toggle('active', b === btn); b.setAttribute('aria-checked', String(b === btn)); });
      state[key] = btn.dataset.v;
      if (state.connected.size || state.useSample) resetSources(); // profile changed → regenerate
    }));
  };
  setupChoices('bizType', 'type');
  setupChoices('bizRev', 'rev');

  const nameInput = $('#bizName');
  $('#toStep2').addEventListener('click', () => {
    state.name = nameInput.value.trim() || 'Your Business';
    goStep(2);
  });

  /* ---------- Step 2: source tabs ---------- */
  $$('.src-tab', root).forEach(tab => tab.addEventListener('click', () => {
    $$('.src-tab', root).forEach(t => { t.classList.toggle('active', t === tab); t.setAttribute('aria-selected', String(t === tab)); });
    $$('.src-panel', root).forEach(p => p.classList.toggle('active', p.dataset.src === tab.dataset.src));
  }));
  $('#back1').addEventListener('click', () => goStep(1));

  /* ---------- Integrations ---------- */
  const APPS = [
    { id: 'tally',    name: 'Tally Prime',   cat: 'Accounting', av: 'T',  c: '#8B5E3C' },
    { id: 'zoho',     name: 'Zoho Books',    cat: 'Accounting', av: 'Z',  c: '#B5651D' },
    { id: 'razorpay', name: 'Razorpay',      cat: 'Payments',   av: 'R',  c: '#5C3A21' },
    { id: 'shopify',  name: 'Shopify',       cat: 'E-commerce', av: 'S',  c: '#7D8F5A' },
    { id: 'bank',     name: 'Bank account',  cat: 'Account Aggregator', av: '🏦', c: '#A0522D' },
    { id: 'sheets',   name: 'Google Sheets', cat: 'Spreadsheets', av: 'G', c: '#5E8C61' },
  ];
  const grid = $('#intGrid');
  grid.innerHTML = APPS.map(a => `
    <div class="int-card" data-app="${a.id}">
      <span class="int-av" style="--c:${a.c}">${a.av}</span>
      <div class="ic-txt"><b>${a.name}</b><small>${a.cat}</small></div>
      <button type="button" class="ic-btn">Connect</button>
    </div>`).join('');

  const updateCount = () => {
    const btn = $('#toStep3');
    const label = $('#connCount');
    const parts = [];
    if (state.connected.size) parts.push(`${state.connected.size} app${state.connected.size > 1 ? 's' : ''} connected`);
    if (state.csvRows) parts.push('CSV uploaded');
    if (state.useSample) parts.push('Sample data ready');
    label.textContent = parts.length ? `✓ ${parts.join(' · ')}` : 'No data connected yet';
    label.classList.toggle('ok', parts.length > 0);
    btn.disabled = parts.length === 0;
  };

  const renderCard = (id) => {
    const card = $(`.int-card[data-app="${id}"]`, grid);
    const n = state.connected.get(id);
    card.classList.toggle('connected', !!n);
    $('.ic-btn', card).textContent = n ? 'Disconnect' : 'Connect';
    $('small', card).textContent = n ? `✓ ${n.toLocaleString('en-IN')} records synced` : APPS.find(a => a.id === id).cat;
  };

  function resetSources() {
    state.connected.clear();
    state.useSample = false;
    APPS.forEach(a => renderCard(a.id));
    $('#useSample').textContent = 'Use sample data';
    $('#useSample').classList.remove('done');
    updateCount();
  }

  /* ---------- Auth modal ---------- */
  const modal = $('#authModal');
  let pendingApp = null;
  let lastFocus = null;
  const openModal = (app) => {
    pendingApp = app;
    lastFocus = document.activeElement;
    const av = $('#mAv');
    av.textContent = app.av; av.style.setProperty('--c', app.c);
    $('#mTitle').textContent = `Connect ${app.name} to Arthix`;
    $('#mAsk').hidden = false; $('#mSync').hidden = true;
    $('#mBar').style.width = '0%';
    modal.hidden = false;
    requestAnimationFrame(() => modal.classList.add('open'));
    $('#mAllow').focus();
  };
  const closeModal = () => {
    modal.classList.remove('open');
    setTimeout(() => { modal.hidden = true; }, reduceMotion ? 0 : 200);
    pendingApp = null;
    lastFocus?.focus();
  };
  $('#mCancel').addEventListener('click', closeModal);
  $('#mClose').addEventListener('click', closeModal);
  modal.addEventListener('click', (e) => { if (e.target === modal && $('#mSync').hidden) closeModal(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !modal.hidden && $('#mSync').hidden) closeModal(); });

  $('#mAllow').addEventListener('click', async () => {
    const app = pendingApp;
    if (!app) return;
    $('#mAsk').hidden = true; $('#mSync').hidden = false;
    const records = Math.round(180 + seeded(state.name + app.id)() * 1100);
    const msgs = ['Authorising securely…', 'Fetching last 6 months…', `Syncing ${records.toLocaleString('en-IN')} records…`, 'Done! ✓'];
    for (let i = 0; i < msgs.length; i++) {
      $('#mMsg').textContent = msgs[i];
      $('#mBar').style.width = `${(i + 1) * 25}%`;
      await wait(i === msgs.length - 1 ? 450 : 650);
    }
    state.connected.set(app.id, records);
    renderCard(app.id);
    updateCount();
    closeModal();
  });

  grid.addEventListener('click', (e) => {
    const btn = e.target.closest('.ic-btn');
    if (!btn) return;
    const id = btn.closest('.int-card').dataset.app;
    if (state.connected.has(id)) { state.connected.delete(id); renderCard(id); updateCount(); return; }
    openModal(APPS.find(a => a.id === id));
  });

  /* ---------- Sample data ---------- */
  $('#useSample').addEventListener('click', (e) => {
    state.useSample = !state.useSample;
    e.currentTarget.textContent = state.useSample ? '✓ Sample data ready' : 'Use sample data';
    e.currentTarget.classList.toggle('done', state.useSample);
    updateCount();
  });

  /* ---------- CSV upload ---------- */
  const fileInput = $('#csvFile');
  const dz = $('#dropzone');
  const status = $('#csvStatus');
  const setStatus = (msg, ok) => { status.innerHTML = msg; status.className = `csv-status ${ok ? 'ok' : 'err'}`; };

  ['dragenter', 'dragover'].forEach(ev => dz.addEventListener(ev, (e) => { e.preventDefault(); dz.classList.add('over'); }));
  ['dragleave', 'drop'].forEach(ev => dz.addEventListener(ev, (e) => { e.preventDefault(); dz.classList.remove('over'); }));
  dz.addEventListener('drop', (e) => { const f = e.dataTransfer.files[0]; if (f) handleFile(f); });
  fileInput.addEventListener('change', () => { if (fileInput.files[0]) handleFile(fileInput.files[0]); fileInput.value = ''; });

  function handleFile(file) {
    if (!/\.csv$/i.test(file.name) && file.type !== 'text/csv') return setStatus('⚠️ Please upload a <b>.csv</b> file. In Excel use <em>File → Save As → CSV</em>.', false);
    if (file.size > 5 * 1024 * 1024) return setStatus('⚠️ File is larger than 5 MB. Try exporting fewer months.', false);
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const rows = parseCSV(String(reader.result));
        if (!rows.length) throw new Error('No valid rows found.');
        state.csvRows = rows;
        state.csvName = file.name;
        const keys = [...new Set(rows.map(r => r.month))].sort();
        setStatus(`✅ <b>${esc(file.name)}</b> — found <b>${rows.length.toLocaleString('en-IN')}</b> transactions (${monthLabel(keys[0])} – ${monthLabel(keys[keys.length - 1])}). <button type="button" class="link-btn" id="csvRemove">Remove</button>`, true);
        $('#csvRemove').addEventListener('click', () => { state.csvRows = null; status.textContent = ''; updateCount(); });
      } catch (err) {
        state.csvRows = null;
        setStatus(`⚠️ ${esc(err.message)} Make sure the file has <b>date</b> and <b>amount</b> (or debit/credit) columns.`, false);
      }
      updateCount();
    };
    reader.onerror = () => setStatus('⚠️ Could not read that file.', false);
    reader.readAsText(file);
  }

  // Splits one CSV line, honouring quoted fields.
  const splitLine = (line, delim) => {
    const out = []; let cur = ''; let q = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') { if (q && line[i + 1] === '"') { cur += '"'; i++; } else q = !q; }
      else if (ch === delim && !q) { out.push(cur); cur = ''; }
      else cur += ch;
    }
    out.push(cur);
    return out.map(s => s.trim());
  };
  const parseAmount = (s) => {
    if (s == null) return NaN;
    let t = String(s).replace(/[₹,\s]|INR|Rs\.?/gi, '');
    let neg = false;
    if (/^\(.*\)$/.test(t)) { neg = true; t = t.slice(1, -1); }
    if (/cr$/i.test(t)) t = t.replace(/cr$/i, '');
    if (/dr$/i.test(t)) { neg = true; t = t.replace(/dr$/i, ''); }
    const n = parseFloat(t);
    return neg ? -Math.abs(n) : n;
  };
  const MON = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
  const parseMonth = (s) => {
    s = String(s || '').trim();
    let m;
    if ((m = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/))) return `${m[1]}-${m[2].padStart(2, '0')}`;
    if ((m = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})/))) {           // Indian DD/MM/YYYY
      const y = m[3].length === 2 ? '20' + m[3] : m[3];
      return `${y}-${m[2].padStart(2, '0')}`;
    }
    if ((m = s.match(/^(\d{1,2})[\s-]([A-Za-z]{3})[A-Za-z]*[\s-,]*(\d{2,4})/))) {  // 15 Jan 2026
      const mo = MON[m[2].toLowerCase()]; const y = m[3].length === 2 ? '20' + m[3] : m[3];
      if (mo) return `${y}-${String(mo).padStart(2, '0')}`;
    }
    const d = new Date(s);
    if (!isNaN(d)) return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    return null;
  };

  function parseCSV(text) {
    const lines = text.replace(/^﻿/, '').split(/\r?\n/).filter(l => l.trim());
    if (lines.length < 2) throw new Error('The file looks empty.');
    const delim = (lines[0].match(/;/g) || []).length > (lines[0].match(/,/g) || []).length ? ';' : ',';
    const header = splitLine(lines[0], delim).map(h => h.toLowerCase());
    const find = (...keys) => {
      for (const k of keys) {
        const i = header.findIndex(h => (k.startsWith('=') ? h === k.slice(1) : h.includes(k)));
        if (i >= 0) return i;
      }
      return -1;
    };
    const iDate = find('date');
    const iAmt = find('amount', 'value', 'amt');
    const iDebit = find('debit', 'withdrawal', '=dr');
    const iCredit = find('credit', 'deposit', '=cr');
    const iCat = find('category', 'head', 'ledger');
    const iDesc = find('desc', 'narration', 'particular', 'remark', 'details');
    const iType = header.findIndex(h => h === 'type' || h.includes('dr/cr') || h.includes('txn type'));
    if (iDate < 0) throw new Error('Could not find a date column.');
    if (iAmt < 0 && (iDebit < 0 || iCredit < 0)) throw new Error('Could not find an amount column.');

    const rows = [];
    for (let li = 1; li < lines.length && rows.length < 20000; li++) {
      const c = splitLine(lines[li], delim);
      const month = parseMonth(c[iDate]);
      if (!month) continue;
      let amount;
      if (iAmt >= 0) {
        amount = parseAmount(c[iAmt]);
        const t = iType >= 0 ? String(c[iType]).toLowerCase() : '';
        if (/debit|dr|expense|withdraw|out/.test(t)) amount = -Math.abs(amount);
        else if (/credit|cr|income|deposit|in/.test(t)) amount = Math.abs(amount);
      } else {
        const d = parseAmount(c[iDebit]) || 0, cr = parseAmount(c[iCredit]) || 0;
        amount = cr - Math.abs(d);
      }
      if (!isFinite(amount) || amount === 0) continue;
      let cat = iCat >= 0 && c[iCat] ? c[iCat] : '';
      if (!cat && iDesc >= 0 && c[iDesc]) cat = c[iDesc].split(/[\s\-/]+/).slice(0, 2).join(' ');
      cat = (cat || 'Other').slice(0, 28);
      cat = cat.charAt(0).toUpperCase() + cat.slice(1);
      rows.push({ month, category: cat, amount });
    }
    return rows;
  }

  /* ---------- Synthetic data for "connected apps" / sample ---------- */
  function seeded(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return () => { h += 0x6D2B79F5; let t = h; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  const REV_BASE = { lt5: 320000, '5to25': 1250000, '25to1cr': 4600000, gt1cr: 14500000 };
  const COSTS = {
    d2c:        [['Inventory', .36], ['Marketing', .19], ['Shipping', .09], ['Salaries', .12], ['Platform fees', .04], ['Rent', .03]],
    retail:     [['Inventory', .52], ['Salaries', .12], ['Rent', .08], ['Marketing', .04], ['Utilities', .03]],
    restaurant: [['Ingredients', .33], ['Salaries', .21], ['Rent', .12], ['Delivery commissions', .09], ['Utilities', .05], ['Marketing', .03]],
    saas:       [['Salaries', .46], ['Marketing', .15], ['Cloud hosting', .10], ['Software tools', .05], ['Rent', .04]],
    agency:     [['Salaries', .50], ['Freelancers', .12], ['Rent', .06], ['Software tools', .05], ['Marketing', .05]],
    mfg:        [['Raw materials', .45], ['Salaries', .15], ['Power & fuel', .08], ['Logistics', .06], ['Maintenance', .04]],
  };
  function synthRows(extraSeed) {
    const rnd = seeded(`${state.name}|${state.type}|${state.rev}|${extraSeed}`);
    const now = new Date();
    const rows = [];
    let rev = REV_BASE[state.rev] * (0.85 + rnd() * 0.3);
    for (let i = 6; i >= 1; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const month = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const festive = [9, 10].includes(d.getMonth()) && ['d2c', 'retail', 'restaurant'].includes(state.type) ? 1.18 : 1;
      rev = rev * (1 + 0.02 + rnd() * 0.06);
      const monthRev = rev * festive * (0.94 + rnd() * 0.12);
      rows.push({ month, category: 'Sales', amount: monthRev });
      COSTS[state.type].forEach(([cat, share], idx) => {
        let spike = 1;
        if (i === 1 && idx === 2) spike = 1.28;  // a cost spike last month → insight
        rows.push({ month, category: cat, amount: -monthRev * share * (0.9 + rnd() * 0.2) * spike });
      });
    }
    return rows;
  }

  /* ---------- Analysis ---------- */
  function analyse(rows) {
    const byMonth = new Map();
    const cats = new Map();
    rows.forEach(r => {
      if (!byMonth.has(r.month)) byMonth.set(r.month, { rev: 0, exp: 0 });
      const m = byMonth.get(r.month);
      if (r.amount > 0) m.rev += r.amount;
      else { m.exp += -r.amount; cats.set(r.category, (cats.get(r.category) || 0) - r.amount); }
    });
    const months = [...byMonth.keys()].sort().slice(-12);
    const series = months.map(k => ({ key: k, ...byMonth.get(k) }));
    const totRev = series.reduce((a, m) => a + m.rev, 0);
    const totExp = series.reduce((a, m) => a + m.exp, 0);
    const profit = totRev - totExp;
    const margin = totRev ? (profit / totRev) * 100 : 0;
    const last = series[series.length - 1], prev = series[series.length - 2];
    const pct = (a, b) => (b ? ((a - b) / b) * 100 : 0);
    const topCats = [...cats.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
    return { series, totRev, totExp, profit, margin, last, prev, pct, topCats, count: rows.length };
  }

  function insights(a) {
    const out = [];
    const n = a.series.length;
    const first = a.series[0], last = a.last;
    // Margin
    if (a.margin >= 15) out.push(['g', `Healthy ${a.margin.toFixed(0)}% profit margin`, `You kept ${inr(a.profit)} as profit over ${n} month${n > 1 ? 's' : ''}. Keep costs in check as you scale.`]);
    else if (a.margin >= 0) out.push(['b', `Thin margin of ${a.margin.toFixed(1)}%`, `Only ${inr(a.profit)} profit on ${inr(a.totRev)} revenue. Small cost cuts will make a big difference.`]);
    else out.push(['r', `Running at a ${Math.abs(a.margin).toFixed(1)}% loss`, `Expenses exceeded revenue by ${inr(-a.profit)}. Review your top cost categories first.`]);
    // Biggest cost
    if (a.topCats.length) {
      const [cat, amt] = a.topCats[0];
      const share = (amt / a.totExp) * 100;
      out.push(['p', `${cat} is ${share.toFixed(0)}% of your costs`, `That's ${inr(amt)} in total. A 10% saving here adds ~${inr(amt * 0.1 / n)} profit every month.`]);
    }
    // Trend
    if (n >= 2) {
      const rg = a.pct(last.rev, first.rev), eg = a.pct(last.exp, first.exp);
      if (eg > rg + 5) out.push(['r', `Costs growing faster than sales`, `Revenue ${rg >= 0 ? 'grew' : 'fell'} ${Math.abs(rg).toFixed(0)}% but expenses rose ${eg.toFixed(0)}% since ${monthLabel(first.key)}.`]);
      else {
        const best = a.series.reduce((b, m) => (m.rev > b.rev ? m : b));
        out.push(['g', `${monthLabel(best.key)} was your best month`, `Revenue hit ${inr(best.rev)}. Revenue ${rg >= 0 ? 'is up' : 'is down'} ${Math.abs(rg).toFixed(0)}% since ${monthLabel(first.key)}.`]);
      }
    }
    return out.slice(0, 3);
  }

  /* ---------- Step 3: build dashboard ---------- */
  $('#toStep3').addEventListener('click', async () => {
    goStep(3);
    const an = $('#analysing'); const dash = $('#dash');
    an.hidden = false; dash.hidden = true;
    const items = $$('.an-list li', an);
    items.forEach(li => li.className = '');
    for (const li of items) { li.className = 'doing'; await wait(600); li.className = 'done'; }
    await wait(250);

    let rows, source;
    if (state.csvRows) { rows = state.csvRows; source = `Your file · ${esc(state.csvName)}`; }
    else {
      rows = synthRows([...state.connected.keys()].join(',') || 'sample');
      source = state.connected.size ? `${[...state.connected.keys()].map(id => APPS.find(x => x.id === id).name).join(', ')} · sample data` : 'Sample data';
    }
    const a = analyse(rows);
    const synced = [...state.connected.values()].reduce((x, y) => x + y, 0);
    renderDash(a, source, state.csvRows ? a.count : (synced || a.count));
    an.hidden = true; dash.hidden = false;
  });

  function renderDash(a, source, txCount) {
    const dash = $('#dash');
    const trend = (cur, prev, invert) => {
      if (!prev) return '<em class="flat">—</em>';
      const p = a.pct(cur, prev); const good = invert ? p <= 0 : p >= 0;
      return `<em class="${good ? 'up' : 'down'}">${p >= 0 ? '▲' : '▼'} ${Math.abs(p).toFixed(1)}%</em>`;
    };
    const maxV = Math.max(...a.series.map(m => Math.max(m.rev, m.exp)), 1);
    const lastProfit = a.last.rev - a.last.exp, prevProfit = a.prev ? a.prev.rev - a.prev.exp : null;
    const catMax = a.topCats.length ? a.topCats[0][1] : 1;
    const ins = insights(a);

    dash.innerHTML = `
      <div class="dash-head">
        <div>
          <small>Arthix dashboard</small>
          <h2>Namaste, ${esc(state.name)} 👋</h2>
          <p>Here's your business over the last ${a.series.length} month${a.series.length > 1 ? 's' : ''} · <span class="src">${source}</span></p>
        </div>
        <span class="chip">${txCount.toLocaleString('en-IN')} transactions analysed</span>
      </div>
      <div class="dash-kpis">
        <div class="dk"><small>Revenue · ${monthLabel(a.last.key)}</small><b>${inr(a.last.rev)}</b>${trend(a.last.rev, a.prev?.rev)}</div>
        <div class="dk"><small>Expenses · ${monthLabel(a.last.key)}</small><b>${inr(a.last.exp)}</b>${trend(a.last.exp, a.prev?.exp, true)}</div>
        <div class="dk"><small>Net profit · ${monthLabel(a.last.key)}</small><b>${inr(lastProfit)}</b>${prevProfit !== null ? trend(lastProfit, Math.abs(prevProfit) || 1) : ''}</div>
        <div class="dk"><small>Profit margin · overall</small><b>${a.margin.toFixed(1)}%</b><em class="flat">${inr(a.profit)} total</em></div>
      </div>
      <div class="dash-grid">
        <div class="dcard">
          <div class="dc-head"><b>Revenue vs expenses</b><span class="legend"><i class="r"></i>Revenue <i class="e"></i>Expenses</span></div>
          <div class="dchart">
            ${a.series.map(m => `
              <div class="dcol" title="${monthLabel(m.key)}: revenue ${inr(m.rev)}, expenses ${inr(m.exp)}">
                <div class="dbars"><i class="r" style="--h:${(m.rev / maxV) * 100}%"></i><i class="e" style="--h:${(m.exp / maxV) * 100}%"></i></div>
                <span>${monthLabel(m.key).split(' ')[0]}</span>
              </div>`).join('')}
          </div>
        </div>
        <div class="dcard">
          <div class="dc-head"><b>Where the money goes</b></div>
          <div class="dcats">
            ${a.topCats.map(([c, v]) => `
              <div class="dcat"><span>${esc(c)}</span><span class="track"><span class="fill" style="--w:${(v / catMax) * 100}%"></span></span><b>${inr(v)}</b></div>`).join('') || '<p class="muted">No expenses found.</p>'}
          </div>
        </div>
      </div>
      <div class="dcard insights-card">
        <div class="dc-head"><b>✨ Arthix AI insights</b></div>
        <div class="dins">
          ${ins.map(([k, t, d]) => `<div class="din"><i class="${k}"></i><div><b>${esc(t)}</b><p>${esc(d)}</p></div></div>`).join('')}
        </div>
      </div>
      <div class="dash-actions">
        <a href="contact.html" class="btn btn-primary btn-lg">Get this on my real data →</a>
        <a href="#ask" class="btn btn-ghost btn-lg">💬 Ask Arthix AI</a>
        <button type="button" class="btn btn-ghost btn-lg" id="restart">↺ Start over</button>
      </div>
      <p class="dash-note">🔒 This dashboard was generated in your browser. Nothing was uploaded or saved.</p>`;

    requestAnimationFrame(() => requestAnimationFrame(() => dash.classList.add('ready')));
    $('#restart').addEventListener('click', () => {
      dash.classList.remove('ready');
      state.csvRows = null; status.textContent = '';
      resetSources();
      goStep(1);
    });
  }

  updateCount();
})();
