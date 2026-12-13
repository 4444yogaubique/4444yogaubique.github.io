// Builds the page from content/site.json (edited through Pages CMS).
(async function () {
  const res = await fetch('content/site.json', { cache: 'no-cache' });
  const site = await res.json();

  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // Pages CMS may store "/images/x.jpg": keep paths relative so the site works under any GitHub Pages URL.
  const src = (p) => esc(String(p || '').replace(/^\/+/, ''));
  const paras = (t) => String(t || '').split(/\n+/).filter(Boolean).map((l) => `<p>${esc(l)}</p>`).join('');
  const slug = (s) => String(s).toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

  const render = {
    hero: (s) => `
      <section class="hero">
        ${s.image ? `<div class="hero-bg" style="background-image:url('${src(s.image)}')"></div>` : ''}
        <div class="wrap hero-inner">
          <h1>${esc(s.title)}</h1>
          ${paras(s.text)}
          ${s.button ? `<a class="btn btn-dark btn-lg" href="#contact">${esc(s.button)}</a>` : ''}
        </div>
      </section>`,

    services: (s) => `
      <section class="services">
        <div class="wrap">
          <h2>${esc(s.title)}</h2>
          <div class="services-grid">
            ${(s.items || []).map((it) => `
              <article class="service">
                ${it.image ? `<img class="round" src="${src(it.image)}" alt="${esc(it.title)}" loading="lazy">` : ''}
                <h3>${esc(it.title)}</h3>
                ${it.subtitle ? `<p class="service-sub">${esc(it.subtitle)}</p>` : ''}
                ${paras(it.text)}
              </article>`).join('')}
          </div>
        </div>
      </section>`,

    gallery: (s) => {
      const imgs = s.images || [];
      return `
      <section class="gallery">
        <div class="wrap">
          <h2>${esc(s.title)}</h2>
          <div class="slider">
            <div class="slides">
              ${imgs.map((im) => `<figure class="slide"><img src="${src(im.image)}" alt="${esc(im.alt)}"></figure>`).join('')}
            </div>
            <div class="slider-nav">
              <button class="prev" aria-label="Previous">&#8249;</button>
              <span class="count">1 / ${imgs.length}</span>
              <button class="next" aria-label="Next">&#8250;</button>
            </div>
          </div>
        </div>
      </section>`;
    },

    banner: (s) => `
      <section class="banner">
        <div class="banner-text">
          <div class="wrap narrow">
            <h2>${esc(s.title)}</h2>
            ${paras(s.text)}
          </div>
        </div>
        ${s.image ? `<div class="wrap narrow"><div class="banner-img"><img src="${src(s.image)}" alt="" loading="lazy"></div></div>` : ''}
      </section>`,

    team: (s) => `
      <section class="team">
        <div class="wrap">
          <h2>${esc(s.title)}</h2>
          <div class="team-grid">
            ${(s.members || []).map((m) => `
              <article class="member">
                ${m.photo ? `<img src="${src(m.photo)}" alt="${esc(m.name)}" loading="lazy">` : ''}
                <h3>${esc(m.name)}</h3>
                ${m.role ? `<p class="role">${esc(m.role)}</p>` : ''}
                ${paras(m.bio)}
              </article>`).join('')}
          </div>
        </div>
      </section>`,

    schedule: (s) => `
      <section class="schedule">
        <div class="wrap narrow">
          <h2>${esc(s.title)}</h2>
          ${paras(s.text)}
          ${s.button ? `<a class="btn btn-grey" href="#contact">${esc(s.button)}</a>` : ''}
        </div>
      </section>`,

    faq: (s) => `
      <section class="faq">
        <div class="wrap narrow">
          <h2>${esc(s.title)}</h2>
          ${(s.items || []).map((q) => `
            <details>
              <summary>${esc(q.question)}</summary>
              <div class="answer">${paras(q.answer)}</div>
            </details>`).join('')}
        </div>
      </section>`,

    text: (s) => `
      <section class="textblock">
        <div class="wrap narrow">
          ${s.title ? `<h2>${esc(s.title)}</h2>` : ''}
          ${s.image ? `<img class="text-img" src="${src(s.image)}" alt="" loading="lazy">` : ''}
          ${paras(s.text)}
        </div>
      </section>`,

    contact: (s) => {
      // Messages go to the "E-mail de contact" set in the back-office (free FormSubmit service),
      // or to a Formspree form if a Formspree code is filled in.
      const action = site.formspree ? `https://formspree.io/f/${esc(site.formspree)}`
        : site.email ? `https://formsubmit.co/${esc(site.email)}` : '';
      return `
      <section class="contact" id="contact">
        <div class="wrap contact-grid">
          <div>
            <h2>${esc(s.title)}</h2>
            ${paras(s.text)}
            ${site.email ? `<p><a href="mailto:${esc(site.email)}">${esc(site.email)}</a></p>` : ''}
            ${s.map ? `<iframe class="map" src="https://www.google.com/maps?q=${encodeURIComponent(s.map)}&output=embed" loading="lazy" title="Map"></iframe>` : ''}
          </div>
          <form class="form" ${action ? `action="${action}" method="POST"` : ''}>
            <input type="hidden" name="_subject" value="Message from the website - ${esc(site.name)}">
            <input type="text" name="_honey" style="display:none" tabindex="-1" autocomplete="off">
            <input type="email" name="email" placeholder="Email address *" required>
            <input type="text" name="name" placeholder="Name *" required>
            <input type="tel" name="phone" placeholder="Phone number">
            <textarea name="message" rows="5" placeholder="Message *" required></textarea>
            <button class="btn btn-dark" type="submit">Contact Us</button>
          </form>
        </div>
      </section>`;
    },
  };

  // Page
  const main = document.getElementById('top');
  const menu = [];
  main.innerHTML = (site.sections || []).map((s) => {
    const fn = render[s.type];
    if (!fn) return '';
    let html = fn(s);
    if (s.menu && s.type !== 'contact') {
      const id = slug(s.menu);
      menu.push({ id, label: s.menu });
      html = html.replace('<section ', `<section id="${id}" `);
    }
    return html;
  }).join('');

  // Header, menu, footer
  document.getElementById('brand').textContent = site.name;
  document.title = site.name;
  document.getElementById('footer-name').textContent = site.name;
  document.getElementById('footer-text').textContent = site.footer || '';
  const nav = document.getElementById('nav');
  nav.innerHTML = menu.map((m) => `<a href="#${m.id}">${esc(m.label)}</a>`).join('') +
    `<a class="btn btn-dark" href="#contact">Contact Us</a>`;
  const burger = document.getElementById('burger');
  burger.addEventListener('click', () => {
    const open = document.body.classList.toggle('menu-open');
    burger.setAttribute('aria-expanded', open);
  });
  nav.addEventListener('click', (e) => { if (e.target.closest('a')) document.body.classList.remove('menu-open'); });

  // Galleries
  document.querySelectorAll('.slider').forEach((slider) => {
    const track = slider.querySelector('.slides');
    const slides = [...track.children];
    const count = slider.querySelector('.count');
    let i = 0;
    // Large screens: slides line up from the left. Small screens: the current slide is centred.
    const wide = () => matchMedia('(min-width: 901px)').matches;
    const pos = (sl) => (wide() ? sl.offsetLeft - 40 : sl.offsetLeft - (track.clientWidth - sl.clientWidth) / 2);
    const show = (n) => {
      i = (n + slides.length) % slides.length;
      count.textContent = `${i + 1} / ${slides.length}`;
      track.scrollTo({ left: pos(slides[i]), behavior: 'smooth' });
    };
    slider.querySelector('.prev').onclick = () => show(i - 1);
    slider.querySelector('.next').onclick = () => show(i + 1);
    // When the visitor swipes by hand, update the counter once the swipe ends.
    let timer;
    track.addEventListener('scroll', () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        const dist = (sl) => Math.abs(pos(sl) - track.scrollLeft);
        const best = slides.reduce((b, sl, k) => (dist(sl) < dist(slides[b]) ? k : b), 0);
        if (best !== i) { i = best; count.textContent = `${i + 1} / ${slides.length}`; }
      }, 150);
    }, { passive: true });
  });

  // No contact email configured yet.
  const form = document.querySelector('.form');
  if (form && !form.getAttribute('action')) {
    form.addEventListener('submit', (e) => { e.preventDefault(); alert('Contact email not configured yet.'); });
  }
})();
