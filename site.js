'use strict';

const toggle = document.querySelector('#toggle');
const nav = document.querySelector('#nav');
const links = [...nav.querySelectorAll('a')];
const sections = links.map(link => document.querySelector(link.hash));
const menuOpen = () => toggle.getAttribute('aria-expanded') === 'true';
function setMenu(open) {
  toggle.setAttribute('aria-expanded', open);
}

toggle.addEventListener('click', () => setMenu(!menuOpen()));
document.addEventListener('click', event => {
  if (menuOpen() && !toggle.contains(event.target)) setMenu(false);
});
document.addEventListener('focusin', event => {
  if (!event.target.closest('.bar')) setMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menuOpen()) {
    setMenu(false);
    toggle.focus();
  }
});

const contact = document.querySelector('#contact');
let active = 0;
function updateNav() {
  const line = Math.min(innerHeight * 0.35, 260);
  const atEnd = contact.getBoundingClientRect().top < line ||
    Math.ceil(scrollY + innerHeight) >= document.documentElement.scrollHeight;
  const index = atEnd ? -1 : sections.findLastIndex(section => section.getBoundingClientRect().top <= line);
  if (active === index) return;
  links[active]?.removeAttribute('aria-current');
  links[index]?.setAttribute('aria-current', 'location');
  active = index;
}
window.addEventListener('scroll', updateNav, { passive: true });
window.addEventListener('resize', updateNav);
updateNav();

function selectButton(selected) {
  for (const button of selected.parentElement.querySelectorAll('button')) {
    button.setAttribute('aria-pressed', button === selected);
  }
}

const filters = document.querySelector('.filters');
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

const dialog = document.querySelector('dialog');
const content = dialog.querySelector('#content');
document.querySelectorAll('.open').forEach(button => {
  const project = button.closest('.project') || document.getElementById(button.dataset.project);
  const title = project.querySelector('h3').textContent;
  button.setAttribute('aria-label', 'View case study for ' + title);
  button.addEventListener('click', () => {
    dialog.querySelector('h2').textContent = title;
    content.replaceChildren(project.querySelector('.tags').cloneNode(true),
      project.querySelector('template').content.cloneNode(true));
    dialog.showModal();
    dialog.scrollTop = 0;
  });
});
dialog.querySelector('.dialog-bar button').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', event => {
  if (event.target === dialog) dialog.close();
  const choice = event.target.closest('[data-image]');
  if (!choice) return;
  selectButton(choice);
  const image = content.querySelector('.gallery img');
  image.alt = 'Merchora ' + choice.textContent + ', open full size';
  image.parentElement.href = image.src = 'assets/' + choice.dataset.image + '.webp';
});

// Leave the original values in place for reduced motion and without JavaScript.
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
if ('IntersectionObserver' in window && !reducedMotion.matches) {
  const reveals = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('enter');
      reveals.unobserve(entry.target);
    }
  });
  document.querySelectorAll('.heading, .project, .timeline article, .skills article, .about > div, .contact')
    .forEach(element => reveals.observe(element));

  const metrics = document.querySelector('#impact');
  const counters = [...metrics.querySelectorAll('strong')].map(element => {
    const label = element.textContent;
    return { element, label, goal: Number(label.match(/\d+/)[0]) };
  });
  let frame;
  function finishCount() {
    cancelAnimationFrame(frame);
    metrics.classList.remove('counting');
    for (const { element, label } of counters) element.textContent = label;
  }

  function countUp() {
    const start = performance.now();
    metrics.classList.add('counting');
    function tick(now) {
      const progress = Math.max(0, (now - start) / 1400);
      if (progress >= 1 || reducedMotion.matches) return finishCount();
      const eased = 1 - (1 - progress) ** 2;
      for (const { element, label, goal } of counters) {
        const next = label.replace(/\d+/, Math.round(goal * eased));
        if (next !== element.textContent) element.textContent = next;
      }
      frame = requestAnimationFrame(tick);
    }
    tick(start);
  }

  // Re-arm only after the whole strip leaves the viewport.
  let counted = false;
  const highlights = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting && counted) {
      finishCount();
      counted = false;
    } else if (entry.intersectionRatio >= .45 && !counted && !reducedMotion.matches) {
      counted = true;
      countUp();
    }
  }, { threshold: [0, .45] });
  // On tall screens the strip is already visible before the first scroll.
  if (scrollY > 0) highlights.observe(metrics);
  else window.addEventListener('scroll', () => highlights.observe(metrics), { once: true, passive: true });
}
