(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];

  /* Header on scroll + mobile CTA */
  const header = $('#header');
  const fab = $('.fab');
  const booking = $('#booking');
  const onScroll = () => {
    const y = window.scrollY;
    header.classList.toggle('is-scrolled', y > 40);
    const b = booking.getBoundingClientRect();
    fab.classList.toggle('is-visible', y > window.innerHeight * 0.8 && b.top > window.innerHeight);
    updateTimeline();
  };

  /* Mobile menu */
  const burger = $('#burger');
  const nav = $('#nav');
  const toggleMenu = (open) => {
    burger.classList.toggle('is-open', open);
    nav.classList.toggle('is-open', open);
    document.body.classList.toggle('menu-open', open);
    burger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
  };
  burger.addEventListener('click', () => toggleMenu(!nav.classList.contains('is-open')));
  $$('a', nav).forEach(a => a.addEventListener('click', () => toggleMenu(false)));

  /* Reveal on scroll */
  const io = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        const el = e.target;
        const siblings = $$('.reveal', el.parentElement);
        const i = Math.max(0, siblings.indexOf(el));
        el.style.transitionDelay = `${Math.min(i, 6) * 70}ms`;
        el.classList.add('is-in');
        io.unobserve(el);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
  $$('.reveal').forEach(el => io.observe(el));

  /* Timeline progress */
  const timeline = $('.timeline');
  const fill = $('#timelineFill');
  const steps = $$('.step');
  function updateTimeline() {
    if (!timeline) return;
    const r = timeline.getBoundingClientRect();
    const mid = window.innerHeight * 0.6;
    const p = Math.min(1, Math.max(0, (mid - r.top) / r.height));
    fill.style.height = `${p * 100}%`;
    steps.forEach(s => {
      const sr = s.getBoundingClientRect();
      s.classList.toggle('is-active', sr.top + 50 < mid);
    });
  }

  /* Calculator */
  const priceEl = $('#calcPrice');
  const tabs = $$('.calc__tab');
  const opts = $$('.opt');
  const fmt = n => n.toLocaleString('ru-RU').replace(/ /g, ' ');
  let current = 5000;
  function calc() {
    const k = parseFloat($('.calc__tab.is-active').dataset.k);
    const sum = opts.filter(o => o.classList.contains('is-active'))
      .reduce((a, o) => a + +o.dataset.p, 0);
    const target = Math.round(sum * k / 100) * 100;
    animateTo(target);
  }
  function animateTo(target) {
    const start = current, t0 = performance.now(), dur = 450;
    priceEl.classList.add('bump');
    setTimeout(() => priceEl.classList.remove('bump'), 160);
    const step = (t) => {
      const p = Math.min(1, (t - t0) / dur);
      const e = 1 - Math.pow(1 - p, 3);
      priceEl.textContent = fmt(Math.round(start + (target - start) * e));
      if (p < 1) requestAnimationFrame(step); else current = target;
    };
    requestAnimationFrame(step);
  }
  tabs.forEach(t => t.addEventListener('click', () => {
    tabs.forEach(x => x.classList.remove('is-active'));
    t.classList.add('is-active');
    calc();
  }));
  opts.forEach(o => o.addEventListener('click', () => {
    o.classList.toggle('is-active');
    calc();
  }));
  $('#calcBtn').addEventListener('click', () => {
    const chosen = opts.filter(o => o.classList.contains('is-active')).map(o => o.textContent.trim());
    const car = $('.calc__tab.is-active').textContent.trim();
    const msg = $('textarea[name="msg"]');
    if (chosen.length) msg.value = `${car}: ${chosen.join(', ')}. Ориентир от ${priceEl.textContent} ₽`;
  });

  /* Price list tabs */
  const plTabs = $$('.pricelist__tab');
  plTabs.forEach(t => t.addEventListener('click', () => {
    plTabs.forEach(x => x.classList.toggle('is-active', x === t));
    $$('.pricelist__panel').forEach(p => p.classList.toggle('is-active', p.dataset.cat === t.dataset.cat));
    const bar = t.parentElement;
    bar.scrollTo({ left: t.offsetLeft - (bar.clientWidth - t.offsetWidth) / 2, behavior: 'smooth' });
  }));

  /* Tachometer */
  const tacho = $('#tacho');
  if (tacho) {
    const NS = 'http://www.w3.org/2000/svg';
    const C = 2 * Math.PI * 160, SWEEP = 0.75 * C, MAXR = 8;
    const ticks = $('#tachoTicks');
    const pt = (deg, r) => { const a = deg * Math.PI / 180; return [200 + r * Math.sin(a), 200 - r * Math.cos(a)]; };
    for (let i = 0; i <= MAXR * 5; i++) {
      const v = i / 5, deg = -135 + 270 * v / MAXR, major = i % 5 === 0, red = v >= 7;
      const [x1, y1] = pt(deg, 150), [x2, y2] = pt(deg, major ? 128 : 140);
      const l = document.createElementNS(NS, 'line');
      l.setAttribute('x1', x1); l.setAttribute('y1', y1); l.setAttribute('x2', x2); l.setAttribute('y2', y2);
      l.setAttribute('class', `tacho__tick${major ? ' tacho__tick--major' : ''}${red ? ' tacho__tick--red' : ''}`);
      ticks.appendChild(l);
      if (major) {
        const [tx, ty] = pt(deg, 106);
        const t = document.createElementNS(NS, 'text');
        t.setAttribute('x', tx); t.setAttribute('y', ty);
        t.setAttribute('class', `tacho__num${red ? ' tacho__num--red' : ''}`);
        t.textContent = v; ticks.appendChild(t);
      }
    }
    const track = $('.tacho__track'), redArc = $('.tacho__red'), prog = $('#tachoProgress');
    track.style.strokeDasharray = `${SWEEP} ${C}`;
    redArc.style.strokeDasharray = `${SWEEP / MAXR} ${C}`;
    redArc.style.strokeDashoffset = `${-SWEEP * 7 / MAXR}`;
    const needle = $('#tachoNeedle'), rpmEl = $('#tachoRpm'), valEl = $('#tachoValue');
    const stages = $$('#tachoStages li'), hint = $('#tachoHint'), bg = $('.tacho__grid-bg');
    let shown = 0, target = 0, raf = null;
    const render = () => {
      shown += (target - shown) * 0.12;
      if (Math.abs(target - shown) < 0.002) shown = target;
      const v = shown * MAXR;
      needle.style.transform = `rotate(${-135 + 270 * shown}deg)`;
      prog.style.strokeDasharray = `${SWEEP * shown} ${C}`;
      rpmEl.textContent = v.toFixed(1);
      bg.style.setProperty('--heat', (0.06 + shown * 0.3).toFixed(3));
      let cur = 0;
      stages.forEach((li, i) => { if (v >= +li.dataset.from) cur = i; });
      stages.forEach((li, i) => { li.classList.toggle('is-on', i <= cur); li.classList.toggle('is-current', i === cur); });
      const val = $('b', stages[cur]).textContent;
      if (valEl.textContent !== val) valEl.textContent = val;
      tacho.classList.toggle('is-max', v >= 7.6);
      hint.classList.toggle('is-hidden', shown > 0.05);
      raf = shown !== target ? requestAnimationFrame(render) : null;
    };
    const updateTacho = () => {
      const r = tacho.getBoundingClientRect();
      const total = r.height - window.innerHeight;
      target = Math.min(1, Math.max(0, -r.top / (total * 0.92)));
      if (!raf) raf = requestAnimationFrame(render);
    };
    window.addEventListener('scroll', updateTacho, { passive: true });
    window.addEventListener('resize', updateTacho);
    updateTacho();
  }

  /* Reviews slider */
  const track = $('#reviewsTrack');
  const slide = (dir) => {
    const card = $('.review', track);
    track.scrollBy({ left: dir * (card.offsetWidth + 20), behavior: 'smooth' });
  };
  $('#revPrev').addEventListener('click', () => slide(-1));
  $('#revNext').addEventListener('click', () => slide(1));

  /* FAQ — one open at a time */
  const faqs = $$('.faq__item');
  faqs.forEach(d => d.addEventListener('toggle', () => {
    if (d.open) faqs.forEach(o => o !== d && (o.open = false));
  }));

  /* Phone mask */
  const phone = $('input[name="phone"]');
  phone.addEventListener('input', () => {
    let d = phone.value.replace(/\D/g, '');
    if (d.startsWith('8')) d = '7' + d.slice(1);
    if (!d.startsWith('7')) d = '7' + d;
    d = d.slice(0, 11);
    let r = '+7';
    if (d.length > 1) r += ' (' + d.slice(1, 4);
    if (d.length >= 4) r += ') ' + d.slice(4, 7);
    if (d.length >= 7) r += '-' + d.slice(7, 9);
    if (d.length >= 9) r += '-' + d.slice(9, 11);
    phone.value = r;
  });

  /* Form */
  const form = $('#bookingForm');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    let ok = true;
    const name = form.elements.name;
    const tel = form.elements.phone;
    [[name, name.value.trim().length > 1], [tel, tel.value.replace(/\D/g, '').length === 11]]
      .forEach(([el, valid]) => {
        el.parentElement.classList.toggle('is-error', !valid);
        if (!valid) ok = false;
      });
    if (!ok) return;
    form.classList.add('is-sent');
    setTimeout(() => { form.reset(); form.classList.remove('is-sent'); }, 5000);
  });

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', updateTimeline);
  onScroll();
})();
