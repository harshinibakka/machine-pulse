// Machine Pulse prototype: simulated readings + simple per-machine anomaly detection.
// Rule: a reading is "abnormal" if it sits more than 3 standard deviations from that
// machine's own recent running average. 3 abnormal readings in a row raise an alert.
const W = 60, MIN_SAMPLES = 20, Z = 3, HITS = 3;
const machines = [];
let sel = 0;
const $ = id => document.getElementById(id);
const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) / 0.5;

fetch('data/machines.json').then(r => r.json()).then(init).catch(() => {
  $('board').textContent = 'Machine data did not load. Deploy to GitHub Pages, or run: python -m http.server';
});

function init(list) {
  list.forEach(m => machines.push({ ...m, mode: m.start, buf: [], hist: [], hits: 0, fault: 0, up: 0, n: 0, cur: 0, mean: 0, sd: 0 }));
  $('fault').onclick = () => { machines[sel].fault = 25; };
  tick(); setInterval(tick, 1000);
}

function tick() {
  machines.forEach(m => {
    const p = Math.random();
    if (m.mode === 'running' && p < 0.01) m.mode = 'idle';
    else if (m.mode === 'idle' && p < 0.04) m.mode = 'running';
    else if (m.mode === 'off' && p < 0.005) m.mode = 'idle';
    let r = m.mode === 'running' ? m.base * (1 + gauss() * 0.03) : m.mode === 'idle' ? 1.2 + gauss() * 0.05 : 0.05;
    if (m.fault > 0 && m.mode === 'running') { r *= 1.35 + gauss() * 0.03; m.fault--; }
    m.cur = r;
    if (m.mode !== 'off') { m.n++; if (m.mode === 'running') m.up++; }
    if (m.mode === 'running') check(m, r); else m.hits = 0;
    m.hist.push(r); if (m.hist.length > 90) m.hist.shift();
  });
  render();
}

function check(m, r) {
  if (m.buf.length >= MIN_SAMPLES) {
    const mean = m.buf.reduce((a, b) => a + b, 0) / m.buf.length;
    const sd = Math.max(Math.sqrt(m.buf.reduce((a, b) => a + (b - mean) ** 2, 0) / m.buf.length), 0.05);
    m.mean = mean; m.sd = sd;
    if (Math.abs(r - mean) > Z * sd) {
      m.hits++;
      if (m.hits === HITS) alertFor(m, r, mean);
      return; // keep abnormal readings out of the baseline
    }
  }
  m.hits = 0; m.buf.push(r); if (m.buf.length > W) m.buf.shift();
}

function alertFor(m, r, mean) {
  const ul = $('alerts'); ul.querySelector('.empty')?.remove();
  const li = document.createElement('li');
  li.textContent = `${new Date().toLocaleTimeString()}: ${m.name} drawing ${r.toFixed(1)} A against a normal ${mean.toFixed(1)} A. Check it.`;
  ul.prepend(li); while (ul.children.length > 6) ul.lastChild.remove();
}

const status = m => m.mode === 'off' ? 'off' : m.hits >= HITS ? 'anomaly' : m.mode;
const label = { off: 'Off', idle: 'Idle', running: 'Running', anomaly: 'Check machine' };

function render() {
  $('board').innerHTML = machines.map((m, i) => {
    const s = status(m), u = m.n ? Math.round(100 * m.up / m.n) : 0;
    return `<button class="m ${s}" data-i="${i}" aria-pressed="${i === sel}"><b>${m.name}</b><small>${m.type}</small><span class="st">${label[s]}</span><small>${m.cur.toFixed(1)} A, running ${u}% of the time</small></button>`;
  }).join('');
  document.querySelectorAll('.m').forEach(b => b.onclick = () => { sel = +b.dataset.i; render(); });
  draw();
}

function draw() {
  const m = machines[sel], c = $('chart'), g = c.getContext('2d'), w = c.width, h = c.height;
  $('dname').textContent = `${m.name}: ${m.type}`;
  g.clearRect(0, 0, w, h);
  const css = getComputedStyle(document.documentElement);
  const max = Math.max(m.base * 1.6, ...m.hist, 1), y = v => h - 10 - (v / max) * (h - 20);
  if (m.buf.length >= MIN_SAMPLES) {
    g.fillStyle = css.getPropertyValue('--line'); g.globalAlpha = .7;
    g.fillRect(0, y(m.mean + Z * m.sd), w, y(m.mean - Z * m.sd) - y(m.mean + Z * m.sd)); g.globalAlpha = 1;
  }
  g.strokeStyle = css.getPropertyValue(status(m) === 'anomaly' ? '--bad' : '--ink'); g.lineWidth = 2; g.beginPath();
  m.hist.forEach((v, i) => { const x = i * w / 89; i ? g.lineTo(x, y(v)) : g.moveTo(x, y(v)); });
  g.stroke();
}

function calc() {
  const n = +$('cm').value, rate = +$('cr').value, hrs = +$('ch').value;
  const gain = n * hrs * rate * 4.3, cost = n * 400, kit = n * 1500;
  const net = gain - cost;
  $('out').textContent = net > 0
    ? `Recovered output is worth about ₹${Math.round(gain).toLocaleString('en-IN')} a month against ₹${cost.toLocaleString('en-IN')} in subscription. The ₹${kit.toLocaleString('en-IN')} sensor kits pay back in about ${(kit / net).toFixed(1)} months.`
    : 'At these numbers the subscription costs more than it recovers. Raise the hours recovered or the machine-hour cost to see where it breaks even.';
}
['cm', 'cr', 'ch'].forEach(id => $(id).addEventListener('input', calc)); calc();
