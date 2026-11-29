(() => {
  const S = window.SITE || {};
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const rub = n => new Intl.NumberFormat('ru-RU').format(Math.round(n / 1000) * 1000) + ' ₽';
  const finePointer = matchMedia('(pointer:fine)').matches;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const goal = name => { try { S.metrikaId && window.ym && ym(S.metrikaId, 'reachGoal', name); } catch (e) {} };
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* ---------- данные из config.js ---------- */
  $$('[data-site]').forEach(el => { const v = S[el.dataset.site]; if (v !== undefined && v !== '') el.textContent = v; });
  const tgUrl = S.telegram ? `https://t.me/${S.telegram}` : `https://t.me/${S.phoneRaw}`;
  const maxUrl = S.max || `tel:${S.phoneRaw}`;
  const links = {
    phone: `tel:${S.phoneRaw}`, telegram: tgUrl, max: maxUrl,
    instagram: `https://instagram.com/${S.instagram}`, email: `mailto:${S.email}`
  };
  $$('[data-link]').forEach(el => { const h = links[el.dataset.link]; if (h) el.href = h; });
  /* почта-заглушка не показывается, пока не вписана настоящая */
  if (!S.email || /example\./.test(S.email)) $$('[data-link="email"]').forEach(el => (el.closest('li') || el).remove());
  $$('[data-price]').forEach(el => {
    const v = (S.prices || {})[el.dataset.price];
    el.textContent = v ? `от ${v} ₽` : 'стоимость по запросу';
  });

  /* цифры в бенто: числа считаются от нуля при появлении */
  (S.stats || []).forEach((s, i) => {
    const el = $(`#stat${i}`); if (!el) return;
    el.innerHTML = `<div class="stat__num" data-count="${esc(s.num)}">${esc(s.num)}</div><p class="stat__label">${esc(s.label)}</p>`;
  });
  const countUp = el => {
    const raw = el.dataset.count, m = raw.match(/^(\d+)(.*)$/);
    if (!m || reduced) return;
    const end = +m[1], tail = m[2], t0 = performance.now(), dur = 1400;
    const step = t => {
      const p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(end * e) + tail;
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };

  /* ---------- разбивка заголовков на слова ---------- */
  const splitWords = root => {
    let i = 0;
    const walk = node => {
      [...node.childNodes].forEach(n => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/( )/).forEach(part => {
            if (part === ' ') { frag.appendChild(document.createTextNode(' ')); return; }
            if (!part) return;
            const w = document.createElement('span'); w.className = 'w';
            const inner = document.createElement('span'); inner.textContent = part;
            inner.style.transitionDelay = `${i++ * 70}ms`;
            w.appendChild(inner); frag.appendChild(w);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1 && n.tagName !== 'BR') walk(n);
      });
    };
    walk(root);
  };
  $$('.split').forEach(splitWords);

  /* буквы вордмарка в подвале по очереди */
  $$('.wordmark span').forEach((s, i) => s.style.transitionDelay = `${i * 60}ms`);

  /* ---------- заставка ---------- */
  let started = false;
  const start = () => {
    if (started) return; started = true;
    document.body.classList.remove('is-loading');
    setTimeout(() => { document.body.classList.add('is-ready'); $('.hero__title').classList.add('is-in'); }, reduced ? 0 : 350);
  };
  addEventListener('load', () => setTimeout(start, reduced ? 0 : 900));
  setTimeout(start, 2500);

  /* ---------- шапка-капсула и прогресс прокрутки ---------- */
  const header = $('.header'), bar = $('.progress span');
  let lastY = 0;
  const onScroll = () => {
    const y = scrollY, max = document.documentElement.scrollHeight - innerHeight;
    header.classList.toggle('is-scrolled', y > 40);
    header.classList.toggle('is-hidden', y > 500 && y > lastY + 4 && !document.body.classList.contains('menu-open'));
    if (y < lastY - 4 || y < 500) header.classList.remove('is-hidden');
    bar.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
    lastY = y;
  };
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  /* активный пункт в капсуле */
  const navLinks = $$('.header__nav a');
  const secIO = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) navLinks.forEach(a => a.classList.toggle('is-active', a.getAttribute('href') === '#' + e.target.id));
  }), { rootMargin: '-45% 0px -50% 0px' });
  navLinks.forEach(a => { const s = $(a.getAttribute('href')); if (s) secIO.observe(s); });

  /* ---------- полноэкранное меню ---------- */
  const menu = $('#menu'), menuBtn = $('#menuBtn'), mLinks = $$('.menu__links a');
  const setMenu = open => {
    menu.classList.toggle('is-open', open);
    document.body.classList.toggle('menu-open', open);
    menu.setAttribute('aria-hidden', !open);
    menuBtn.setAttribute('aria-expanded', open);
    $('.menu-btn__label').textContent = open ? 'Закрыть' : 'Меню';
    document.body.style.overflow = open ? 'hidden' : '';
    mLinks.forEach((a, i) => a.style.transitionDelay = open ? `${250 + i * 55}ms` : '0ms');
    if (open) { header.classList.remove('is-hidden'); setTimeout(() => mLinks[0].focus({ preventScroll: true }), 400); }
  };
  menuBtn.addEventListener('click', () => setMenu(!menu.classList.contains('is-open')));
  $$('#menu a').forEach(a => a.addEventListener('click', () => setMenu(false)));
  addEventListener('keydown', e => { if (e.key === 'Escape' && menu.classList.contains('is-open')) { setMenu(false); menuBtn.focus(); } });
  const showMenuImg = key => $$('.menu__media img').forEach(img => img.classList.toggle('is-on', img.dataset.key === key));
  mLinks.forEach(a => { a.addEventListener('mouseenter', () => showMenuImg(a.dataset.key)); a.addEventListener('focus', () => showMenuImg(a.dataset.key)); });

  /* ---------- софит за курсором на главном экране ---------- */
  const hero = $('#hero');
  if (finePointer && !reduced) hero.addEventListener('mousemove', e => {
    const r = hero.getBoundingClientRect();
    hero.style.setProperty('--mx', `${e.clientX - r.left}px`);
    hero.style.setProperty('--my', `${e.clientY - r.top}px`);
  });

  /* ---------- магнитные кнопки ---------- */
  if (finePointer && !reduced) $$('.magnetic').forEach(b => {
    b.addEventListener('mousemove', e => {
      const r = b.getBoundingClientRect();
      b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .2}px,${(e.clientY - r.top - r.height / 2) * .3}px)`;
    });
    b.addEventListener('mouseleave', () => b.style.transform = '');
  });

  /* ---------- услуги: превью-фото за курсором ---------- */
  const srv = $('#srv'), flt = $('.srv__float'), fltImg = $('img', flt);
  if (srv && finePointer && !reduced) {
    $$('.srv__row', srv).forEach(row => {
      row.addEventListener('mouseenter', () => { fltImg.src = row.dataset.img; flt.classList.add('is-on'); });
      row.addEventListener('mouseleave', () => flt.classList.remove('is-on'));
    });
    srv.addEventListener('mousemove', e => {
      const r = srv.getBoundingClientRect();
      flt.style.left = `${e.clientX - r.left}px`; flt.style.top = `${e.clientY - r.top}px`;
    });
  }

  /* ---------- CTA: фото чуть плывут за курсором ---------- */
  const cta = $('#cta');
  if (cta && finePointer && !reduced) cta.addEventListener('mousemove', e => {
    const r = cta.getBoundingClientRect();
    cta.style.setProperty('--px', (e.clientX - r.left - r.width / 2).toFixed(0));
    cta.style.setProperty('--py', (e.clientY - r.top - r.height / 2).toFixed(0));
  });
  $$('.cta__photos img').forEach(img => img.style.transform = '');

  /* ---------- калькулятор ---------- */
  const C = S.calc;
  let shown = 0;
  const animateSum = (lo, hi) => {
    const el = $('#calcSum');
    if (reduced || !shown) { el.textContent = `${rub(lo)} — ${rub(hi)}`; shown = lo; return; }
    const from = shown, t0 = performance.now(), dur = 450, ratio = hi / lo;
    const step = t => {
      const p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3), v = from + (lo - from) * e;
      el.textContent = `${rub(v)} — ${rub(v * ratio)}`;
      if (p < 1) requestAnimationFrame(step); else shown = lo;
    };
    requestAnimationFrame(step);
  };
  if (C) {
    const chips = (wrap, name, obj, checked) => {
      wrap.innerHTML = Object.entries(obj).map(([k, v]) =>
        `<label class="chip"><input type="radio" name="${name}" value="${k}" ${k === checked ? 'checked' : ''}><span>${esc(v.label)}</span></label>`).join('');
    };
    chips($('#calcFormat'), 'format', C.formats, 'wedding');
    chips($('#calcSeason'), 'season', C.seasons, 'high');
    const drawLevels = () => {
      const f = $('#calcForm').format.value;
      const cur = ($('#calcForm').level || {}).value || 'standard';
      chips($('#calcLevel'), 'level', C.formats[f].levels, cur);
    };
    drawLevels();
    $('#calcExtras').innerHTML = C.extras.map(x =>
      `<label class="check"><input type="checkbox" value="${x.id}" ${x.id === 'dance' ? 'checked' : ''}>${esc(x.label)}<small>+${rub(x.price)}</small></label>`).join('');

    const guests = $('#guests');
    let lastText = '';
    const calc = () => {
      const f = $('#calcForm');
      const fmt = C.formats[f.format.value];
      const lvl = fmt.levels[f.level.value];
      const g = +guests.value;
      const k = C.seasons[f.season.value].k;
      const extras = $$('#calcExtras input:checked').map(i => C.extras.find(x => x.id === i.value));
      const total = (lvl.base + lvl.perGuest * g) * k + extras.reduce((s, x) => s + x.price, 0);
      const lo = total * (1 - C.spread), hi = total * (1 + C.spread);
      $('#guestsOut').textContent = g;
      guests.style.setProperty('--p', ((g - guests.min) / (guests.max - guests.min) * 100) + '%');
      animateSum(lo, hi);
      $('#calcPer').textContent = `≈ ${rub(total / g)} на гостя`;
      lastText = `${fmt.label}, ${lvl.label}, ${g} гостей, ${C.seasons[f.season.value].label.toLowerCase()}` +
        (extras.length ? `, + ${extras.map(x => x.label.toLowerCase()).join(', ')}` : '') + `. Расчёт: ${rub(lo)} — ${rub(hi)}`;
    };
    $('#calcForm').addEventListener('change', e => { if (e.target.name === 'format') drawLevels(); calc(); goal('calc_use'); });
    guests.addEventListener('input', calc);
    calc();
    $('#calcCta').addEventListener('click', () => {
      const form = $('#leadForm');
      form.calc.value = lastText;
      const typeMap = { wedding: 'Свадьба под ключ', event: 'Юбилей / день рождения', corporate: 'Корпоратив' };
      form.type.value = typeMap[$('#calcForm').format.value];
      if (!form.message.value) form.message.value = `Мой расчёт: ${lastText}`;
      goal('calc_cta');
    });
  }

  $$('[data-plan]').forEach(b => b.addEventListener('click', () => {
    const m = { 'Координация': 'Координация свадьбы', 'Под ключ': 'Свадьба под ключ', 'Торжество': 'Юбилей / день рождения' };
    $('#leadForm').type.value = m[b.dataset.plan];
  }));

  /* ---------- истории: веер фото + лайтбокс ---------- */
  const lb = $('#lightbox'), lbImg = $('img', lb), lbCap = $('figcaption', lb);
  let lbList = [], lbI = 0, lbReturn = null;
  const lbShow = i => { lbI = (i + lbList.length) % lbList.length; lbImg.src = lbList[lbI].src; lbImg.alt = lbList[lbI].cap; lbCap.textContent = `${lbList[lbI].cap} · ${lbI + 1}/${lbList.length}`; };
  const lbOpen = (list, i = 0) => { lbReturn = document.activeElement; lbList = list; lb.hidden = false; document.body.style.overflow = 'hidden'; lbShow(i); $('.lightbox__close').focus(); };
  const lbClose = () => { lb.hidden = true; document.body.style.overflow = ''; lbReturn && lbReturn.focus(); };
  $('.lightbox__close').onclick = lbClose;
  $('.lightbox__prev').onclick = () => lbShow(lbI - 1);
  $('.lightbox__next').onclick = () => lbShow(lbI + 1);
  lb.addEventListener('click', e => { if (e.target === lb) lbClose(); });
  addEventListener('keydown', e => {
    if (lb.hidden) return;
    if (e.key === 'Escape') lbClose();
    if (e.key === 'ArrowLeft') lbShow(lbI - 1);
    if (e.key === 'ArrowRight') lbShow(lbI + 1);
  });

  const casesWrap = $('#casesList');
  (S.cases || []).forEach((c, idx) => {
    const has = c.photos > 0;
    const el = document.createElement(has ? 'button' : 'div');
    el.className = 'case reveal';
    if (has) { el.type = 'button'; el.setAttribute('aria-label', `${c.title}: открыть ${c.photos} фото`); }
    const n = Math.min(3, c.photos || 0);
    const stack = has
      ? `<div class="stack">${Array.from({ length: n }, (_, i) => `<img src="assets/img/cases/${esc(c.id)}/${i + 1}.jpg" alt="${i ? '' : esc(c.title)}" loading="lazy">`).join('')}</div>`
      : `<div class="${['ph', 'ph ph--alt', 'ph ph--dark'][idx % 3]}"><span>Фото скоро</span></div>`;
    el.innerHTML = `
      <div class="frame">${stack}${has ? `<span class="case__count">${c.photos} фото</span>` : ''}</div>
      <h3>${esc(c.title)}</h3><p class="case__meta">${esc(c.meta)}</p><p>${esc(c.text)}</p>`;
    if (has) el.addEventListener('click', () =>
      lbOpen(Array.from({ length: c.photos }, (_, i) => ({ src: `assets/img/cases/${c.id}/${i + 1}.jpg`, cap: c.title }))));
    casesWrap.appendChild(el);
  });

  /* ---------- отзывы (только если есть) ---------- */
  const R = S.reviews || [];
  if (R.length) {
    $('#reviews').hidden = false;
    const track = $('#reviewsTrack'), dots = $('#revDots');
    track.innerHTML = R.map(r => `<blockquote class="review"><p>«${esc(r.text)}»</p><footer><strong>${esc(r.author)}</strong><span>${esc(r.meta || '')}</span></footer></blockquote>`).join('');
    let idx = 0, timer;
    R.forEach((_, i) => { const b = document.createElement('button'); b.setAttribute('aria-label', `Отзыв ${i + 1}`); b.onclick = () => go(i); dots.appendChild(b); });
    const go = i => {
      idx = (i + R.length) % R.length;
      track.style.transform = `translateX(-${idx * 100}%)`;
      [...dots.children].forEach((d, j) => d.classList.toggle('is-active', j === idx));
      clearInterval(timer); timer = setInterval(() => go(idx + 1), 7000);
    };
    $('#revPrev').onclick = () => go(idx - 1); $('#revNext').onclick = () => go(idx + 1); go(0);
    if (R.length < 2) $('.reviews__nav').hidden = true;
  }

  /* ---------- календарь дат ---------- */
  const busy = new Set(S.busy || []), few = new Set(S.few || []);
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const [cy, cm] = (S.calendarStart || '').split('-').map(Number);
  const startD = cy ? new Date(cy, cm - 1, 1) : new Date(today.getFullYear(), today.getMonth(), 1);
  let view = startD < today ? new Date(today.getFullYear(), today.getMonth(), 1) : startD;
  const minView = new Date(view);
  const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  let picked = null;
  const drawCal = () => {
    $('#calTitle').textContent = view.toLocaleDateString('ru-RU', { month: 'long', year: 'numeric' }).replace(' г.', '');
    const grid = $('#calGrid'); grid.innerHTML = '';
    const first = (view.getDay() + 6) % 7;
    const days = new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate();
    for (let i = 0; i < first; i++) grid.appendChild(document.createElement('span'));
    for (let d = 1; d <= days; d++) {
      const date = new Date(view.getFullYear(), view.getMonth(), d), key = iso(date);
      const b = document.createElement('button'); b.type = 'button'; b.className = 'day'; b.textContent = d;
      const wd = date.getDay();
      if (wd === 0 || wd === 6 || wd === 5) b.classList.add('day--we');
      if (date < today) b.classList.add('day--past');
      else if (busy.has(key)) { b.classList.add('day--busy'); b.disabled = true; b.title = 'Дата занята'; }
      else if (few.has(key)) { b.classList.add('day--few'); b.title = 'Осталось мало мест'; }
      if (picked === key) b.classList.add('is-picked');
      b.setAttribute('aria-label', date.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' }));
      b.addEventListener('click', () => {
        picked = key; drawCal();
        const f = $('#leadForm');
        f.date.value = date.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' });
        $('#formStatus').textContent = `Дата ${f.date.value} добавлена в заявку ↓`;
        goal('date_pick');
        setTimeout(() => $('#contact').scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' }), 350);
      });
      grid.appendChild(b);
    }
    $('#calPrev').disabled = view <= minView;
    $('#calPrev').style.opacity = view <= minView ? .3 : 1;
  };
  $('#calPrev').onclick = () => { if (view > minView) { view = new Date(view.getFullYear(), view.getMonth() - 1, 1); drawCal(); } };
  $('#calNext').onclick = () => { view = new Date(view.getFullYear(), view.getMonth() + 1, 1); drawCal(); };
  drawCal();

  /* ---------- появление блоков ---------- */
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add('is-in');
    $$('[data-count]', e.target).forEach(countUp);
    io.unobserve(e.target);
  }), { threshold: .12, rootMargin: '0px 0px -40px 0px' });
  $$('.reveal').forEach((el, i) => { el.style.transitionDelay = `${(i % 4) * 90}ms`; io.observe(el); });
  $$('.split').forEach(el => { if (!el.closest('.hero')) io.observe(el); });
  io.observe($('.wordmark'));

  /* ---------- лепестки после заявки ---------- */
  const petals = () => {
    if (reduced) return;
    const cv = $('#confetti'), ctx = cv.getContext('2d');
    const W = cv.width = innerWidth * devicePixelRatio, H = cv.height = innerHeight * devicePixelRatio;
    const cols = ['#C9A46A', '#E8C3BC', '#F6EEE4', '#8A3A45'];
    const ps = Array.from({ length: 90 }, () => ({
      x: W / 2 + (Math.random() - .5) * W * .3, y: H * .75, vx: (Math.random() - .5) * 14 * devicePixelRatio,
      vy: -(8 + Math.random() * 12) * devicePixelRatio, r: (5 + Math.random() * 7) * devicePixelRatio,
      a: Math.random() * 6, va: (Math.random() - .5) * .3, c: cols[Math.random() * cols.length | 0]
    }));
    const t0 = performance.now();
    const frame = t => {
      ctx.clearRect(0, 0, W, H);
      ps.forEach(p => {
        p.vy += .32 * devicePixelRatio; p.vx *= .99; p.x += p.vx; p.y += p.vy; p.a += p.va;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a); ctx.fillStyle = p.c;
        ctx.beginPath(); ctx.ellipse(0, 0, p.r, p.r * .55, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      });
      if (t - t0 < 2600) requestAnimationFrame(frame); else ctx.clearRect(0, 0, W, H);
    };
    requestAnimationFrame(frame);
  };

  /* ---------- форма заявки ---------- */
  const form = $('#leadForm'), status = $('#formStatus');
  let via = 'telegram';
  $$('[data-via]', form).forEach(b => b.addEventListener('click', () => via = b.dataset.via));
  form.addEventListener('submit', async e => {
    e.preventDefault();
    let ok = true;
    $$('[required]', form).forEach(f => {
      const bad = f.type === 'checkbox' ? !f.checked : !f.value.trim();
      (f.closest('.field') || f.closest('.consent')).classList.toggle('is-error', bad);
      if (bad) ok = false;
    });
    if (!ok) { status.textContent = form.consent.checked ? 'Заполните имя, контакт и тип мероприятия.' : 'Отметьте согласие на обработку данных.'; return; }
    const d = Object.fromEntries(new FormData(form));
    const text = ['Здравствуйте, Мария! Заявка с сайта:', `Имя: ${d.name}`, `Контакт: ${d.contact}`,
      d.type && `Мероприятие: ${d.type}`, d.date && `Дата: ${d.date}`, d.message && `Комментарий: ${d.message}`]
      .filter(Boolean).join('\n');
    goal('lead');

    if (S.formEndpoint) {
      try {
        status.textContent = 'Отправляю…';
        const r = await fetch(S.formEndpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ ...d, text }) });
        if (!r.ok) throw 0;
        status.textContent = 'Спасибо! Заявка отправлена, я свяжусь с вами.';
        petals(); form.reset(); return;
      } catch (err) { status.textContent = 'Не получилось отправить — открываю мессенджер.'; }
    }
    navigator.clipboard?.writeText(text).catch(() => {});
    if (via === 'max') {
      status.textContent = S.max ? 'Текст заявки скопирован — вставьте его в чат MAX.' : `Текст заявки скопирован — напишите в MAX на номер ${S.phone}.`;
      if (S.max) window.open(S.max, '_blank');
    } else {
      status.textContent = 'Текст заявки скопирован — вставьте его в чат Telegram.';
      window.open(tgUrl, '_blank');
    }
    petals();
  });

  /* ---------- Яндекс.Метрика (если указан номер) ---------- */
  if (S.metrikaId) {
    (function (m, e, t, r, i, k, a) { m[i] = m[i] || function () { (m[i].a = m[i].a || []).push(arguments); }; m[i].l = 1 * new Date();
      k = e.createElement(t), a = e.getElementsByTagName(t)[0], k.async = 1, k.src = r, a.parentNode.insertBefore(k, a); })
    (window, document, 'script', 'https://mc.yandex.ru/metrika/tag.js', 'ym');
    ym(S.metrikaId, 'init', { clickmap: true, trackLinks: true, accurateTrackBounce: true, webvisor: true });
  }
})();
