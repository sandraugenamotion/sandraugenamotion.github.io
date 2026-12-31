(() => {
  if (!window.gsap) { document.documentElement.classList.remove('js'); return; }
  gsap.registerPlugin(CustomEase);
  CustomEase.create('suave', '0.16,1,0.3,1');

  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const small = matchMedia('(max-width: 760px)');
  const clamp = v => Math.min(1, Math.max(0, v));
  const hero = $('.hero');

  /* ---------- Texto partido en letras ---------- */
  const split = el => {
    const words = el.textContent.trim().split(/\s+/);
    el.textContent = '';
    words.forEach((w, i) => {
      if (i) el.append(' ');
      const box = document.createElement('span');
      box.className = 'w';
      for (const c of w) {
        const s = document.createElement('span');
        s.className = 'ch';
        s.textContent = c;
        box.append(s);
      }
      el.append(box);
    });
    return $$('.ch', el);
  };
  const nameChars = $$('.name [data-split]').flatMap(split);
  const titles = $$('h2[data-title]').map(el => {
    el.setAttribute('aria-label', el.textContent);
    const chars = split(el);
    $$('.w', el).forEach(w => w.setAttribute('aria-hidden', 'true'));
    return { el, chars };
  });

  /* ---------- Entrada con línea de tiempo ---------- */
  const EASES = { suave: 'suave', rebote: 'elastic.out(1,0.55)', lineal: 'none' };
  const COLORS = { name: '#cbb8ff', cards: '#ffd46b', text: '#8fdcb4' };
  const tlEl = $('.tl'), head = $('.tl-head'), range = $('.tl-range'), time = $('.tl-time'), play = $('.tl-play');
  const minis = $$('.mini'), introBits = $$('.intro > *');
  let intro;

  const paint = () => {
    const p = intro.progress();
    head.style.left = p * 100 + '%';
    range.value = Math.round(p * 1000);
    const t = intro.time();
    const f = Math.floor(t * 30 + 1e-4);
    time.textContent = `${String(Math.floor(f / 30)).padStart(2, '0')}:${String(f % 30).padStart(2, '0')}`;
    range.setAttribute('aria-valuetext', `${t.toFixed(1)} segundos`);
    const on = intro.isActive() && !intro.paused();
    tlEl.classList.toggle('playing', on);
    play.setAttribute('aria-label', on ? 'Pausar la entrada' : 'Reproducir la entrada');
  };

  const buildIntro = key => {
    if (intro) { intro.progress(0).kill(); gsap.set([nameChars, minis, introBits], { clearProps: 'all' }); }
    const ease = EASES[key], long = key === 'rebote' ? 1.7 : 1.2;
    const stage = $('.stage').getBoundingClientRect();
    intro = gsap.timeline({ paused: true, onUpdate: paint, onComplete: paint });

    intro.from(nameChars, { yPercent: 95, scaleY: 1.7, rotation: i => (i % 2 ? 9 : -9), transformOrigin: '50% 100%', duration: long, ease, stagger: .055 }, .1)
      .from(nameChars, { opacity: 0, filter: 'blur(18px)', duration: .6, ease: 'power2.out', stagger: .055 }, .1);

    // Los vídeos salen del centro del escenario hacia su sitio
    intro.from(minis, {
      x: (i, el) => { const r = el.parentNode.getBoundingClientRect(); return stage.left + stage.width / 2 - (r.left + r.width / 2); },
      y: (i, el) => { const r = el.parentNode.getBoundingClientRect(); return stage.top + stage.height / 2 - (r.top + r.height / 2); },
      scale: .1, rotation: i => [-38, 30, 34, -30][i], duration: long + .15, ease, stagger: .1
    }, .75)
      .from(minis, { opacity: 0, filter: 'blur(14px)', duration: .45, ease: 'power2.out', stagger: .1 }, .75);

    intro.from(introBits, { y: 46, duration: long - .2, ease, stagger: .12 }, 1.45)
      .from(introBits, { opacity: 0, filter: 'blur(10px)', duration: .6, ease: 'power2.out', stagger: .12 }, 1.45);

    const D = intro.duration();
    const spans = {
      name: nameChars.map((_, i) => [.1 + i * .055, long]).filter((_, i) => i === 0),
      cards: minis.map((_, i) => [.75 + i * .1, long + .15]).filter((_, i) => i === 0),
      text: [[1.45, long - .2]]
    };
    const extra = { name: .055 * (nameChars.length - 1), cards: .1 * (minis.length - 1), text: .12 };
    for (const k in spans) {
      const row = $(`[data-track=${k}]`);
      const clip = row.firstChild || row.appendChild(Object.assign(document.createElement('span'), { className: 'clip' }));
      const [s, d] = spans[k][0];
      clip.style.cssText = `--c:${COLORS[k]};left:${s / D * 100}%;width:${(d + extra[k]) / D * 100}%`;
    }
    hero.classList.add('ready');
  };

  const startIntro = () => {
    buildIntro('suave');
    if (calm) { intro.progress(1); paint(); return; }
    gsap.from(tlEl, { y: 140, opacity: 0, duration: 1.2, ease: 'suave', clearProps: 'all' });
    gsap.from('.nav', { y: -90, duration: 1.2, ease: 'suave', delay: .2, clearProps: 'all' });
    intro.play(0);
  };
  Promise.race([
    document.fonts ? document.fonts.load('500 40px Melodrama') : Promise.resolve(),
    new Promise(r => setTimeout(r, 1500))
  ]).catch(() => {}).then(startIntro);

  range.addEventListener('input', () => { if (intro) { intro.pause(); intro.progress(range.value / 1000); paint(); } });
  play.addEventListener('click', () => {
    if (!intro) return;
    if (intro.isActive() && !intro.paused()) intro.pause();
    else if (intro.progress() >= 1) intro.restart();
    else intro.play();
    paint();
  });
  $$('.tl-ease button').forEach(b => b.addEventListener('click', () => {
    $$('.tl-ease button').forEach(o => o.setAttribute('aria-pressed', o === b));
    buildIntro(b.dataset.ease);
    intro.play(0);
  }));
  let rw = innerWidth;
  addEventListener('resize', () => {
    if (!intro || innerWidth === rw) return;
    rw = innerWidth;
    buildIntro($('.tl-ease [aria-pressed=true]').dataset.ease);
    intro.progress(1); paint();
  });

  /* ---------- Vídeos: solo se cargan y reproducen a la vista ---------- */
  if (!calm) {
    const vio = new IntersectionObserver(es => es.forEach(({ target: v, isIntersecting }) => {
      if (isIntersecting) {
        if (!v.src) v.src = v.dataset.src;
        v.dataset.on = 1;
        if (!$('.viewer').open) v.play().catch(() => {});
      } else { delete v.dataset.on; v.pause(); }
    }), { rootMargin: '15% 10%' });
    $$('video[data-src]').forEach(v => vio.observe(v));
  }

  /* ---------- Entradas de una vez ---------- */
  if (!calm) {
    const reveals = new Map();
    const rio = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { reveals.get(e.target).play(); rio.unobserve(e.target); }
    }), { threshold: .15 });
    const reveal = (trigger, tl) => { reveals.set(trigger, tl); rio.observe(trigger); };

    titles.forEach(({ el, chars }) => {
      const tl = gsap.timeline({ paused: true })
        .from(chars, { yPercent: 70, scaleY: 1.6, rotation: i => (i % 2 ? 8 : -8), transformOrigin: '50% 100%', duration: 1.2, ease: 'suave', stagger: .045 })
        .from(chars, { opacity: 0, filter: 'blur(16px)', duration: .6, ease: 'power2.out', stagger: .045 }, 0);
      const p = el.nextElementSibling;
      if (p) tl.from(p, { y: 34, opacity: 0, filter: 'blur(8px)', duration: 1, ease: 'suave' }, .3);
      reveal(el.parentElement.matches('.head') ? el.parentElement : el, tl);
    });

    const MASK = {
      left: ['inset(0% 100% 0% 0% round 32px)', 'inset(0% 0% 0% 0% round 32px)'],
      bottom: ['inset(100% 0% 0% 0% round 32px)', 'inset(0% 0% 0% 0% round 32px)'],
      center: ['inset(46% 30% 46% 30% round 60px)', 'inset(0% 0% 0% 0% round 32px)'],
      iris: ['circle(0% at 50% 50%)', 'circle(75% at 50% 50%)']
    };
    $$('[data-from]').forEach(p => {
      const [a, b] = MASK[p.dataset.from];
      reveal(p, gsap.timeline({ paused: true })
        .fromTo($('.frame', p), { clipPath: a }, { clipPath: b, duration: 1.5, ease: 'suave', clearProps: 'clipPath' })
        .from($('.cap', p), { y: 24, opacity: 0, duration: .9, ease: 'suave' }, .35));
    });

    const logos = $('.logos');
    reveal(logos, gsap.timeline({ paused: true })
      .from($$('.frame', logos), { scale: 0, rotation: i => [-40, 25, -25, 40][i], duration: 1.5, ease: 'elastic.out(1,0.6)', stagger: .13 })
      .from($$('.cap', logos), { y: 20, opacity: 0, duration: .8, ease: 'suave', stagger: .13 }, .4));
  }

  /* ---------- Movimiento ligado al scroll, con inercia ---------- */
  const fields = $$('.chapter');
  const stackItems = $$('.stack li'), stackCards = stackItems.map(li => $('.piece', li));
  const tilts = $$('.tilt'), slide = $('.slide'), track = $('.track'), floats = $$('.float');
  let M = {}, sy = scrollY, vh = innerHeight, travel = 0;
  const top = el => el.getBoundingClientRect().top + scrollY;

  const measure = () => {
    vh = innerHeight;
    const pinned = !calm && !small.matches;
    slide.classList.toggle('scrolly', pinned);
    travel = pinned ? Math.max(0, track.scrollWidth - innerWidth) : 0;
    const want = pinned ? `${vh + travel}px` : '';
    const f = $('.field', slide);
    if (f.style.height !== want) f.style.height = want;
    if (!pinned) gsap.set(track, { x: 0 });
    M.fields = fields.map(top);
    // Las tarjetas son sticky: su posición natural se deduce de la lista
    const list = $('.stack'), gap = parseFloat(getComputedStyle(list).rowGap) || 0;
    let y = top(list);
    M.stack = stackItems.map(li => { const t = y; y += li.offsetHeight + gap; return t; });
    M.stackTop = parseFloat(getComputedStyle(stackItems[0]).top) || 0;
    M.tilts = tilts.map(t => [top(t), t.offsetHeight]);
    M.slide = top(slide);
  };

  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  if (matchMedia('(pointer: fine)').matches) hero.addEventListener('pointermove', e => {
    mouse.tx = e.clientX / innerWidth - .5; mouse.ty = e.clientY / vh - .5;
  });

  const frame = (t, dms) => {
    const k = 1 - Math.exp(-Math.min(dms, 200) / 95);
    sy += (scrollY - sy) * k;
    if (Math.abs(scrollY - sy) < .1) sy = scrollY;

    if (sy < vh * 1.2) {
      mouse.x += (mouse.tx - mouse.x) * k * .5; mouse.y += (mouse.ty - mouse.y) * k * .5;
      floats.forEach((f, i) => {
        const d = +f.dataset.depth;
        f.style.transform = `translate3d(${mouse.x * -34 * d}px,${mouse.y * -26 * d + Math.sin(t * .9 + i * 1.7) * 5 - sy * .16 * d}px,0) rotate(${Math.sin(t * .6 + i) * 1.2}deg)`;
      });
    }
    fields.forEach((c, i) => {
      const p = clamp((vh - (M.fields[i] - sy)) / (vh * .8));
      const q = 1 - p;
      const el = c.firstElementChild;
      // En reposo sin máscara: el recorte solo existe durante la transición
      el.style.clipPath = q > .001 && q < 1 ? `inset(0 ${q * 9}% 0 ${q * 9}% round ${q * 120}px ${q * 120}px 0 0)` : '';
    });
    stackCards.forEach((c, i) => {
      if (i === stackCards.length - 1) return;
      const p = clamp(1 - (M.stack[i + 1] - sy - M.stackTop) / (vh * .75));
      c.style.transform = p ? `scale(${1 - p * .07}) rotate(${(i % 2 ? 1 : -1) * p * 1.6}deg)` : '';
    });
    tilts.forEach((el, i) => {
      const [y, h] = M.tilts[i];
      const p = clamp((vh - (y - sy)) / Math.min(vh * .95, h + vh * .2));
      const e = 1 - Math.pow(1 - p, 2);
      el.firstElementChild.style.transform = e < 1 ? `rotateX(${(1 - e) * 52}deg) rotateZ(${(1 - e) * (i % 2 ? 7 : -7)}deg) scale(${.78 + e * .22})` : '';
    });
    if (travel) {
      const lag = Math.max(-5, Math.min(5, (scrollY - sy) * .012));
      track.style.transform = `translate3d(${-Math.min(travel, Math.max(0, sy - M.slide))}px,0,0) skewX(${-lag}deg)`;
    }
  };

  measure();
  if (!calm) gsap.ticker.add(frame);
  new ResizeObserver(measure).observe(document.body);
  addEventListener('resize', measure);
  addEventListener('resize', () => { const on = $('.nav [aria-current]'); mark(on ? on.hash.slice(1) : 'inicio'); });
  addEventListener('load', measure);

  // En el tramo horizontal, enfocar con teclado lleva la pieza a la vista
  $$('.track .piece').forEach(p => p.addEventListener('focus', () => {
    if (!travel || !p.matches(':focus-visible')) return;
    $('.pin').scrollLeft = 0;
    scrollTo({ top: M.slide + Math.min(travel, Math.max(0, p.offsetLeft - (innerWidth - p.offsetWidth) / 2)), behavior: 'instant' });
  }));

  /* ---------- Navegación ---------- */
  const ind = $('.nav-ind'), links = $$('.nav [data-spy]');
  const mark = id => {
    let hit;
    links.forEach(a => {
      const on = a.hash === '#' + id;
      if (on) { a.setAttribute('aria-current', 'true'); hit = a; } else a.removeAttribute('aria-current');
    });
    if (hit && hit.offsetWidth) { ind.style.width = hit.offsetWidth + 'px'; ind.style.transform = `translateX(${hit.offsetLeft}px)`; ind.style.opacity = 1; }
    else ind.style.opacity = 0;
    const sec = document.getElementById(id);
    document.documentElement.style.backgroundColor = getComputedStyle(sec.querySelector('.field') || sec).backgroundColor;
  };
  const sio = new IntersectionObserver(es => es.forEach(e => e.isIntersecting && mark(e.target.id)), { rootMargin: '-45% 0px -54% 0px' });
  [hero, ...fields].forEach(s => sio.observe(s));

  /* ---------- Contacto ---------- */
  const copy = $('#copy');
  let back;
  copy.addEventListener('click', async () => {
    const label = $('span', copy);
    try { await navigator.clipboard.writeText(copy.dataset.mail); label.textContent = 'Email copiado'; }
    catch { label.textContent = 'No se pudo copiar'; }
    clearTimeout(back);
    back = setTimeout(() => { label.textContent = 'Copiar email'; }, 2200);
  });
  if (!calm) $$('.jump .ch').forEach((c, i) => c.addEventListener('pointerenter', () => {
    if (gsap.isTweening(c)) return;
    gsap.timeline()
      .to(c, { yPercent: -16, rotation: i % 2 ? 7 : -7, duration: .22, ease: 'power3.out' })
      .to(c, { yPercent: 0, rotation: 0, duration: 1.1, ease: 'elastic.out(1,0.4)' });
  }));

  /* ---------- Visor ---------- */
  const TINT = { nivea: '#c4d8ff', lays: '#ffe594', starbucks: '#c5ebcf', iphone: '#bbe0ff', spotify: '#bdeed3', it: '#bbe0ff', gta: '#ffc8da', astronauta: '#bbe0ff', cinema: '#ffc8da', estatua: '#bdeed3', cat: '#ffceae', viaje: '#bdeed3', pizzas: '#ffe594', palm: '#bdeed3', anticipate: '#d8cbff', riceball: '#bdeed3', rumbo: '#ffceae', planet: '#d8cbff', rivas: '#ffe594' };
  const list = $$('.chapter .piece').map(a => ({ id: a.dataset.id, href: a.getAttribute('href'), title: $('strong', a).textContent }));
  const viewer = $('.viewer'), vid = $('video', viewer);
  let at = 0;
  vid.volume = .7;
  const load = i => {
    at = (i + list.length) % list.length;
    const p = list[at];
    $('#v-title').textContent = p.title;
    viewer.style.setProperty('--tint', TINT[p.id]);
    vid.poster = `media/${p.id}.jpg`;
    vid.src = p.href;
    vid.setAttribute('aria-label', p.title);
    vid.play().catch(() => {});
  };
  const open = (a) => {
    const from = $('.frame', a).getBoundingClientRect();
    load(list.findIndex(p => p.id === a.dataset.id));
    viewer.showModal();
    document.documentElement.style.overflow = 'hidden';
    $$('video[data-on]').forEach(v => v.pause());
    if (calm) return;
    const fly = () => {
      const to = vid.getBoundingClientRect();
      if (!to.width) return;
      gsap.fromTo(vid, { x: from.left + from.width / 2 - to.left - to.width / 2, y: from.top + from.height / 2 - to.top - to.height / 2, scale: from.width / to.width },
        { x: 0, y: 0, scale: 1, duration: .9, ease: 'suave', clearProps: 'transform' });
      gsap.from('.v-bar > *', { y: -30, opacity: 0, duration: .8, ease: 'suave', stagger: .08, delay: .15, clearProps: 'all' });
    };
    vid.readyState ? fly() : vid.addEventListener('loadedmetadata', fly, { once: true });
  };
  document.addEventListener('click', e => {
    const a = e.target.closest('.piece');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    open(a);
  });
  viewer.addEventListener('click', e => {
    const s = e.target.closest('[data-step]');
    if (s) {
      load(at + +s.dataset.step);
      if (!calm) gsap.fromTo(vid, { x: 90 * s.dataset.step, opacity: 0 }, { x: 0, opacity: 1, duration: .7, ease: 'suave', clearProps: 'all' });
    } else if (e.target.closest('[data-close]') || e.target.matches('.v-stage')) viewer.close();
  });
  viewer.addEventListener('close', () => {
    gsap.killTweensOf(vid); gsap.set(vid, { clearProps: 'all' });
    vid.pause(); vid.removeAttribute('src'); vid.load();
    document.documentElement.style.overflow = '';
    $$('video[data-on]').forEach(v => v.play().catch(() => {}));
  });
})();
