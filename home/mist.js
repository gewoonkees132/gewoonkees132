// The mist behind the homepage: grey mist drifting in the wind over the old site's white-to-gray
// gradient, drawn small (a third of the CSS pixels) at 15 frames a second in one draw call, and
// smoothed up by the browser. Kees's settings from the review, 2026-12-06. Spec:
// docs/superpowers/specs/2026-12-06-mist-background-design.md; the shader is the reference's
// "Mist, layered" (docs/superpowers/specs/2026-12-06-mist-background-reference.html).

export const MIST = Object.freeze({
  wind: [0.04, 3.2, 1, 0],     // wind speed, stretch along the wind, third layer on, gusts
  timeScale: 0.5,              // time runs at half speed
  startAt: 40,                 // the shader's clock starts here, as in the review
  fade: 1,                     // Fading: wide edges, and wisps dissolve sooner
  intensity: 1.5,              // multiplies the mist, clear-air and vignette alphas (each clamped to 1)
  mouse: 2,                    // how far the pointer parts the mist
  scale: 0.33,                 // canvas size as a share of the CSS pixels (device pixel ratio ignored)
  fps: 15,                     // frames a second at rest
  fpsEasing: 30,               // while the pointer's effect eases, so the hole does not step
  fadeInMs: 1800,              // the canvas fades in on its first frame (home.css)
  gradient: ['#fbfbfb', '#d3d3d3'],   // 120deg, as html's background in home.css
  mist: ['#ffffff', 0.95],
  clear: ['#8c8c8c', 0.22],    // the clear air between the wisps is a touch darker
  vignette: ['#000000', 0.03],
});

// The canvas for a window of cssWidth x cssHeight: each side rounded, at least 2.
export function canvasSize(cssWidth, cssHeight, scale = MIST.scale) {
  return { width: Math.max(2, Math.round(cssWidth * scale)), height: Math.max(2, Math.round(cssHeight * scale)) };
}

// Is a frame due at now (ms), the last one drawn at lastDraw? 2 ms of slack, so a 60, 120 or 144 Hz
// display lands on 15 (or 30) a second rather than one frame late each time.
export function frameDue(now, lastDraw, easing) {
  return now - lastDraw >= 1000 / (easing ? MIST.fpsEasing : MIST.fps) - 2;
}

// The pointer, eased slowly and never past its target: the position at 2.0 a second, its effect
// growing at 2.4 and fading at 0.9. True while it is still on its way.
export function easePointer(p, dt) {
  const move = 1 - Math.exp(-dt * 2.0);
  const fade = 1 - Math.exp(-dt * (p.ta > p.a ? 2.4 : 0.9));
  p.x += (p.tx - p.x) * move;
  p.y += (p.ty - p.y) * move;
  p.a += (p.ta - p.a) * fade;
  return Math.abs(p.tx - p.x) + Math.abs(p.ty - p.y) + Math.abs(p.ta - p.a) > 1e-3;
}

// Is the page covered? A first visit before the loader is on the page (index.html's head script hides
// everything under html.kl-first), the loader until it starts moving into the homepage, and an open
// lightbox. Nothing draws under them.
export function covered(doc) {
  return !!(doc.querySelector('html.kl-first') || doc.querySelector('body > .kl-loader:not(.kl-moving)') || doc.querySelector('.lightbox.on'));
}

// Mouse and pen steer the mist; a finger scrolling a phone does not drag it around.
export const steers = (pointerType) => pointerType === 'mouse' || pointerType === 'pen';

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);

// The shader's values for one frame, each an array, ready for gl['uniform' + v.length + 'fv'].
export function uniforms({ width, height, seconds, ptr }) {
  return {
    u_res: [width, height],
    u_t: [MIST.startAt + seconds * MIST.timeScale],
    u_bg: rgb(MIST.gradient[0]),
    u_bg2: rgb(MIST.gradient[1]),
    u_c1: rgb(MIST.mist[0]),
    u_c2: rgb(MIST.clear[0]),
    u_vigc: rgb(MIST.vignette[0]),
    u_w: [MIST.mist[1], 0, MIST.clear[1]],
    u_vig: [MIST.vignette[1]],
    u_int: [MIST.intensity],
    u_fade: [MIST.fade],
    u_mist: [...MIST.wind],
    u_ptr: [ptr.x, ptr.y],
    u_pa: [ptr.a * MIST.mouse],
  };
}

// The reference's #src-common and #src-b, as Kees tuned them. Do not change the numbers: the look is his.
export const FRAGMENT = `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 u_res; uniform float u_t; uniform vec3 u_bg, u_bg2, u_c1, u_c2, u_vigc, u_w;
uniform vec2 u_ptr; uniform float u_pa, u_int, u_vig;
vec2 hash2(vec2 p) { p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3))); return -1.0 + 2.0 * fract(sin(p) * 43758.5453); }
float gnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
  return mix(mix(dot(hash2(i), f), dot(hash2(i + vec2(1.0, 0.0)), f - vec2(1.0, 0.0)), u.x),
             mix(dot(hash2(i + vec2(0.0, 1.0)), f - vec2(0.0, 1.0)), dot(hash2(i + vec2(1.0, 1.0)), f - vec2(1.0, 1.0)), u.x), u.y);
}
const mat2 ROT = mat2(1.6, 1.2, -1.2, 1.6);
float fbm3(vec2 p) { float v = 0.0, a = 0.5; for (int i = 0; i < 3; i++) { v += a * gnoise(p); p = ROT * p + vec2(1.7, 9.2); a *= 0.5; } return v; }
vec3 base(vec2 uv) { return mix(u_bg, u_bg2, clamp(dot(uv - 0.5, vec2(0.866, -0.5)) * 1.15 + 0.5, 0.0, 1.0)); } // the old site's 120deg gradient
float fbm2(vec2 p) { float v = 0.0, a = 0.5; for (int i = 0; i < 2; i++) { v += a * gnoise(p); p = ROT * p + vec2(1.7, 9.2); a *= 0.5; } return v; }
// Mist in the wind. Soft layers of noise drift with the wind at different speeds (near layers
// faster), and a slow turbulence reshapes them, so wisps form, stretch and fade as they travel.
uniform vec4 u_mist;   // x: wind speed, y: stretch along the wind, z: third layer, w: gusts
uniform float u_fade;  // 0 = defined wisps, 1 = very soft: wider edges, and wisps dissolve sooner
float wisps(vec2 p, float drift, float turb, float seed, float scale) {
  vec2 sp = vec2(p.x / u_mist.y, p.y) * scale;                       // stretched along the wind
  vec2 w = vec2(fbm2(sp * 0.8 + vec2(seed, turb)), fbm2(sp * 0.8 + vec2(turb * 0.8, seed + 3.1)));
  return fbm3(sp * 2.4 - vec2(drift, drift * 0.16) + 1.2 * w + seed); // the wind carries it left to right
}
void main() {
  vec2 uv = gl_FragCoord.xy / u_res;
  float asp = u_res.x / u_res.y;
  vec2 p = vec2(uv.x * asp, uv.y);
  vec2 dp = p - vec2(u_ptr.x * asp, u_ptr.y);
  float lens = u_pa * exp(-dot(dp, dp) * 6.0);
  p += (dp * 0.45 + vec2(-dp.y, dp.x) * 0.35) * lens;                // the pointer parts the mist, which swirls around it
  float wind = u_mist.x * (u_t - u_mist.w * cos(u_t * 0.11) / 0.11);   // distance travelled; gusts vary the speed
  float turb = u_t * 0.03 * (1.0 + 1.2 * u_fade);
  float e = 0.22 * u_fade;                                             // the edge widens both ways
  float far  = smoothstep(-0.02 - e, 0.28 + e, wisps(p, wind * 0.55, turb, 0.0, 1.35));
  float mid  = smoothstep(0.0 - e, 0.30 + e, wisps(p, wind, turb * 1.2, 7.3, 1.0));
  float near = smoothstep(0.04 - e, 0.34 + e, wisps(p, wind * 1.7, turb * 1.5, 13.7, 0.7)) * u_mist.z;
  float m = (1.0 - (1.0 - far * 0.5) * (1.0 - mid * 0.75) * (1.0 - near * 0.6)) * (1.0 - clamp(lens * 0.5, 0.0, 0.9)); // layers add up like light; thinner near the pointer
  vec3 col = base(uv);
  col = mix(col, u_c2, clamp((1.0 - m) * u_w.z * u_int, 0.0, 1.0));   // the clear air is a touch darker
  col = mix(col, u_c1, clamp(m * u_w.x * u_int, 0.0, 1.0));           // the mist
  col = mix(col, u_vigc, smoothstep(0.3, 0.75, length(uv - 0.5)) * u_vig);
  gl_FragColor = vec4(col, 1.0);
}
`;

const VERTEX = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.0,1.0);}';
// failIfMajorPerformanceCaveat: no context when WebGL would run on the CPU (a blocklisted GPU, a VM,
// remote desktop), so the still gradient shows instead of a shader that costs the page frames.
const CONTEXT = { alpha: false, antialias: false, depth: false, stencil: false,
  premultipliedAlpha: false, preserveDrawingBuffer: false, powerPreference: 'low-power', failIfMajorPerformanceCaveat: true };

// Start the mist on canvas: one full-screen triangle, one draw call a frame. It never throws: without
// WebGL, or with a shader that does not compile, it draws nothing and the still gradient (html's
// background) stays. frames() counts the frames drawn.
export function startMist({ canvas, win = window } = {}) {
  const none = { stop() {}, frames: () => 0 };
  const gl = canvas && canvas.getContext('webgl', CONTEXT);
  if (!gl) return none;
  const doc = win.document;
  let loc = null;

  // The buffer, the program and the uniform locations; again after a lost context comes back.
  // Returns why it failed, or '' when the mist can draw.
  function build() {
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const shader = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const vs = shader(gl.VERTEX_SHADER, VERTEX), fs = shader(gl.FRAGMENT_SHADER, FRAGMENT);
    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.bindAttribLocation(prog, 0, 'a');
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      return gl.getShaderInfoLog(fs) || gl.getShaderInfoLog(vs) || gl.getProgramInfoLog(prog) || 'no log';
    }
    gl.useProgram(prog);
    loc = {};
    for (const name of Object.keys(uniforms({ width: 2, height: 2, seconds: 0, ptr: { x: 0, y: 0, a: 0 } }))) loc[name] = gl.getUniformLocation(prog, name);
    return '';
  }
  let failed;
  try { failed = build(); } catch (err) { failed = String(err); }
  if (failed) { console.warn('The mist shader did not compile; the still gradient stays.', failed); return none; }

  // The canvas follows the window. It is sized just before a draw, so a cleared canvas never shows.
  let resized = true;
  function size() {
    const { width, height } = canvasSize(win.innerWidth, win.innerHeight);
    if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height; }
    gl.viewport(0, 0, width, height);
    resized = false;
  }

  // prefers-reduced-motion: one still frame, without the pointer, drawn again only on a resize or a
  // change of the setting. dirty asks for that frame.
  const motion = win.matchMedia ? win.matchMedia('(prefers-reduced-motion: reduce)') : null;
  let still = !!(motion && motion.matches), dirty = true;

  const ptr = { x: 0.5, y: 0.5, a: 0, tx: 0.5, ty: 0.5, ta: 0 };
  let raf = 0, off = false, last = null, seconds = 0, lastDraw = -Infinity, count = 0, shown = false;

  function draw() {
    if (resized) size();
    const u = uniforms({ width: canvas.width, height: canvas.height, seconds, ptr: still ? { x: ptr.x, y: ptr.y, a: 0 } : ptr });
    for (const name in u) gl['uniform' + u[name].length + 'fv'](loc[name], u[name]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    count++;
    if (!shown) { shown = true; canvas.classList.add('on'); }   // fades in (home.css)
  }
  // One loop. A due frame is skipped while the loader or the lightbox covers the page, and drawn
  // once they are gone. Still, the loop rests once its frame is drawn.
  function frame(now) {
    raf = 0;
    const dt = last === null ? 0 : Math.min(0.1, (now - last) / 1000);
    last = now;
    let easing = false;
    if (!still) { seconds += dt; easing = easePointer(ptr, dt); }
    if ((still ? dirty : frameDue(now, lastDraw, easing)) && !covered(doc)) { lastDraw = now; dirty = false; draw(); }
    if (!still || dirty) raf = win.requestAnimationFrame(frame);
  }
  function run() { if (!raf && !off) { last = null; raf = win.requestAnimationFrame(frame); } }
  function halt() { if (raf) win.cancelAnimationFrame(raf); raf = 0; }

  const onResize = () => { resized = true; dirty = true; run(); };
  const onMotion = () => { still = motion.matches; dirty = true; run(); };
  const onMove = (e) => {
    if (!steers(e.pointerType)) return;   // a finger scrolling a phone does not drag the mist
    ptr.tx = e.clientX / win.innerWidth; ptr.ty = 1 - e.clientY / win.innerHeight; ptr.ta = 1;
  };
  const onOut = (e) => { if (!e.relatedTarget) ptr.ta = 0; };   // the pointer left the window
  // A lost context (a driver reset, say): the gradient shows until the context comes back. The canvas
  // goes at once: a lost canvas shows blank, so fading it out would flash.
  const onLost = (e) => {
    e.preventDefault(); off = true; halt();
    shown = false; canvas.style.transition = 'none'; canvas.classList.remove('on');
  };
  const onRestored = () => {
    let why;
    try { why = build(); } catch (err) { why = String(err); }
    if (why) { console.warn('The mist shader did not compile; the still gradient stays.', why); return; }
    canvas.style.transition = '';   // and it fades in again on its first frame
    off = false; resized = true; dirty = true; lastDraw = -Infinity; run();
  };

  win.addEventListener('resize', onResize, { passive: true });
  win.addEventListener('pointermove', onMove, { passive: true });
  win.addEventListener('pointerout', onOut, { passive: true });
  if (motion) motion.addEventListener('change', onMotion);
  canvas.addEventListener('webglcontextlost', onLost);
  canvas.addEventListener('webglcontextrestored', onRestored);
  run();

  return {
    stop() {
      off = true; halt();
      win.removeEventListener('resize', onResize);
      win.removeEventListener('pointermove', onMove);
      win.removeEventListener('pointerout', onOut);
      if (motion) motion.removeEventListener('change', onMotion);
      canvas.removeEventListener('webglcontextlost', onLost);
      canvas.removeEventListener('webglcontextrestored', onRestored);
    },
    frames: () => count,
  };
}
