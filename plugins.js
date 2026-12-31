/* Demos de los plugins: Curvas y Scramble */
(() => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const press = (all, on) => all.forEach(b => b.setAttribute('aria-pressed', b === on));

  // Anima cada demo solo mientras está a la vista
  const loop = (el, step) => {
    let id = 0;
    const run = t => { step(t); id = requestAnimationFrame(run); };
    new IntersectionObserver(([e]) => {
      cancelAnimationFrame(id);
      if (e.isIntersecting) id = requestAnimationFrame(run);
    }).observe(el);
  };

  /* ---------- Curvas ---------- */
  const curvas = document.querySelector('#demo-curvas');
  if (curvas) {
    const $ = s => curvas.querySelector(s), $$ = s => [...curvas.querySelectorAll(s)];
    const svg = $('.graph'), dots = $$('.g-dot'), arms = $$('.g-arm'), chips = $$('.chips button'), balls = $$('.race b');
    let c = [.34, 1.56, .64, 1];
    const X = x => 40 + x * 320, Y = y => 200 - y * 140;
    const bz = (a, b, t) => 3 * (1 - t) ** 2 * t * a + 3 * (1 - t) * t * t * b + t ** 3;
    const ease = x => {
      let lo = 0, hi = 1;
      for (let i = 0; i < 22; i++) { const m = (lo + hi) / 2; bz(c[0], c[2], m) < x ? lo = m : hi = m; }
      return bz(c[1], c[3], lo);
    };
    const draw = () => {
      const [a, b, d, e] = [X(c[0]), Y(c[1]), X(c[2]), Y(c[3])];
      const path = `M40 200C${a} ${b} ${d} ${e} 360 60`;
      $('.g-line').setAttribute('d', path);
      $('.g-fill').setAttribute('d', path + 'V200Z');
      arms[0].setAttribute('d', `M40 200L${a} ${b}`);
      arms[1].setAttribute('d', `M360 60L${d} ${e}`);
      dots[0].setAttribute('transform', `translate(${a} ${b})`);
      dots[1].setAttribute('transform', `translate(${d} ${e})`);
    };
    const place = p => { balls[0].style.left = p * 100 + '%'; balls[1].style.left = (p <= 0 ? 0 : p >= 1 ? 1 : ease(p)) * 100 + '%'; };
    const set = (i, x, y) => {
      c[i * 2] = clamp(x, 0, 1);
      c[i * 2 + 1] = clamp(y, -.6, 1.6);
      press(chips, null);
      draw();
      if (calm) place(.5);
    };
    dots.forEach((g, i) => {
      g.addEventListener('pointerdown', e => { g.setPointerCapture(e.pointerId); e.preventDefault(); g.focus({ preventScroll: true }); });
      g.addEventListener('pointermove', e => {
        if (!g.hasPointerCapture(e.pointerId)) return;
        const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse());
        set(i, (p.x - 40) / 320, (200 - p.y) / 140);
      });
      g.addEventListener('keydown', e => {
        const d = { ArrowLeft: [-.05, 0], ArrowRight: [.05, 0], ArrowUp: [0, .05], ArrowDown: [0, -.05] }[e.key];
        if (!d) return;
        e.preventDefault();
        set(i, c[i * 2] + d[0], c[i * 2 + 1] + d[1]);
      });
    });
    let start = 0;
    chips.forEach(b => b.addEventListener('click', () => {
      c = b.dataset.c.split(',').map(Number);
      press(chips, b);
      draw();
      start = 0;
      if (calm) place(.5);
    }));
    draw();
    place(.5);
    // 0,4 s quieto, 1,2 s de movimiento y 0,8 s de pausa
    if (!calm) loop(curvas, t => { start = start || t; place(clamp(((t - start) % 2400 - 400) / 1200, 0, 1)); });
  }

  /* ---------- Scramble ---------- */
  const demo = document.querySelector('#demo-scramble');
  if (demo) {
    const out = demo.querySelector('.s-text'), range = demo.querySelector('.s-range'), own = demo.querySelector('.s-own input');
    const chips = [...demo.querySelectorAll('.chips button')];
    let set = chips[0].dataset.l, start = 0, held = false, last = '';
    // La misma función que usa el plugin
    function scramble(txt, p, paso, semilla, letras, orden, oculto) {
        function azar(a, b) {
            var s = Math.sin(a * 12.9898 + b * 78.233 + semilla * 37.719) * 43758.5453;
            return s - Math.floor(s);
        }
        if (p >= 1) { return txt; }
        if (p <= 0 && oculto) { return ""; }
        var r = "", n = txt.length, tramo = 0.35;
        for (var i = 0; i < n; i++) {
            var c = txt.charAt(i);
            if (c === " " || c === "\r" || c === "\n" || c === "\t" || c === "\x03") { r += c; continue; }
            var pos = n > 1 ? i / (n - 1) : 0;
            if (orden === 1) { pos = 1 - pos; }
            if (orden === 2) { pos = Math.abs(pos - 0.5) * 2; }
            if (orden === 3) { pos = azar(i + 1, 0.5); }
            var inicio = pos * (1 - tramo);
            if (p >= inicio + tramo) { r += c; continue; }
            if (p < inicio && oculto) { r += " "; continue; }
            var x = letras.charAt(Math.floor(azar(i + 1, paso + 1) * letras.length));
            if (c !== c.toUpperCase()) { x = x.toLowerCase(); }
            r += x;
        }
        return r;
    }
    const draw = step => {
      const text = own.value || ' ';
      const r = scramble(text, range.value / 1000, step, 7, set, 0, true).padEnd(text.length);
      if (r === last) return;
      last = r;
      out.replaceChildren(...[...r].map((ch, i) => {
        const s = document.createElement('span');
        s.textContent = ch;
        if (ch === text[i]) s.className = 'ok';
        return s;
      }));
    };
    range.addEventListener('input', () => { held = true; draw(Math.floor(range.value / 40)); });
    own.addEventListener('input', () => { last = ''; held = false; start = 0; if (calm) draw(0); });
    chips.forEach(b => b.addEventListener('click', () => {
      set = b.dataset.l; press(chips, b); last = ''; held = false; start = 0;
      if (calm) draw(0);
    }));
    draw(0);
    // Al mover la barra se queda donde la dejes; un botón o un texto nuevo la reanuda
    if (!calm) loop(demo, t => {
      if (held) return;
      start = start || t;
      range.value = clamp(((t - start) % 4200 - 200) / 2000, 0, 1) * 1000;
      draw(Math.floor(t / 66));
    });
  }

  /* ---------- Texto SaaS ---------- */
  const saas = document.querySelector('#demo-saas');
  if (saas) {
    // Los mismos estilos y funciones que usa el plugin
    var ESTILOS = [
        { nombre: "Subir",    y: 0.8, opacidad: 0 },
        { nombre: "Blur",     y: 0.25, opacidad: 0, desenfoque: 0.4 },
        { nombre: "Pop",      escala: 0, opacidad: 0, ritmo: 1 },
        { nombre: "Máscara",  y: 1.4, mascara: true },
        { nombre: "Deslizar", x: -1, opacidad: 0, desenfoque: 0.2 },
        { nombre: "Zoom",     escala: 220, opacidad: 0, desenfoque: 0.25 },
        { nombre: "Girar",    y: 0.7, giro: -35, opacidad: 0, ritmo: 1 },
        { nombre: "Abrir",    espacio: 60, opacidad: 0, desenfoque: 0.15 },
        { nombre: "Escribir", tipo: "escribir" },
        { nombre: "Contador", tipo: "contador" },
        { nombre: "Brillo",   tipo: "brillo" },
        { nombre: "Caja",     tipo: "caja" }
    ];
    function curvaRitmo(t, ritmo) {
        if (t <= 0) { return 0; }
        if (t >= 1) { return 1; }
        if (ritmo === 1) { var u = t - 1; return 1 + 2.7 * u * u * u + 1.7 * u * u; }
        if (ritmo === 2) { return 1 - Math.exp(-6 * t) * Math.cos(12 * t) * (1 - t); }
        return (1 - Math.pow(2, -10 * t)) / (1 - Math.pow(2, -10));
    }
    // Cuánto le falta a cada letra para llegar a su sitio (100 = todo, 0 = colocada)
    function cantidad(i, n, p, escalon, ritmo) {
        var dura = 1 / (1 + escalon * (n - 1));
        return 100 * (1 - curvaRitmo((p - (i - 1) * escalon * dura) / dura, ritmo));
    }
    function escribir(txt, p, t) {
        if (p <= 0) { return ""; }
        var k = Math.min(txt.length, Math.ceil(p * txt.length - 0.0001));
        var visible = k < txt.length || Math.floor(t * 2) % 2 === 0;
        return txt.substr(0, k) + (visible ? "|" : "");
    }
    function contar(txt, p) {
        var m = txt.match(/\d[\d.,]*/);
        if (!m) { return txt; }
        var bruto = m[0].replace(/[.,]+$/, ""), partes = bruto.split(/[.,]/), dec = 0, sepDec = "", sepMil = "";
        var ultimo = partes[partes.length - 1];
        var seps = bruto.replace(/\d/g, "");
        if (partes.length > 1) {
            var ult = seps.charAt(seps.length - 1);
            if (ultimo.length === 3 && (seps.length === 1 || ult === seps.charAt(0))) { sepMil = ult; }
            else {
                dec = ultimo.length;
                sepDec = ult;
                if (seps.length > 1) { sepMil = seps.charAt(0); }
            }
        }
        var objetivo = parseFloat(dec ? partes.slice(0, -1).join("") + "." + ultimo : partes.join(""));
        var ahora = (objetivo * p).toFixed(dec).split(".");
        if (sepMil) {
            for (var i = ahora[0].length - 3; i > 0; i -= 3) {
                ahora[0] = ahora[0].substr(0, i) + sepMil + ahora[0].substr(i);
            }
        }
        return txt.replace(bruto, ahora[0] + (dec ? sepDec + ahora[1] : ""));
    }
    function destello(i, n, p) {
        var d = (n > 1 ? (i - 1) / (n - 1) : 0.5) - (p * 1.8 - 0.4);
        return p <= 0 || p >= 1 ? 0 : 100 * Math.exp(-d * d / 0.02);
    }

    const out = saas.querySelector('.t-text'), own = saas.querySelector('.s-own input');
    const [chE, chU] = ['estilo', 'unidad'].map(g => [...saas.querySelectorAll(`[data-g=${g}] button`)]);
    let e = ESTILOS[0], unidad = 1, start = 0, box, units = [], letters = [];
    const text = () => {
      const t = own.value.trim() || 'Lanza tu app hoy';
      return e.tipo === 'contador' && !/\d/.test(t) ? '+12.500 leads' : t;
    };
    // Palabras que no se parten; dentro, una pieza por letra o por palabra
    const build = () => {
      units = []; letters = [];
      box = document.createElement('span');
      box.className = 't-box' + (e.mascara ? ' clip' : '');
      const solo = e.tipo === 'escribir' || e.tipo === 'contador';
      if (!solo) text().split(/\s+/).forEach((w, i) => {
        if (i) box.append(' ');
        const word = document.createElement('span');
        const parts = unidad === 0 || e.tipo === 'brillo' || e.espacio ? [...w] : [w];
        parts.forEach(c => { const u = document.createElement('i'); u.textContent = c; word.append(u); letters.push(u); });
        box.append(word);
        units.push(...(unidad === 0 ? word.children : [word]));
      });
      out.replaceChildren(box);
      start = 0;
    };
    const paint = (p, t) => {
      if (e.tipo === 'escribir') { box.textContent = escribir(text(), p, t / 1000) || ' '; return; }
      if (e.tipo === 'contador') { box.textContent = contar(text(), curvaRitmo(p, 0)); return; }
      if (e.tipo === 'brillo') {
        letters.forEach((l, i) => { l.style.color = `color-mix(in srgb,var(--accent) ${destello(i + 1, letters.length, p)}%,#fff)`; });
        return;
      }
      if (e.tipo === 'caja') { box.style.setProperty('--box', curvaRitmo(p, 1)); return; }
      units.forEach((u, i) => {
        const a = cantidad(i + 1, units.length, p, .2, e.ritmo || 0) / 100;
        const el = e.mascara && unidad === 1 ? u.firstChild : u, s = el.style;
        s.transform = `translate(${(e.x || 0) * a}em,${(e.y || 0) * a}em) rotate(${(e.giro || 0) * a}deg) scale(${e.escala === undefined ? 1 : Math.max(0, 1 + (e.escala / 100 - 1) * a)})`;
        s.opacity = e.opacidad === undefined ? 1 : clamp(1 - a, 0, 1);
        s.filter = e.desenfoque && a > .002 ? `blur(${e.desenfoque * a}em)` : '';
        if (e.espacio) s.letterSpacing = e.espacio / 100 * a + 'em';
      });
    };
    const refresh = () => { build(); paint(calm ? 1 : 0, 0); };
    chE.forEach(b => b.addEventListener('click', () => { e = ESTILOS[b.dataset.e]; press(chE, b); refresh(); }));
    chU.forEach(b => b.addEventListener('click', () => { unidad = +b.dataset.u; press(chU, b); refresh(); }));
    own.addEventListener('input', refresh);
    build();
    paint(1, 0);
    // 0,3 s de espera, 1,4 s de animación y 1,5 s para leerlo
    if (!calm) loop(saas, t => { start = start || t; paint(clamp(((t - start) % 3200 - 300) / 1400, 0, 1), t); });
  }
})();
