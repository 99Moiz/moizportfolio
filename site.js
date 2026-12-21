'use strict';

const toggle = document.querySelector('#toggle');
const expanded = () => toggle.getAttribute('aria-expanded') === 'true';
const setMenu = open => toggle.setAttribute('aria-expanded', open);
toggle.addEventListener('click', () => setMenu(!expanded()));
document.addEventListener('click', event => {
  if (expanded() && !toggle.contains(event.target)) setMenu(false);
});
document.addEventListener('focusin', event => {
  if (expanded() && !event.target.closest('.bar')) setMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && expanded()) {
    setMenu(false);
    toggle.focus();
  }
});

const time = document.querySelector('#local-time');
if (time) {
  const clock = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Karachi', hour: '2-digit', minute: '2-digit'
  });
  const updateTime = () => { time.textContent = clock.format(new Date()) + ' PKT'; };
  updateTime();
  setInterval(updateTime, 30000);
}

function selectButton(selected) {
  for (const button of selected.parentElement.querySelectorAll('button')) {
    button.setAttribute('aria-pressed', button === selected);
  }
}

const filters = document.querySelector('.filters');
if (filters) {
  filters.hidden = false;
  filters.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    selectButton(button);
    const filter = button.dataset.filter;
    for (const card of document.querySelectorAll('.project')) {
      card.hidden = filter !== 'all' && !card.dataset.category.split(' ').includes(filter);
    }
  });
  window.addEventListener('hashchange', () => {
    if (document.getElementById(location.hash.slice(1))?.matches('.project[hidden]')) {
      filters.querySelector('[data-filter="all"]').click();
    }
  });
}

const gallery = document.querySelector('.gallery');
gallery?.addEventListener('click', event => {
  const choice = event.target.closest('[data-image]');
  if (!choice) return;
  selectButton(choice);
  const image = gallery.querySelector('img');
  image.alt = 'Merchora ' + choice.textContent + ', open full size';
  image.parentElement.href = image.src = '../assets/' + choice.dataset.image + '.webp';
});

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
if ('IntersectionObserver' in window) {
  const navLinks = [...document.querySelectorAll('nav a')];
  if (filters) {
    const visible = new Set();
    const currentSection = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) visible.add(entry.target.id);
        else visible.delete(entry.target.id);
      }
      const current = visible.has('impact') || visible.has('footer')
        ? null : navLinks.find(link => visible.has(link.hash.slice(1)));
      for (const link of navLinks) {
        if (link === current) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      }
    }, { rootMargin: '-110px 0px 0px 0px' });
    currentSection.observe(document.querySelector('#impact'));
    currentSection.observe(document.querySelector('footer'));
    navLinks.forEach(link => currentSection.observe(document.querySelector(link.hash)));
  } else {
    navLinks[0].setAttribute('aria-current', 'location');
  }

  if (!reducedMotion.matches && !CSS.supports('animation-timeline: view()')) {
    const reveals = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('enter');
        reveals.unobserve(entry.target);
      }
    });
    document.querySelectorAll('.heading,.project,.timeline article,.skills article,.about>div,#contact .wrap,.story h2')
      .forEach(element => reveals.observe(element));
  }
  const metrics = document.querySelector('#impact');
  if (metrics && !reducedMotion.matches) observeCounters(metrics);
}

function observeCounters(metrics) {
  const counters = [...metrics.querySelectorAll('strong')].map(element => {
    const label = element.textContent;
    return { element, label, goal: Number(label.match(/\d+/)[0]) };
  });
  let frame;
  function finish() {
    cancelAnimationFrame(frame);
    for (const { element, label } of counters) {
      element.textContent = label;
      element.style.removeProperty('min-width');
    }
  }

  function countUp() {
    const widths = counters.map(({ element }) => element.getBoundingClientRect().width);
    counters.forEach(({ element }, index) => element.style.minWidth = widths[index] + 'px');
    const start = performance.now();
    function tick(now) {
      const progress = Math.max(0, (now - start) / 1400);
      if (progress >= 1 || reducedMotion.matches) return finish();
      const eased = 1 - (1 - progress) ** 2;
      for (const { element, label, goal } of counters) {
        const next = label.replace(/\d+/, Math.round(goal * eased));
        if (next !== element.textContent) element.textContent = next;
      }
      frame = requestAnimationFrame(tick);
    }
    tick(start);
  }

  let counted = false;
  const highlights = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting && counted) {
        finish();
        counted = false;
      } else if (entry.intersectionRatio >= .45 && !counted && !reducedMotion.matches) {
        counted = true;
        countUp();
      }
    }
  }, { threshold: [0, .45] });
  if (scrollY > 0) highlights.observe(metrics);
  else window.addEventListener('scroll', () => highlights.observe(metrics), { once: true, passive: true });
}
