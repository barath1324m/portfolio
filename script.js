(() => {
  'use strict';
  const root = document.documentElement;
  root.classList.add('js');
  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => [...document.querySelectorAll(selector)];
  const themeToggle = $('#theme-toggle');
  const motionToggle = $('#motion-toggle');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let motionPreference = null;
  try { motionPreference = localStorage.getItem('barath-motion'); } catch (_) {}
  const motionEnabled = () => root.dataset.motion === 'on';
  function setMotion(enabled) {
    root.dataset.motion = enabled ? 'on' : 'off';
    motionToggle.setAttribute('aria-pressed', String(!enabled));
    motionToggle.setAttribute('aria-label', enabled ? 'Pause animations' : 'Resume animations');
    motionToggle.title = enabled ? 'Pause animations' : 'Resume animations';
    motionToggle.querySelector('span').textContent = enabled ? 'Ⅱ' : '▶';
    if (!enabled) {
      $$('.reveal').forEach(element => element.classList.add('visible'));
      $('#motion-canvas').getContext('2d')?.clearRect(0,0,$('#motion-canvas').width,$('#motion-canvas').height);
    }
  }
  setMotion(motionPreference === null ? !reducedMotion.matches : motionPreference === 'on');
  motionToggle.addEventListener('click', () => {
    setMotion(!motionEnabled());
    motionPreference = root.dataset.motion;
    try { localStorage.setItem('barath-motion',motionPreference); } catch (_) {}
  });
  reducedMotion.addEventListener?.('change', () => {
    if (motionPreference === null) setMotion(!reducedMotion.matches);
  });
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
  if ('IntersectionObserver' in window) {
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
    const maxScroll = document.documentElement.scrollHeight - innerHeight;
    $('#page-progress').style.transform = 'scaleX(' + (maxScroll > 0 ? Math.min(1, Math.max(0, scrollY/maxScroll)) : 0) + ')';
    const timeline = $('.timeline');
    const timelineRect = timeline.getBoundingClientRect();
    timeline.style.setProperty('--timeline-progress', Math.max(0, Math.min(1, (innerHeight - timelineRect.top - 110) / Math.max(1,timelineRect.height))));
    ticking = false;
  }
  window.addEventListener('scroll', () => { if (!ticking) { requestAnimationFrame(updateNav); ticking = true; } }, { passive: true });
  updateNav();
  window.addEventListener('resize', updateNav, {passive:true});

  // Native scroll-snap slider: arrows, dots, touch swipes and an opt-out autoplay.
  const grid = $('#project-grid');
  const slides = $$('.project-card');
  const dots = $('#slide-dots');
  const previous = $('#slide-prev');
  const next = $('#slide-next');
  const play = $('#slides-play');
  let activeSlide = 0;
  let autoPlay = true;
  let carouselVisible = false;
  let pointerOverSlider = false;
  let carouselTick = false;
  let lastSlideTime = Date.now();
  let filteredSlides = slides.slice();
  const slideLabel = (slide) => slide.querySelector('h3').childNodes[0].textContent.trim();
  const formatSlide = number => String(number).padStart(2,'0');
  function updateSlideState(index, announce = false) {
    activeSlide = Math.min(Math.max(index,0),filteredSlides.length - 1);
    filteredSlides.forEach((slide,i) => slide.classList.toggle('active-slide', i === activeSlide));
    const buttons = [...dots.children];
    buttons.forEach((button,i) => {
      button.classList.toggle('active',i === activeSlide);
      if (i === activeSlide) button.setAttribute('aria-current','true'); else button.removeAttribute('aria-current');
    });
    $('#slide-current').textContent = formatSlide(activeSlide + 1);
    $('#slide-total').textContent = formatSlide(filteredSlides.length);
    previous.disabled = filteredSlides.length < 2;
    next.disabled = filteredSlides.length < 2;
    play.disabled = filteredSlides.length < 2;
    if (announce && filteredSlides[activeSlide]) $('#slide-status').textContent = 'Project ' + (activeSlide+1) + ' of ' + filteredSlides.length + ': ' + slideLabel(filteredSlides[activeSlide]);
  }
  function goToSlide(index, manual = false) {
    if (!filteredSlides.length) return;
    const wrapped = (index + filteredSlides.length) % filteredSlides.length;
    const slide = filteredSlides[wrapped];
    const offset = slide.getBoundingClientRect().left - grid.getBoundingClientRect().left + grid.scrollLeft;
    grid.scrollTo({left:offset,behavior:motionEnabled()?'smooth':'instant'});
    updateSlideState(wrapped,manual);
    lastSlideTime = Date.now();
  }
  function rebuildDots() {
    dots.replaceChildren(...filteredSlides.map((slide,index) => {
      const button = document.createElement('button');
      button.className = 'slide-dot';
      button.setAttribute('aria-label','Show ' + slideLabel(slide));
      button.addEventListener('click',() => goToSlide(index,true));
      return button;
    }));
    updateSlideState(0);
  }
  function setAutoplay(enabled) {
    autoPlay = enabled;
    play.textContent = enabled ? 'Ⅱ' : '▶';
    play.setAttribute('aria-pressed',String(enabled));
    play.setAttribute('aria-label',enabled?'Pause project slideshow':'Play project slideshow');
    play.title = enabled?'Pause project slideshow':'Play project slideshow';
    lastSlideTime = Date.now();
  }
  play.addEventListener('click',() => setAutoplay(!autoPlay));
  previous.addEventListener('click',() => goToSlide(activeSlide-1,true));
  next.addEventListener('click',() => goToSlide(activeSlide+1,true));
  grid.addEventListener('keydown', event => {
    if (event.target !== grid) return;
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault();
      goToSlide(activeSlide + (event.key === 'ArrowRight'?1:-1),true);
    }
  });
  grid.addEventListener('scroll',() => {
    if (carouselTick) return;
    carouselTick = true;
    requestAnimationFrame(() => {
      const trackLeft = grid.getBoundingClientRect().left;
      let closest = 0;
      let distance = Infinity;
      filteredSlides.forEach((slide,index) => {
        const d = Math.abs(slide.getBoundingClientRect().left-trackLeft);
        if (d<distance) {distance=d;closest=index;}
      });
      updateSlideState(closest);
      carouselTick = false;
      lastSlideTime = Date.now();
    });
  },{passive:true});
  $('.project-carousel').addEventListener('pointerenter',() => {pointerOverSlider=true;});
  $('.project-carousel').addEventListener('pointerleave',() => {pointerOverSlider=false;lastSlideTime=Date.now();});
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(entries => {
      carouselVisible=entries[0].isIntersecting;
      lastSlideTime=Date.now();
    },{threshold:.25}).observe($('.project-carousel'));
  } else carouselVisible=true;
  setInterval(() => {
    if (!autoPlay || !motionEnabled() || !carouselVisible || pointerOverSlider || document.hidden || $('#project-dialog').open || $('.project-carousel').contains(document.activeElement) || filteredSlides.length<2) return;
    if (Date.now()-lastSlideTime>6500) goToSlide(activeSlide+1);
  },800);
  $$('.filter').forEach(button => button.addEventListener('click', () => {
    const filter = button.dataset.filter;
    $$('.filter').forEach(item => {
      const selected = item === button;
      item.classList.toggle('active', selected);
      item.setAttribute('aria-pressed', String(selected));
    });
    slides.forEach(card => {
      const show = filter === 'all' || card.dataset.category.split(' ').includes(filter);
      card.hidden = !show;
      card.classList.remove('active-slide');
    });
    filteredSlides = slides.filter(card=>!card.hidden);
    grid.scrollTo({left:0,behavior:'instant'});
    rebuildDots();
    updateSlideState(0,true);
    lastSlideTime=Date.now();
  }));
  rebuildDots();
  setAutoplay(!reducedMotion.matches);

  // Interactive architecture panel.
  const layerData = {
    frontend:{label:'FRONTEND / USER INTERFACE',title:'Responsive by design.',description:'React components, accessible interactions and API-driven interfaces.',icon:'✳'},
    backend:{label:'BACKEND / APPLICATION LOGIC',title:'Engineered to connect.',description:'Java and Spring Boot services, REST endpoints, authentication and WebSocket communication.',icon:'S'},
    database:{label:'DATABASE / PERSISTENCE',title:'Structured, reliable data.',description:'Relational schemas, SQL queries and Spring Data JPA persistence using MySQL and PostgreSQL.',icon:'◉'}
  };
  $$('.flow-node').forEach(button=>button.addEventListener('click',()=>{
    const layer=layerData[button.dataset.layer];
    $$('.flow-node').forEach(node=>{node.classList.toggle('active',node===button);node.setAttribute('aria-pressed',String(node===button));});
    $('#layer-label').textContent=layer.label;
    $('#layer-title').textContent=layer.title;
    $('#layer-description').textContent=layer.description;
    $('#layer-icon').textContent=layer.icon;
    const detail=$('.layer-detail');
    detail.classList.remove('changed');
    requestAnimationFrame(()=>detail.classList.add('changed'));
  }));

  // Pointer-driven lighting and 3-D tilt. Touch users retain the full layout.
  if (matchMedia('(pointer:fine)').matches) {
    $$('[data-glow]').forEach(card=>card.addEventListener('pointermove',e=>{
      if (!motionEnabled()) return;
      const rect=card.getBoundingClientRect();
      card.style.setProperty('--glow-x',((e.clientX-rect.left)/rect.width*100)+'%');
      card.style.setProperty('--glow-y',((e.clientY-rect.top)/rect.height*100)+'%');
    }));
    const visual=$('[data-tilt]');
    visual.addEventListener('pointermove',e=>{
      if (!motionEnabled()) return;
      const rect=visual.getBoundingClientRect();
      const x=(e.clientX-rect.left)/rect.width;
      const y=(e.clientY-rect.top)/rect.height;
      visual.style.setProperty('--tilt-x', ((.5-y)*7)+'deg');
      visual.style.setProperty('--tilt-y', ((x-.5)*8)+'deg');
      visual.style.setProperty('--light-x',(x*100)+'%');
      visual.style.setProperty('--light-y',(y*100)+'%');
    });
    visual.addEventListener('pointerleave',()=>{
      visual.style.setProperty('--tilt-x','0deg');
      visual.style.setProperty('--tilt-y','0deg');
      visual.style.setProperty('--light-x','50%');
      visual.style.setProperty('--light-y','50%');
    });
  }

  // A lightweight animated network canvas, scoped to the hero and suspended offscreen.
  const hero=$('#home');
  const canvas=$('#motion-canvas');
  const ctx=canvas.getContext('2d');
  if (ctx) {
    let width=0,height=0,points=[],mouse={x:-1000,y:-1000},heroVisible=true,lastFrame=0;
    const random=(min,max)=>min+Math.random()*(max-min);
    const resizeCanvas=()=>{
      const rect=hero.getBoundingClientRect();
      width=Math.max(1,rect.width);
      height=Math.max(1,rect.height);
      const density=Math.min(devicePixelRatio||1,1.6);
      canvas.width=Math.round(width*density);
      canvas.height=Math.round(height*density);
      ctx.setTransform(density,0,0,density,0,0);
      const count=Math.max(23,Math.min(64,Math.round(width*height/21000)));
      points=Array.from({length:count},()=>({x:random(0,width),y:random(0,height),vx:random(-.27,.27),vy:random(-.27,.27),size:random(1.1,2.3)}));
    };
    resizeCanvas();
    window.addEventListener('resize',resizeCanvas,{passive:true});
    hero.addEventListener('pointermove',e=>{const rect=hero.getBoundingClientRect();mouse={x:e.clientX-rect.left,y:e.clientY-rect.top};},{passive:true});
    hero.addEventListener('pointerleave',()=>{mouse={x:-1000,y:-1000};});
    if ('IntersectionObserver' in window) new IntersectionObserver(entries=>{heroVisible=entries[0].isIntersecting;},{threshold:0}).observe(hero);
    const animate=time=>{
      requestAnimationFrame(animate);
      if (!motionEnabled()||!heroVisible||document.hidden||time-lastFrame<32) return;
      lastFrame=time;
      ctx.clearRect(0,0,width,height);
      const light=root.dataset.theme==='light';
      const color=light?'45,90,170':'137,177,255';
      const mint=light?'10,120,100':'145,255,211';
      for(let i=0;i<points.length;i++){
        const p=points[i];
        p.x+=p.vx;p.y+=p.vy;
        if (p.x<0||p.x>width) p.vx*=-1;if(p.y<0||p.y>height) p.vy*=-1;
        ctx.fillStyle='rgba('+color+',.62)';
        ctx.beginPath();ctx.arc(p.x,p.y,p.size,0,Math.PI*2);ctx.fill();
        for(let j=i+1;j<points.length;j++){
          const q=points[j];const dist=Math.hypot(p.x-q.x,p.y-q.y);
          if(dist<145){ctx.strokeStyle='rgba('+color+','+((1-dist/145)*.23)+')';ctx.lineWidth=.65;ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(q.x,q.y);ctx.stroke();}
        }
        const md=Math.hypot(p.x-mouse.x,p.y-mouse.y);
        if(md<180){ctx.strokeStyle='rgba('+mint+','+((1-md/180)*.65)+')';ctx.lineWidth=.9;ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(mouse.x,mouse.y);ctx.stroke();}
      }
    };
    requestAnimationFrame(animate);
  }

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
    krik: {
      title: 'Krikbuzz Live',
      description: 'A full-stack cricket match centre combining live and historical score information, animated match replays and interactive fan experiences.',
      features: ['Live and historical cricket scores, fixtures and full scorecards','WebSocket-driven delivery replay and live competition simulator','Match-specific fan chat, predictions and rankings','AI-powered match questions and commentary integration, with factual fallback modes'],
      tags: ['Java 21','Spring Boot','React + Vite','WebSocket','MySQL','Docker','AI integration'],
      links: [['Visit live website','https://krikbuzz-live-six.vercel.app/']]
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
