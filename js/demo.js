/* ==========================================================
   ARTHIX — "Ask Arthix" chat, forecast & reports demo (demo.html)
   ========================================================== */
(() => {
  if (!document.getElementById('chatLog')) return;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  /* ==========================================================
     PRODUCT DEMO  (all numbers are sample data)
     ========================================================== */
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wait = (ms) => new Promise(r => setTimeout(r, reduceMotion ? 0 : ms));

  /* ---- Mode switch (rail) ---- */
  const railItems = $$('.rail-item');
  const demoPanels = $$('.app-window .panel');
  const awTitle = $('#awTitle');
  const titles = ['Ask Arthix', 'Revenue Forecast', 'Reports'];
  railItems.forEach(item => item.addEventListener('click', () => {
    const i = item.dataset.tab;
    railItems.forEach(r => { r.classList.toggle('active', r === item); r.setAttribute('aria-selected', String(r === item)); });
    demoPanels.forEach(p => p.classList.toggle('active', p.dataset.panel === i));
    awTitle.textContent = titles[i];
    if (i === '1') renderForecast(currentScenario);
  }));

  /* ---- Chat ---- */
  const chatLog = $('#chatLog');
  const chatForm = $('#chatForm');
  const chatText = $('#chatText');
  const suggestBtns = $$('#chatSuggest button');
  let busy = false;

  const bar = (label, val, pct) => `<div class="mini-bar reveal-item"><span>${label}</span><span class="track"><span class="fill" data-w="${pct}"></span></span><b>${val}</b></div>`;

  const ANSWERS = {
    profit: {
      q: 'Is mahine profit kam kyun hua?',
      a: `Profit dropped <strong>12%</strong> this month. Here's where the money went:
          <div class="mini-bars">
            ${bar('📦 Shipping', '+₹42K', 78)}${bar('📣 Ad spend', '+₹31K', 58)}${bar('⏳ Pending dues', '₹1.8L', 100)}
          </div>
          <span class="suggest reveal-item">💡 Send reminders to 4 pending clients and pause 2 low-ROI campaigns — that recovers ~₹2.1L.</span>
          <div class="msg-actions reveal-item"><button type="button" data-q="pending">See pending clients</button><a href="#contact" class="alt">Try on my data</a></div>`
    },
    runway: {
      q: 'Mera cash kitne mahine chalega?',
      a: `At your current burn of <strong>₹3.4L/month</strong>, you have:
          <div class="runway reveal-item">
            <div class="runway-num">14 <small>months of runway</small></div>
            <div class="runway-track"><span data-w="70"></span></div>
            <div class="runway-scale"><span>Today</span><span>6 mo</span><span>12 mo</span><span>18 mo</span></div>
          </div>
          <span class="suggest reveal-item">💡 Cutting 3 unused software subscriptions (₹18K/mo) adds ~1 extra month.</span>`
    },
    products: {
      q: 'Top selling products kaunse hain?',
      a: `Your top 3 products this quarter by profit:
          <div class="mini-bars">
            ${bar('🥇 Cold Brew Kit', '₹4.2L', 100)}${bar('🥈 Arabica 1kg', '₹2.9L', 69)}${bar('🥉 Gift Hamper', '₹1.7L', 40)}
          </div>
          <span class="suggest reveal-item">💡 Gift Hampers sell 3× in Oct–Nov. Increase stock by 40% before Diwali.</span>`
    },
    pending: {
      q: 'Kiska payment pending hai?',
      a: `<strong>₹1.8L</strong> is pending from 4 clients:
          <ul>
            <li class="reveal-item">🔴 Sharma Traders — ₹72,000 · 38 days late</li>
            <li class="reveal-item">🟠 Bloom Studio — ₹54,000 · 21 days late</li>
            <li class="reveal-item">🟡 Kiran Foods — ₹32,000 · 9 days late</li>
            <li class="reveal-item">🟡 Urban Nest — ₹22,000 · 4 days late</li>
          </ul>
          <div class="msg-actions reveal-item"><button type="button" class="send-reminders">📲 Send WhatsApp reminders</button></div>`
    }
  };
  // Sample client names above are fictional.

  const FALLBACK = (q) => `Great question! Once your accounts are connected, Arthix answers <em>“${q}”</em> in seconds using your real numbers.
    <div class="msg-actions reveal-item"><a href="#contact">Get early access</a><button type="button" class="alt" data-q="profit">Try a sample question</button></div>`;

  const matchQuestion = (text) => {
    const t = text.toLowerCase();
    if (/profit|loss|munafa|kam kyun|margin/.test(t)) return 'profit';
    if (/runway|cash|burn|kitne mahine|paisa|bank/.test(t)) return 'runway';
    if (/product|best|top|sell|bik/.test(t)) return 'products';
    if (/pending|payment|due|client|udhaar|invoice/.test(t)) return 'pending';
    return null;
  };

  const escapeHTML = (s) => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const addMsg = (cls, html) => {
    const el = document.createElement('div');
    el.className = `msg ${cls}`;
    el.innerHTML = html;
    chatLog.appendChild(el);
    chatLog.scrollTop = chatLog.scrollHeight;
    return el;
  };

  const ask = async (key, rawText) => {
    if (busy) return;
    busy = true;
    suggestBtns.forEach(b => b.disabled = true);
    const data = key ? ANSWERS[key] : null;
    addMsg('user', escapeHTML(data ? data.q : rawText));
    if (key) $(`#chatSuggest [data-q="${key}"]`)?.classList.add('used');

    await wait(350);
    const typing = document.createElement('div');
    typing.className = 'typing';
    typing.innerHTML = '<i></i><i></i><i></i>';
    chatLog.appendChild(typing);
    chatLog.scrollTop = chatLog.scrollHeight;
    await wait(1100);
    typing.remove();

    const msg = addMsg('bot', `<div class="who"><img src="assets/logo.svg" alt="" /> Arthix AI</div>${data ? data.a : FALLBACK(escapeHTML(rawText))}`);
    $$('.reveal-item', msg).forEach((el, i) => el.style.animationDelay = `${reduceMotion ? 0 : 150 + i * 160}ms`);
    requestAnimationFrame(() => {
      setTimeout(() => $$('[data-w]', msg).forEach(f => f.style.width = f.dataset.w + '%'), reduceMotion ? 0 : 250);
    });
    setTimeout(() => { chatLog.scrollTop = chatLog.scrollHeight; }, 700);
    busy = false;
    suggestBtns.forEach(b => b.disabled = false);
  };

  suggestBtns.forEach(b => b.addEventListener('click', () => ask(b.dataset.q)));
  chatForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const text = chatText.value.trim();
    if (!text || busy) return;
    chatText.value = '';
    ask(matchQuestion(text), text);
  });
  chatLog.addEventListener('click', (e) => {
    const qBtn = e.target.closest('button[data-q]');
    if (qBtn) return ask(qBtn.dataset.q);
    const rem = e.target.closest('.send-reminders');
    if (rem) { rem.textContent = '✅ Reminders sent to 4 clients'; rem.disabled = true; }
  });

  // Auto-play the first question when the demo scrolls into view
  const demoObs = new IntersectionObserver((entries) => {
    if (entries[0].isIntersecting) { demoObs.disconnect(); if (!chatLog.children.length) ask('profit'); }
  }, { threshold: 0.4 });
  demoObs.observe(chatLog);

  /* ---- Forecast ---- */
  const MONTHS = ['Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec', 'Jan'];
  const ACTUAL = [38, 44, 41, 52, 55, 61];
  const SCENARIOS = {
    base:  { f: [68, 79, 86, 72],  total: '₹6.4 Cr', delta: '▲ 22% vs last year', neg: false, insight: '💡 Festive season (Oct–Dec) drives 38% of yearly sales — stock up by September.' },
    best:  { f: [78, 92, 100, 85], total: '₹7.9 Cr', delta: '▲ 41% vs last year', neg: false, insight: '🚀 If the new Instagram campaign holds 2.3× ROI, December could be your best month ever.' },
    worst: { f: [55, 60, 63, 52],  total: '₹4.8 Cr', delta: '▼ 6% vs last year',  neg: true,  insight: '⚠️ If 2 big clients delay payments, keep ₹6L cash buffer to stay safe through January.' },
  };
  let currentScenario = 'base';
  const fpBars = $('#fpBars');
  fpBars.innerHTML = MONTHS.map((m, i) => `<div class="fp-bar${i >= ACTUAL.length ? ' f' : ''}" style="--h:0%" tabindex="0"><span class="v"></span><span class="m">${m}</span></div>`).join('');
  const barEls = $$('.fp-bar', fpBars);

  function renderForecast(key) {
    currentScenario = key;
    const sc = SCENARIOS[key];
    const vals = [...ACTUAL, ...sc.f];
    barEls.forEach((b, i) => {
      b.style.setProperty('--h', '0%');
      $('.v', b).textContent = `₹${(vals[i] * 0.75).toFixed(0)}L`;
    });
    requestAnimationFrame(() => requestAnimationFrame(() => barEls.forEach((b, i) => b.style.setProperty('--h', vals[i] + '%'))));
    $('#fpTotal').textContent = sc.total;
    const d = $('#fpDelta'); d.textContent = sc.delta; d.classList.toggle('neg', sc.neg);
    $('#fpInsight').textContent = sc.insight;
    $$('.scenarios button').forEach(b => b.classList.toggle('active', b.dataset.sc === key));
  }
  $$('.scenarios button').forEach(b => b.addEventListener('click', () => {
    barEls.forEach(el => el.style.transition = 'none');
    renderForecast(b.dataset.sc);
    requestAnimationFrame(() => barEls.forEach(el => el.style.transition = ''));
  }));

  /* ---- Reports ---- */
  const REPORTS = {
    pl:   { t: 'Profit & Loss', d: 'November 2026', s: 'Auto-generated from Tally + Razorpay', rows: [['Revenue', '₹48.2L'], ['Cost of goods', '−₹21.6L', 'neg'], ['Marketing', '−₹7.4L', 'neg'], ['Operations', '−₹5.1L', 'neg']], total: ['Net profit', '₹14.1L', 'pos'] },
    gst:  { t: 'GST Summary', d: 'Nov 2026', s: 'Ready view for GSTR-1 & GSTR-3B', rows: [['Output GST', '₹8.7L'], ['Input tax credit', '−₹5.2L', 'neg'], ['B2B invoices', '312'], ['B2C invoices', '1,846']], total: ['GST payable', '₹3.5L'] },
    inv:  { t: 'Investor Update', d: 'Q3 FY27 · draft', s: 'KPIs written in plain English', rows: [['Revenue growth (QoQ)', '+18.4%', 'pos'], ['Gross margin', '55%'], ['Monthly burn', '₹3.4L'], ['Runway', '14 months']], total: ['Status', 'Drafting…'] },
    cash: { t: 'Cash Flow', d: 'Week 48', s: 'Delivered every Monday on WhatsApp', rows: [['Opening balance', '₹22.6L'], ['Cash in', '+₹11.9L', 'pos'], ['Cash out', '−₹8.3L', 'neg'], ['Pending receivables', '₹1.8L']], total: ['Closing balance', '₹26.2L', 'pos'] },
  };
  const preview = $('#reportPreview');
  const showReport = (key) => {
    const r = REPORTS[key];
    preview.style.animation = 'none'; void preview.offsetWidth; preview.style.animation = '';
    preview.innerHTML = `
      <div class="rp-head"><h4>${r.t}</h4><span>${r.d}</span></div>
      <p class="rp-sub">${r.s}</p>
      <table class="rp-table">
        ${r.rows.map(([k, v, c]) => `<tr><td>${k}</td><td class="${c || ''}">${v}</td></tr>`).join('')}
        <tr class="total"><td>${r.total[0]}</td><td class="${r.total[2] || ''}">${r.total[1]}</td></tr>
      </table>
      <div class="rp-actions"><button type="button" class="rp-dl">⬇ Download PDF</button><button type="button" class="alt rp-share">Share on WhatsApp</button></div>
      <p class="rp-toast" role="status"></p>`;
  };
  $$('#reportList .report').forEach(btn => btn.addEventListener('click', () => {
    $$('#reportList .report').forEach(b => b.classList.toggle('active', b === btn));
    showReport(btn.dataset.r);
  }));
  preview.addEventListener('click', (e) => {
    if (e.target.closest('.rp-actions button')) $('.rp-toast', preview).textContent = '✨ This is a demo — join early access to get real reports.';
  });
  showReport('pl');
})();
