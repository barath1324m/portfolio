(() => {
  'use strict';
  const root = document.documentElement;
  root.classList.add('js');
  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => [...document.querySelectorAll(selector)];
  const themeToggle = $('#theme-toggle');
  function applyTheme(theme) {
    root.dataset.theme = theme;
    themeToggle.setAttribute('aria-label', theme === 'light' ? 'Switch to dark theme' : 'Switch to light theme');
    themeToggle.querySelector('span').textContent = theme === 'light' ? '☾' : '☼';
    document.querySelector('meta[name="theme-color"]').content = theme === 'light' ? '#f4f7fb' : '#090c13';
  }
  let theme = 'dark';
  try { theme = localStorage.getItem('barath-theme') === 'light' ? 'light' : 'dark'; } catch (_) {}
  applyTheme(theme);
  themeToggle.addEventListener('click', () => {
    theme = theme === 'dark' ? 'light' : 'dark';
    applyTheme(theme);
    try { localStorage.setItem('barath-theme', theme); } catch (_) {}
  });
  const nav = $('#nav');
  const menu = $('#menu-toggle');
  function setMenu(open) {
    nav.classList.toggle('show', open);
    menu.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  }
  menu.addEventListener('click', () => setMenu(!nav.classList.contains('show')));
  $$('#nav a').forEach(link => link.addEventListener('click', () => setMenu(false)));
  document.addEventListener('keydown', event => { if (event.key === 'Escape' && nav.classList.contains('show')) { setMenu(false); menu.focus(); } });
  window.addEventListener('resize', () => { if (window.innerWidth > 780) setMenu(false); });
  // Scroll reveal and active navigation. Content remains visible without JavaScript.
  if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    root.classList.add('reveal-ready');
    const revealObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => { if (entry.isIntersecting) { entry.target.classList.add('visible'); revealObserver.unobserve(entry.target); } });
    }, { threshold: 0.08 });
    $$('.reveal').forEach(el => revealObserver.observe(el));
  }
  let ticking = false;
  function updateNav() {
    const sections = ['about','projects','skills','experience'].map(id => document.getElementById(id));
    let current = '';
    for (const section of sections) if (section.getBoundingClientRect().top <= 140) current = section.id;
    if ($('#contact').getBoundingClientRect().top <= 140) current = '';
    $$('#nav a').forEach(link => {
      const active = link.hash === '#' + current;
      link.classList.toggle('active', active);
      if (active) link.setAttribute('aria-current', 'location'); else link.removeAttribute('aria-current');
    });
    ticking = false;
  }
  window.addEventListener('scroll', () => { if (!ticking) { requestAnimationFrame(updateNav); ticking = true; } }, { passive: true });
  updateNav();
  $$('.filter').forEach(button => button.addEventListener('click', () => {
    const filter = button.dataset.filter;
    $$('.filter').forEach(item => {
      const selected = item === button;
      item.classList.toggle('active', selected);
      item.setAttribute('aria-pressed', String(selected));
    });
    $$('.project-card').forEach(card => {
      const show = filter === 'all' || card.dataset.category.split(' ').includes(filter);
      card.hidden = !show;
      if (show) card.classList.add('visible');
    });
  }));

  const projectData = {
    medi: {
      title: 'MediVault',
      description: 'A full-stack personal medical history tracker built to help patients organize visits, diagnoses, doctors and prescribed medications in one place.',
      features: ['Health dashboard with visit and prescription summaries', 'Add, edit and archive medical visits with multiple prescriptions', 'Search, sort and print medical history records', 'JWT authentication, BCrypt password hashing and user-specific record isolation'],
      tags: ['Java 21','Spring Boot','Spring Security','React + Vite','MySQL','JPA / Hibernate','JWT'],
      links: [['View source code','https://github.com/barath1324m/MediVault']]
    },
    mk: {
      title: 'MK Training Center',
      description: 'An institute website and backend that connect course discovery to practical student registration and administration.',
      features: ['Responsive course and institute information pages', 'Student registration forms connected to REST APIs', 'Admin dashboard for student record management', 'Frontend and backend maintained in separate repositories'],
      tags: ['HTML','CSS','JavaScript','Spring Boot','PostgreSQL','REST API','Netlify','Render'],
      links: [['Visit live website','https://mktrainingcenter.netlify.app/'],['Frontend source','https://github.com/barath1324m/mk-training-center'],['Backend source','https://github.com/barath1324m/mk-training-center-backend']]
    },
    crud: {
      title: 'Student CRUD API',
      description: 'A student management backend demonstrating the fundamentals of Java REST API development and persistence.',
      features: ['Create, retrieve and delete student records','Spring Boot controller and entity components','Spring Data repository abstraction','Maven-based Java project structure'],
      tags: ['Java','Spring Boot','Spring Data JPA','REST API','Maven'],
      links: [['View source code','https://github.com/barath1324m/Crud_operation']]
    },
    luxe: {
      title: 'LuxeVibe',
      description: 'A modern e-commerce frontend designed around product discovery and responsive shopping experiences.',
      features: ['Product listing and product details','Category, rating and sorting filters','Cart interactions and buy-now flow','Responsive layouts for desktop and mobile'],
      tags: ['React','HTML','CSS','JavaScript','Netlify'],
      links: [['Visit live website','https://luxevibe1.netlify.app/'],['View source code','https://github.com/barath1324m/ZakApps']]
    }
  };
  const dialog = $('#project-dialog');
  let lastTrigger = null;
  $$('.details-button').forEach(button => button.addEventListener('click', () => {
    const project = projectData[button.dataset.project];
    if (!project) return;
    lastTrigger = button;
    $('#dialog-title').textContent = project.title;
    $('#dialog-description').textContent = project.description;
    $('#dialog-features').replaceChildren(...project.features.map(feature => { const li = document.createElement('li'); li.textContent = feature; return li; }));
    $('#dialog-tags').replaceChildren(...project.tags.map(tag => { const span = document.createElement('span'); span.textContent = tag; return span; }));
    $('#dialog-links').replaceChildren(...project.links.map(([label, url], index) => {
      const a = document.createElement('a');
      a.textContent = label + ' ↗'; a.href = url; a.target = '_blank'; a.rel = 'noopener noreferrer';
      a.className = 'button ' + (index === 0 ? 'primary' : 'secondary'); return a;
    }));
    dialog.showModal();
    document.body.style.overflow = 'hidden';
    $('#dialog-close').focus();
  }));
  $('#dialog-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', e => {
    const rect = dialog.getBoundingClientRect();
    if (e.target === dialog && (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom)) dialog.close();
  });
  dialog.addEventListener('close', () => { document.body.style.overflow = ''; if (lastTrigger) lastTrigger.focus(); });
  $('#copy-email').addEventListener('click', async () => {
    const email = 'barath1324m@gmail.com';
    try { await navigator.clipboard.writeText(email); $('#copy-status').textContent = 'Email copied to clipboard.'; }
    catch (_) {
      const input = document.createElement('textarea');
      input.value = email; input.style.position = 'fixed'; input.style.opacity = '0'; document.body.appendChild(input);
      input.select(); let success = false;
      try { success = document.execCommand('copy'); } catch (_) {}
      input.remove();
      $('#copy-status').textContent = success ? 'Email copied to clipboard.' : 'Please copy: ' + email;
    }
  });
  $('#year').textContent = new Date().getFullYear();
})();
