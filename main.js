(() => {
  'use strict';
  document.documentElement.classList.add('js');
  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => [...root.querySelectorAll(s)];
  const config = window.SITE_CONFIG || {};
  const validLink = value => {
    if (typeof value !== 'string' || !value.trim() || /^\s*\/\//.test(value)) return false;
    try { return ['http:', 'https:', 'file:'].includes(new URL(value, document.baseURI).protocol); }
    catch { return false; }
  };
  $$('[data-config]').forEach(element => {
    if (typeof config[element.dataset.config] === 'string') element.textContent = config[element.dataset.config];
  });
  if (config.name && config.subtitle) document.title = `${config.name} · ${config.subtitle}`;
  const setMeta = (selector, value) => { const el = $(selector); if (el && value) el.content = value; };
  setMeta('meta[name="description"]', config.description);
  setMeta('meta[property="og:title"]', `${config.name}: ${config.subtitle}`);
  setMeta('meta[property="og:description"]', config.description);
  const brand = $('.brand');
  if (brand) brand.setAttribute('aria-label', `${config.shortName || config.name} home`);
  if (config.venue && $('#venue')) { $('#venue').textContent = config.venue; $('#venue').hidden = false; }
  const links = config.links || {};
  $$('[data-link]').forEach(element => {
    const value = links[element.dataset.link];
    if (validLink(value)) {
      element.href = value; element.hidden = false;
      if (/^https?:/i.test(value)) { element.target = '_blank'; element.rel = 'noopener noreferrer'; }
    } else element.hidden = true;
  });
  const authors = (config.authors || []).filter(author => author.name);
  if ($('#authors') && authors.length) {
    $('#authors').replaceChildren();
    authors.forEach(author => {
      const el = document.createElement(validLink(author.url) ? 'a' : 'span'); el.textContent = author.name;
      if (validLink(author.url)) { el.href = author.url; el.target = '_blank'; el.rel = 'noopener noreferrer'; }
      const labels = [...(author.affiliations || []), ...(author.equalContribution ? ['*'] : []), ...(author.corresponding ? ['†'] : [])];
      if (labels.length) { const sup = document.createElement('sup'); sup.textContent = labels.join(','); el.append(sup); }
      $('#authors').append(el);
    });
    $('#authors').hidden = false;
  }
  const affiliations = (config.affiliations || []).filter(item => item.name);
  if ($('#affiliations') && affiliations.length) {
    $('#affiliations').replaceChildren();
    affiliations.forEach(item => {
      const el = document.createElement('span');
      if (item.id) { const sup = document.createElement('sup'); sup.textContent = `${item.id} `; el.append(sup); }
      el.append(document.createTextNode(item.name)); $('#affiliations').append(el);
    });
    $('#affiliations').hidden = false;
  }
  const notes = [];
  if (authors.some(a => a.equalContribution)) notes.push('* Equal contribution');
  if (authors.some(a => a.corresponding)) notes.push('† Corresponding author');
  if ($('#author-note')) { $('#author-note').textContent = notes.join(' · '); $('#author-note').hidden = !notes.length; }
  if (config.contact && $('#contact')) { $('#contact').href = `mailto:${config.contact}`; $('#contact').hidden = false; }
  if (config.siteUrl && /^https?:\/\//i.test(config.siteUrl)) {
    const url = new URL(config.siteUrl); if (!url.pathname.endsWith('/')) url.pathname += '/';
    let canonical = $('link[rel="canonical"]');
    if (!canonical) { canonical = document.createElement('link'); canonical.rel = 'canonical'; document.head.append(canonical); }
    canonical.href = url.href;
    const ogImage = $('meta[property="og:image"]'); if (ogImage) ogImage.content = new URL(ogImage.getAttribute('content'), url).href;
    setMeta('meta[property="og:url"]', url.href);
  }
  const menu = $('.menu-toggle'), navigation = $('#navigation');
  const closeMenu = () => { navigation?.classList.remove('is-open'); menu?.setAttribute('aria-expanded', 'false'); menu?.setAttribute('aria-label', 'Open navigation'); };
  menu?.addEventListener('click', () => {
    const open = menu.getAttribute('aria-expanded') !== 'true';
    menu.setAttribute('aria-expanded', String(open)); menu.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
    navigation?.classList.toggle('is-open', open);
  });
  $$('#navigation a').forEach(link => link.addEventListener('click', closeMenu));
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu?.getAttribute('aria-expanded') === 'true') { closeMenu(); menu.focus(); }
  });
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      const visible = entries.filter(e => e.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (!visible) return;
      $$('#navigation a').forEach(link => {
        const active = link.hash === `#${visible.target.id}`; link.classList.toggle('active', active);
        if (active) link.setAttribute('aria-current', 'location'); else link.removeAttribute('aria-current');
      });
    }, { rootMargin: '-5% 0px -55% 0px', threshold: [0, 0.1, 0.5] });
    $$('section[id]').forEach(section => observer.observe(section));
  }
  const reel = $('#main-video'), reelButton = $('#reel-play');
  if (reel && reelButton) {
    reelButton.hidden = false;
    reelButton.addEventListener('click', async () => {
      try { await reel.play(); } catch { reelButton.hidden = true; reel.focus(); }
    });
    reel.addEventListener('play', () => { reelButton.hidden = true; });
    reel.addEventListener('ended', () => { reelButton.hidden = false; });
    reel.addEventListener('error', () => { reelButton.hidden = true; });
  }
  const players = [];
  $$('[data-player-group]').forEach(container => {
    const name = container.dataset.playerGroup, videos = $$('video', container);
    const toolbar = $(`[data-controls="${name}"]`); if (!toolbar || !videos.length) return;
    const button = $('[data-action="play"]', toolbar), slider = $('input', toolbar), time = $('.time', toolbar);
    const status = $(`[data-status="${name}"]`), master = videos[0];
    const title = container.closest('.game-row')?.querySelector('h3')?.textContent || 'video';
    const group = { playing: false, revision: 0, fraction: 0, hasSeek: false };
    const label = () => {
      $('span', button).textContent = group.playing ? 'Pause comparison' : 'Play comparison';
      button.setAttribute('aria-pressed', String(group.playing));
      button.setAttribute('aria-label', `${group.playing ? 'Pause' : 'Play'} ${title} comparison`);
    };
    const progress = fraction => {
      slider.value = Math.round(fraction * 1000); time.textContent = `${Math.round(fraction * 100)}%`;
      slider.setAttribute('aria-valuetext', `${Math.round(fraction * 100)} percent`);
    };
    group.pause = () => { group.revision++; group.playing = false; videos.forEach(v => v.pause()); label(); };
    const seek = fraction => {
      group.fraction = Math.max(0, Math.min(1, fraction)); group.hasSeek = true; progress(group.fraction);
      videos.forEach(video => {
        if (Number.isFinite(video.duration) && video.duration > 0) video.currentTime = group.fraction * video.duration;
        else if (video.readyState === 0) video.load();
      });
    };
    button.addEventListener('click', async () => {
      if (group.playing) { group.pause(); return; }
      if (master.ended || (master.duration && master.currentTime >= master.duration - .05)) seek(0);
      const revision = ++group.revision; group.playing = true; label();
      const results = await Promise.allSettled(videos.map(v => v.play()));
      if (revision !== group.revision) { if (!group.playing) videos.forEach(v => v.pause()); return; }
      if (results.some(r => r.status === 'rejected')) {
        group.pause(); if (status) status.textContent = 'Unable to start all videos. Try again or use the individual controls.';
      } else if (status) status.textContent = '';
    });
    $('[data-action="reset"]', toolbar)?.addEventListener('click', () => { group.pause(); seek(0); if (status) status.textContent = ''; });
    slider.addEventListener('input', () => seek(Number(slider.value) / 1000));
    videos.forEach(video => {
      video.addEventListener('loadedmetadata', () => { if (group.hasSeek && Number.isFinite(video.duration)) video.currentTime = group.fraction * video.duration; });
      video.addEventListener('error', () => { group.pause(); if (status) status.textContent = 'Video unavailable. Please reload the page.'; });
    });
    master.addEventListener('timeupdate', () => {
      if (!Number.isFinite(master.duration) || !master.duration || master.seeking) return;
      const fraction = master.currentTime / master.duration; progress(fraction);
      if (group.playing) videos.slice(1).forEach(video => {
        if (video.readyState >= 2 && Number.isFinite(video.duration) && Math.abs(video.currentTime / video.duration - fraction) > .035) video.currentTime = fraction * video.duration;
      });
    });
    master.addEventListener('pause', () => { if (group.playing && !master.seeking) group.pause(); });
    master.addEventListener('ended', () => { group.pause(); progress(1); });
    label(); progress(0); players.push(group);
  });
  const dialog = $('#figure-dialog'), zoom = $('#figure-zoom');
  if (dialog) {
    const scroll = $('.dialog-scroll', dialog); let previousOverflow = '';
    $$('[data-lightbox]').forEach(button => button.addEventListener('click', () => {
      $('#figure-image').src = button.dataset.lightbox; $('#figure-image').alt = $('img', button)?.alt || button.dataset.title || 'Research figure';
      $('#figure-title').textContent = button.dataset.title || 'Figure';
      scroll.classList.remove('zoomed'); zoom.textContent = 'Zoom in'; zoom.setAttribute('aria-pressed', 'false');
      if (!dialog.showModal) { window.open(button.dataset.lightbox, '_blank', 'noopener'); return; }
      previousOverflow = document.body.style.overflow; dialog.showModal(); document.body.style.overflow = 'hidden'; scroll.scrollTo(0, 0);
    }));
    zoom?.addEventListener('click', () => {
      const zoomed = scroll.classList.toggle('zoomed'); zoom.textContent = zoomed ? 'Fit to window' : 'Zoom in'; zoom.setAttribute('aria-pressed', String(zoomed));
    });
    $('#figure-close')?.addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
    dialog.addEventListener('close', () => { document.body.style.overflow = previousOverflow; });
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) { players.forEach(group => group.pause()); $$('video').forEach(video => video.pause()); } });
})();
