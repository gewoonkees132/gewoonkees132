// The fake clock on the real homepage (spec 14): ?sim=<ms> renders that frame of the loader exactly.
// A port of loader/demo.html's sim block, same query keys. app.js imports it only with ?sim.
//   &pt=<ms>:<x>:<y> moves a mouse (row units; <ms>:out leaves)   &keys=<ms>:<0-3|E|X|R|L|U|D>
//   &taps=<ms>:<x>:<y> and &hold=<ms>:<x>:<y>:<dur> (stack pixels)  &pick=<ms>:<k>  &skip=<ms>
//   &rm=1 reduced motion  &visit=2 a later visit  &debug=1 (app.js reads rm and visit)

const KEY = { E: 'Enter', X: 'Escape', R: 'ArrowRight', L: 'ArrowLeft', U: 'ArrowUp', D: 'ArrowDown' };
const pause = (ms) => new Promise((done) => { setTimeout(done, ms); });

export async function runSim(handle, params) {
  const S = handle.sim;
  await S.ready;
  // Headless browsers can settle the window size after load: wait for a stable viewport first.
  const size0 = `${innerWidth}x${innerHeight}`;
  for (let i = 0, last = ''; i < 20; i++) {
    const s = `${innerWidth}x${innerHeight}`;
    if (s === last && i > 2) break;
    last = s;
    await pause(50);
  }
  dispatchEvent(new Event('resize'));
  const end = +params.get('sim');
  const list = (n) => (params.get(n) || '').split(',').filter(Boolean).map((s) => s.split(':'));
  const pts = list('pt'), keys = list('keys'), taps = list('taps'), holds = list('hold'), picks = list('pick'), skips = list('skip');
  for (let t = 0; t <= end; t += 16) {
    S.setTime(t);
    const at = (ms) => +ms > t - 16 && +ms <= t;
    pts.forEach(([ms, x, y]) => { if (at(ms)) { if (x === 'out') S.pointer(null); else S.pointer(+x, +y); } });
    for (const [ms, k] of keys) if (at(ms)) { if (/^[0-3]$/.test(k)) S.suggest(+k); else await S.key(KEY[k] || k); }
    for (const [ms, x, y] of taps) if (at(ms)) await S.tap(+x, +y);
    holds.forEach(([ms, x, y, d]) => { if (at(ms)) S.hold(+x, +y, +d); });
    for (const [ms, k] of picks) if (at(ms)) await S.pick(+k);
    for (const [ms] of skips) if (at(ms)) await S.skip();
    S.step(0.016);
  }
  if (params.has('debug')) {
    const d = document.createElement('pre');
    d.style.cssText = 'position:fixed;left:8px;bottom:8px;z-index:2000;background:#fff;font:11px monospace;padding:6px;max-width:60vw;white-space:pre-wrap';
    d.textContent = JSON.stringify(Object.assign(S.state(), { viewport: `${size0} then ${innerWidth}x${innerHeight}` }));
    document.body.appendChild(d);
  }
}
