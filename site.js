// Site-wide "Updated" date. Change it here; every [data-updated] element picks it up.
const SITE_UPDATED = '12.11.26';
document.querySelectorAll('[data-updated]').forEach((el) => { el.textContent = SITE_UPDATED; });

const navigation = document.querySelector('.site-nav');
const hero = document.querySelector('.hero');

if (navigation && hero) {
  function updateNavigation() {
    const shouldStick = window.scrollY >= hero.offsetHeight - navigation.offsetHeight;
    navigation.classList.toggle('is-stuck', shouldStick);
  }

  window.addEventListener('scroll', updateNavigation, { passive: true });
  window.addEventListener('resize', updateNavigation);
  updateNavigation();
}

// A post's anchor is its id, or else its "Dev log NNN" label slugged (Dev log 004 -> dev-log-004).
const blogSlug = (text) => text.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const blogList = document.querySelector('[data-blog-source]');
if (blogList) {
  const postCardClasses = ['post-card--featured', 'post-card--blue', 'post-card--pink'];

  function showBlogLoadError(message) {
    const status = document.createElement('p');
    status.className = 'post-grid__status';
    status.textContent = message;
    blogList.replaceChildren(status);
    blogList.setAttribute('aria-busy', 'false');
  }

  async function loadLatestBlogPosts() {
    try {
      const response = await fetch(blogList.dataset.blogSource);
      if (!response.ok) {
        throw new Error(`Blog request failed with status ${response.status}.`);
      }

      const blogDocument = new DOMParser().parseFromString(await response.text(), 'text/html');
      const entries = [...blogDocument.querySelectorAll('.blog-entries > .blog-entry')].slice(0, 3);
      if (entries.length === 0) {
        throw new Error('No blog entries were found.');
      }

      const cards = entries.map((entry, index) => {
        const summary = entry.querySelector('summary');
        const metadata = summary?.querySelectorAll('.blog-entry__meta span');
        const titleElement = summary?.querySelector('.blog-entry__row h2');
        const title = titleElement?.textContent.trim();
        const excerpt = summary?.querySelector('p')?.textContent.trim();
        const log = metadata?.[0]?.textContent.trim();
        const date = metadata?.[1]?.textContent.trim();
        if (!titleElement || !title || !excerpt || !log || !date) {
          throw new Error(`A blog entry is missing its title, excerpt, or metadata.`);
        }

        const card = document.createElement('a');
        card.className = `post-card ${postCardClasses[index % postCardClasses.length]}`;
        card.href = `${blogList.dataset.blogSource}#${entry.id || blogSlug(log)}`;
        card.setAttribute('aria-label', `Read ${title}`);

        const meta = document.createElement('div');
        meta.className = 'post-card__meta';
        for (const value of [log, date]) {
          const item = document.createElement('span');
          item.textContent = value;
          meta.append(item);
        }

        const heading = document.createElement('h3');
        for (const child of titleElement.childNodes) {
          if (child.nodeType === Node.ELEMENT_NODE && child.classList.contains('blog-entry__strikethrough')) {
            const strikethrough = document.createElement('span');
            strikethrough.className = 'blog-entry__strikethrough';
            strikethrough.textContent = child.textContent;
            heading.append(strikethrough);
          } else {
            heading.append(child.textContent ?? '');
          }
        }

        const description = document.createElement('p');
        description.textContent = excerpt;

        const arrow = document.createElement('span');
        arrow.className = 'post-card__arrow arrow arrow--ne';
        arrow.setAttribute('aria-hidden', 'true');

        card.append(meta, heading, description, arrow);
        return card;
      });

      blogList.replaceChildren(...cards);
      blogList.setAttribute('aria-busy', 'false');
    } catch (error) {
      console.error('Unable to load the latest blog posts:', error);
      showBlogLoadError('Latest dev posts could not be loaded. Please use “All dev posts” to read the blog.');
    }
  }

  loadLatestBlogPosts();
}

// Blog page: give every post an anchor and open the one named in the URL hash (homepage cards link here).
// Blog page: only one post open at a time. Closing an earlier post shifts the page, so keep the opened post where it was on screen.
document.querySelectorAll('.blog-entries > .blog-entry').forEach((entry) => {
  entry.addEventListener('toggle', () => {
    if (!entry.open) return;
    const before = entry.getBoundingClientRect().top;
    document.querySelectorAll('.blog-entries > .blog-entry[open]').forEach((other) => {
      if (other !== entry) other.open = false;
    });
    const shift = entry.getBoundingClientRect().top - before;
    if (shift) window.scrollBy(0, shift);
  });
});

// Blog page: every post gets a "MOOD:" row with the real Spotify player at the top of its expanded text. The song is the
// post's data-mood (a Spotify track link or id); a post without one gets DEFAULT_MOOD. The iframe only exists while the
// post is open, so closed posts load nothing and collapsing one stops its music.
const DEFAULT_MOOD = '4uLU6hMCjMI75M1A2tKUQC'; // Rick Astley, "Never Gonna Give You Up"
function spotifyTrackId(value) {
  const match = String(value).match(/(?:track[/:])?([A-Za-z0-9]{22})/);
  return match ? match[1] : null;
}
// Posts open with a right-floated GIF. Above phone width the row goes after it, so the GIF's top edge lines up with the
// player's; on phones (the site's 720px breakpoint) the row goes first at full width, since beside the GIF it's too narrow.
const moodPhone = matchMedia('(max-width: 720px)');
function placeMood(row) {
  const content = row._content;
  const lead = [...content.children].find((child) => child !== row);
  if (!moodPhone.matches && lead && getComputedStyle(lead).float !== 'none') {
    if (lead.nextElementSibling !== row) lead.after(row);
  } else if (content.firstElementChild !== row) content.prepend(row);
}
moodPhone.addEventListener('change', () => document.querySelectorAll('.blog-entry__mood').forEach(placeMood));
document.querySelectorAll('.blog-entries > .blog-entry').forEach((entry) => {
  const addMood = () => {
    const id = spotifyTrackId(entry.dataset.mood || DEFAULT_MOOD);
    const content = entry.querySelector('.blog-entry__content');
    if (!entry.open || !id || !content || content.querySelector('.blog-entry__mood')) return;
    const row = document.createElement('div');
    row.className = 'blog-entry__mood';
    row._content = content;
    const label = document.createElement('span');
    label.className = 'blog-entry__mood-label';
    label.textContent = 'MOOD:';
    const frame = document.createElement('iframe');
    frame.src = 'https://open.spotify.com/embed/track/' + id;
    frame.allow = 'autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture';
    frame.title = 'Spotify player: theme music for this post';
    row.append(label, frame);
    placeMood(row);
  };
  // Collapsing a post removes its player, which stops the music; reopening builds a fresh one.
  entry.addEventListener('toggle', () => {
    if (entry.open) addMood();
    else entry.querySelector('.blog-entry__mood')?.remove();
  });
  addMood();
});

const blogSortButton = document.querySelector('[data-blog-sort]');
if (blogSortButton) {
  let blogNewestFirst = true;
  blogSortButton.addEventListener('click', () => {
    const list = document.querySelector('.blog-entries');
    // Flip the order with CSS: moving the posts in the DOM reloads their YouTube iframes.
    blogNewestFirst = !blogNewestFirst;
    list.classList.toggle('is-reversed', !blogNewestFirst);
    const [first, second] = blogNewestFirst ? ['Descending', 'Ascending'] : ['Ascending', 'Descending'];
    blogSortButton.innerHTML = `${first} <span class="arrow arrow--lr" aria-hidden="true"></span> ${second}`;
    blogSortButton.setAttribute('aria-label', `Reverse post order (currently ${blogNewestFirst ? 'newest' : 'oldest'} first)`);
  });
}

const blogEntryList = document.querySelectorAll('.blog-entries > .blog-entry');
if (blogEntryList.length) {
  blogEntryList.forEach((entry) => {
    const label = entry.querySelector('.blog-entry__meta span')?.textContent;
    if (!entry.id && label) entry.id = blogSlug(label);
  });

  function openBlogEntryFromHash() {
    const target = location.hash.length > 1 ? document.getElementById(decodeURIComponent(location.hash.slice(1))) : null;
    if (target && target.matches('.blog-entry')) {
      target.open = true;
      target.scrollIntoView();
    }
  }

  window.addEventListener('hashchange', openBlogEntryFromHash);
  openBlogEntryFromHash();
}

const forumList = document.querySelector('[data-forum-feed]');
if (forumList) {
  const forumIcons = ['\u{1F5EB}\uFE0E']; // three speech bubbles, Noto Sans Symbols 2

  function showForumLoadError() {
    const status = document.createElement('p');
    status.className = 'forum-list__status';
    status.textContent = 'Recent forum threads could not be loaded. Please visit the forum.';
    forumList.replaceChildren(status);
    forumList.setAttribute('aria-busy', 'false');
  }

  async function loadLatestForumThreads() {
    try {
      const response = await fetch(forumList.dataset.forumFeed);
      if (!response.ok) {
        throw new Error(`Forum feed request failed with status ${response.status}.`);
      }

      const threads = await response.json();
      if (!Array.isArray(threads) || threads.length === 0) {
        throw new Error('The forum feed did not contain any threads.');
      }

      const rows = threads.slice(0, 3).map((thread, index) => {
        const url = new URL(thread.url);
        const date = new Date(thread.date);
        if (url.hostname !== '90smagic.proboards.com' || !url.pathname.startsWith('/thread/')) {
          throw new Error('The forum feed contains an invalid thread URL.');
        }
        if (typeof thread.title !== 'string' || !thread.title.trim() || Number.isNaN(date.getTime())) {
          throw new Error('The forum feed contains an invalid thread title or date.');
        }

        const row = document.createElement('a');
        row.className = 'forum-row';
        row.href = url.href;
        row.target = '_blank';
        row.rel = 'noopener';

        const icon = document.createElement('span');
        icon.className = 'forum-row__icon';
        icon.setAttribute('aria-hidden', 'true');
        icon.textContent = forumIcons[index % forumIcons.length];

        const details = document.createElement('span');
        const title = document.createElement('strong');
        title.textContent = thread.title;
        const description = document.createElement('small');
        description.textContent = 'Latest forum discussion';
        details.append(title, description);

        const timestamp = document.createElement('time');
        timestamp.dateTime = date.toISOString();
        timestamp.textContent = new Intl.DateTimeFormat('en-US', {
          month: 'short',
          day: 'numeric',
          year: 'numeric'
        }).format(date);

        row.append(icon, details, timestamp);
        return row;
      });

      forumList.replaceChildren(...rows);
      forumList.setAttribute('aria-busy', 'false');
    } catch (error) {
      console.error('Unable to load the latest forum threads:', error);
      showForumLoadError();
    }
  }

  loadLatestForumThreads();
}

document.querySelectorAll('[data-youtube]').forEach((link) => {
  link.addEventListener('click', (event) => {
    event.preventDefault();
    const frame = document.createElement('iframe');
    frame.src = `https://www.youtube-nocookie.com/embed/${link.dataset.youtube}?autoplay=1&rel=0`;
    frame.title = link.dataset.title || 'Video clip';
    frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    frame.allowFullscreen = true;
    link.replaceWith(frame);
  });
});

const storyBlocks = document.querySelector('.story-blocks');
if (storyBlocks && 'IntersectionObserver' in window) {
  storyBlocks.classList.add('is-armed');
  const observer = new IntersectionObserver((entries) => {
    if (entries.some((entry) => entry.isIntersecting)) {
      storyBlocks.classList.add('is-visible');
      observer.disconnect();
    }
  }, { threshold: 0.25 });
  observer.observe(storyBlocks);
}

const gallery = document.querySelector('[data-gallery]');
if (gallery) {
  const mainLink = gallery.querySelector('.gallery__open');
  const mainImg = mainLink.querySelector('img');
  const thumbs = gallery.querySelectorAll('.gallery__thumb');
  thumbs.forEach((thumb) => {
    thumb.addEventListener('click', () => {
      thumbs.forEach((t) => t.removeAttribute('aria-current'));
      thumb.setAttribute('aria-current', 'true');
      mainLink.href = thumb.dataset.full;
      mainImg.src = thumb.dataset.full;
      mainImg.width = thumb.dataset.w;
      mainImg.height = thumb.dataset.h;
      mainImg.alt = 'Gallery image';
    });
  });
}

const lightbox = document.querySelector('[data-lightbox]');
if (lightbox && lightbox.showModal) {
  const lbImg = lightbox.querySelector('img');
  document.querySelectorAll('[data-lightbox-image]').forEach((link) => {
    link.addEventListener('click', (event) => {
      event.preventDefault();
      lbImg.src = link.href;
      lbImg.alt = link.querySelector('img').alt;
      const naturalSize = link.hasAttribute('data-lightbox-natural-size');
      lightbox.classList.toggle('lightbox--natural-size', naturalSize);
      if (naturalSize) {
        lightbox.scrollTop = 0;
        lightbox.scrollLeft = 0;
      }
      lightbox.showModal();
    });
  });
  lightbox.addEventListener('click', () => lightbox.close());
  lightbox.addEventListener('close', () => lightbox.classList.remove('lightbox--natural-size'));
}

// Lottie animations: load the player only when one is near the viewport, then play only while visible.
const lottieHosts = document.querySelectorAll('[data-lottie]');
if (lottieHosts.length) {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let lottieLoader;
  const loadLottie = () => lottieLoader ||= new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://cdnjs.cloudflare.com/ajax/libs/bodymovin/5.12.2/lottie.min.js';
    script.onload = () => resolve(window.lottie);
    script.onerror = reject;
    document.head.append(script);
  });
  // .lottie files are zip archives: unzip in the browser and hand lottie-web the animation with its images inlined.
  let unzipLoader;
  const loadUnzip = () => unzipLoader ||= new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://cdn.jsdelivr.net/npm/fflate@0.8.2/umd/index.js';
    script.onload = () => resolve(window.fflate);
    script.onerror = reject;
    document.head.append(script);
  });
  const readDotLottie = async (path) => {
    const [fflate, buffer] = await Promise.all([loadUnzip(), fetch(path).then((res) => res.arrayBuffer())]);
    const files = fflate.unzipSync(new Uint8Array(buffer));
    const manifest = JSON.parse(fflate.strFromU8(files['manifest.json']));
    const id = manifest.animations[0].id;
    const data = JSON.parse(fflate.strFromU8(files['a/' + id + '.json'] || files['animations/' + id + '.json']));
    (data.assets || []).forEach((asset) => {
      if (!asset.p || asset.e) return;
      const image = files['i/' + asset.p] || files['images/' + asset.p];
      if (!image) return;
      let binary = '';
      image.forEach((byte) => { binary += String.fromCharCode(byte); });
      const type = /\.png$/i.test(asset.p) ? 'png' : /\.webp$/i.test(asset.p) ? 'webp' : 'jpeg';
      asset.u = '';
      asset.p = 'data:image/' + type + ';base64,' + btoa(binary);
      asset.e = 1;
    });
    return data;
  };
  const lottieObserver = new IntersectionObserver((entries) => {
    entries.forEach(async (entry) => {
      const host = entry.target;
      if (entry.isIntersecting && !host._lottie) {
        try {
          const lottie = await loadLottie();
          const source = host.dataset.lottie.endsWith('.lottie')
            ? { animationData: await readDotLottie(host.dataset.lottie) }
            : { path: host.dataset.lottie };
          host._lottie = lottie.loadAnimation({
            container: host,
            renderer: 'svg',
            loop: true,
            autoplay: false,
            ...source
          });
          host._lottie.addEventListener('DOMLoaded', () => { host._lottieReady = true; if (host._lottieVisible && !reduceMotion.matches) host._lottie.play(); });
        } catch (error) { return; }
      }
      host._lottieVisible = entry.isIntersecting;
      if (host._lottie && host._lottieReady) {
        if (entry.isIntersecting && !reduceMotion.matches) host._lottie.play();
        else host._lottie.pause();
      }
    });
  }, { rootMargin: '200px 0px' });
  lottieHosts.forEach((host) => lottieObserver.observe(host));
}

// Spotify "Ian's listening to" card: polls a Supabase Edge Function only while the card is on screen and the tab is visible.
const nowPlaying = document.getElementById('now-playing');
if (nowPlaying) {
  const endpoint = 'https://umsyxuvztomcqremqkte.supabase.co/functions/v1/spotify-now-playing';
  const els = {
    art: nowPlaying.querySelector('.now-playing__art'),
    title: nowPlaying.querySelector('.now-playing__title'),
    artist: nowPlaying.querySelector('.now-playing__artist'),
    state: nowPlaying.querySelector('.now-playing__state'),
    play: nowPlaying.querySelector('.now-playing__play'),
    embed: nowPlaying.querySelector('.now-playing__embed')
  };
  let visible = false, timer, currentId = null, failures = 0;
  const render = (data) => {
    if (!data || !data.track) { nowPlaying.hidden = true; return; }
    const t = data.track, live = data.status === 'playing';
    nowPlaying.hidden = false;
    nowPlaying.classList.toggle('now-playing--live', live);
    els.state.textContent = live ? "Ian's listening to (live):" : 'Ian last listened to:';
    els.title.textContent = t.name;
    els.title.href = t.url;
    els.artist.textContent = t.artists;
    if (t.image && els.art.src !== t.image) els.art.src = t.image;
    if (t.id !== currentId) {
      currentId = t.id;
      els.embed.hidden = true;
      els.embed.textContent = '';
      els.play.setAttribute('aria-pressed', 'false');
    }
    els.play.dataset.trackId = t.id;
  };
  const poll = async () => {
    clearTimeout(timer);
    if (!visible || document.hidden) return;
    let delay = 15000;
    try {
      const res = await fetch(endpoint, { cache: 'no-store' });
      const data = await res.json();
      render(data);
      failures = 0;
      delay = data.status === 'playing' ? 10000 : 45000;
    } catch (error) {
      failures += 1;
      delay = Math.min(120000, 15000 * 2 ** failures);
    }
    timer = setTimeout(poll, delay);
  };
  els.play.addEventListener('click', () => {
    if (!els.play.dataset.trackId) return;
    if (!els.embed.hidden) {
      els.embed.hidden = true;
      els.embed.textContent = '';
      els.play.setAttribute('aria-pressed', 'false');
      return;
    }
    const frame = document.createElement('iframe');
    frame.src = 'https://open.spotify.com/embed/track/' + encodeURIComponent(els.play.dataset.trackId);
    frame.allow = 'autoplay; encrypted-media; clipboard-write';
    frame.loading = 'lazy';
    frame.title = 'Spotify player';
    els.embed.append(frame);
    els.embed.hidden = false;
    els.play.setAttribute('aria-pressed', 'true');
  });
  new IntersectionObserver((entries) => {
    visible = entries[0].isIntersecting;
    if (visible) poll(); else clearTimeout(timer);
  }, { rootMargin: '200px 0px' }).observe(nowPlaying.closest('.intro-split'));
  document.addEventListener('visibilitychange', () => { if (!document.hidden) poll(); else clearTimeout(timer); });
}

// Homepage Radicle! section: today's set info and the draggable daily pack (the same model and skins as radicle.html).
const radiclePack = document.getElementById('radicle-pack');
if (radiclePack) {
  const viewer = document.getElementById('home-pack');
  const $ = (id) => document.getElementById(id);
  let homeOrbit = '0deg 80deg 316m';
  const SUPABASE = 'https://umsyxuvztomcqremqkte.supabase.co/functions/v1/daily';
  const KEY = 'sb_publishable_TG0bGVkXJtHTmn2-OJsgfQ_x7ot9-i2';
  let started = false, shownDay = null;

  const daysBetween = (a, b) => {
    const x = a.split('-').map(Number), y = b.split('-').map(Number);
    return Math.round((Date.UTC(y[0], y[1] - 1, y[2]) - Date.UTC(x[0], x[1] - 1, x[2])) / 86400000);
  };

  // Frame the camera so the pack is exactly as tall as the column (the viewer is 24% taller than that, leaving room
  // to rotate). model-viewer's field of view is vertical, so the distance depends only on the pack's height:
  // 1.87x the model height fills the viewer's height, and the viewer is 1.24x the column.
  const fitPack = () => {
    const dims = viewer.model && viewer.getDimensions();
    if (!dims || !dims.y) return;
    const r = (dims.y * 1.87 * 0.985 * 1.24).toFixed(1) + 'm';
    homeOrbit = '0deg 80deg ' + r;
    viewer.minCameraOrbit = '-180deg 55deg ' + r;
    viewer.maxCameraOrbit = '180deg 110deg ' + r;
    viewer.cameraOrbit = homeOrbit;
    if (viewer.jumpCameraToGoal) viewer.jumpCameraToGoal();
  };

  const paintPack = async (info) => {
    const cfg = await fetch('Assets/Packs/packs.json').then((res) => res.json());
    const set = cfg.sets[info.today.code];
    if (!set) return;
    const n = set.variants.length;
    const cycle = Math.floor(daysBetween(info.cycleStart, info.day) / 25);
    const variant = set.variants[((cycle % n) + n) % n];
    viewer.style.opacity = '0';
    await new Promise((resolve) => {
      viewer.addEventListener('load', resolve, { once: true });
      viewer.src = 'Assets/Packs/pack-' + set.size + '.glb';
    });
    const materials = viewer.model.materials;
    const byName = (name) => materials.find((m) => m.name === name);
    const paint = (material, c) => {
      if (!material || !c) return;
      material.pbrMetallicRoughness.setBaseColorFactor([c.color[0], c.color[1], c.color[2], 1]);
      material.pbrMetallicRoughness.setMetallicFactor(c.metallic);
      material.pbrMetallicRoughness.setRoughnessFactor(c.rough);
    };
    paint(byName('Pack_Crimp'), variant.crimp);
    paint(byName('Pack_FinMat'), variant.fin);
    const skin = byName('Pack_Skin_Daily');
    if (skin) skin.pbrMetallicRoughness.baseColorTexture.setTexture(await viewer.createTexture('Assets/Packs/' + variant.skin));
    viewer.pause();
    fitPack();
    viewer.style.opacity = '';
  };

  const load = async () => {
    try {
      const res = await fetch(SUPABASE, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', apikey: KEY, Authorization: 'Bearer ' + KEY },
        body: JSON.stringify({ action: 'info' })
      });
      const info = await res.json();
      if (!info.today) return;
      $('home-set-today').textContent = info.today.name;
      $('home-set-tomorrow').textContent = info.tomorrow.name;
      if (info.day !== shownDay) { shownDay = info.day; await paintPack(info); }
    } catch (error) { viewer.style.opacity = ''; }
  };

  // Countdown to the next midnight Eastern, then refresh the set and the pack.
  const etClock = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', hourCycle: 'h23', hour: 'numeric', minute: 'numeric', second: 'numeric' });
  const tick = () => {
    const parts = {};
    etClock.formatToParts(new Date()).forEach((p) => { parts[p.type] = +p.value; });
    const left = 86400 - (parts.hour * 3600 + parts.minute * 60 + parts.second);
    const pad = (v) => (v < 10 ? '0' : '') + v;
    $('home-reset').textContent = Math.floor(left / 3600) + ':' + pad(Math.floor(left % 3600 / 60)) + ':' + pad(left % 60);
    if (left >= 86399 && started) load();
  };

  // Let go of the pack and it eases back to the front-facing pose, like on the Radicle! page.
  let dragging = false;
  viewer.addEventListener('pointerdown', () => { hint.stop(); dragging = true; });
  // "Drag me" hint. model-viewer shows its own hint once, before the first touch, and never again, so after the pack
  // settles back to the front we replay it on the same rhythm until the next touch.
  var hint = (function () {
    // Mirrors model-viewer's own prompt: every ~5s, for ~2.7s, the hand fades in, slides across the pack and back
    // while the pack makes one side-to-side wiggle, then it fades out and rests until the next cycle.
    var timer, raf, active = false;
    var WINDOW = 2700, PAUSE = 2300, FADE = 400, SWEEP = 2300, HAND_PX = 30, WIGGLE_DEG = 10.9;
    function parts() { return viewer.shadowRoot && { slot: viewer.shadowRoot.querySelector('.slot.interaction-prompt'), p: viewer.shadowRoot.querySelector('#prompt') }; }
    function paint(on, opacity, x) {
      var e = parts(); if (!e || !e.slot || !e.p) return;
      e.slot.classList.toggle('visible', on);
      e.p.style.opacity = String(opacity);
      e.p.style.transform = 'translateX(' + x + 'px)';
    }
    function stop() {
      clearTimeout(timer); cancelAnimationFrame(raf);
      if (active) { active = false; paint(false, 0, 0); }
    }
    function cycle(home) {
      var o = home.split(' '), t0 = performance.now();
      active = true;
      (function step(now) {
        var t = now - t0;
        if (t >= WINDOW) {
          paint(false, 0, 0);
          viewer.cameraOrbit = home;
          active = false;
          timer = setTimeout(function () { cycle(home); }, PAUSE);
          return;
        }
        var fade = Math.min(1, t / FADE, (WINDOW - t) / FADE);
        var ts = Math.min(t, SWEEP);
        var x = -HAND_PX * Math.sin(2 * Math.PI * ts / SWEEP);
        var theta = WIGGLE_DEG * Math.sin(2 * Math.PI * Math.min(t, SWEEP) / SWEEP) * Math.min(1, t / 300, (WINDOW - t) / 300);
        paint(true, Math.max(0, fade), x);
        viewer.cameraOrbit = theta + 'deg ' + o[1] + ' ' + o[2];
        raf = requestAnimationFrame(step);
      })(t0);
    }
    return {
      stop: stop,
      schedule: function (home) { stop(); timer = setTimeout(function () { cycle(home); }, 1500); }
    };
  })();

  const snapBack = () => { if (dragging) { dragging = false; viewer.cameraOrbit = homeOrbit; hint.schedule(homeOrbit); } };
  window.addEventListener('pointerup', snapBack);
  window.addEventListener('pointercancel', snapBack);

  new IntersectionObserver((entries, observer) => {
    if (!entries[0].isIntersecting) return;
    observer.disconnect();
    started = true;
    const script = document.createElement('script');
    script.type = 'module';
    script.src = 'https://ajax.googleapis.com/ajax/libs/model-viewer/4.0.0/model-viewer.min.js';
    document.head.append(script);
    tick();
    setInterval(tick, 1000);
    customElements.whenDefined('model-viewer').then(load);
  }, { rootMargin: '300px 0px' }).observe(radiclePack);
}


// Deckbuilder section: 14 cards arc in from the right as the section scrolls into view, one after another, settle with
// a small bounce into two fanned rows, and fly back out when scrolling up. Scroll position drives everything.
(function () {
  var host = document.getElementById('deckbuilder-cards');
  var section = document.getElementById('deckbuilder');
  if (!host || !section) return;

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Fixed set, shown as-is when motion is reduced. Top row left to right, then bottom row left to right.
  var FEATURED = [
    ['Fireball', 'https://cards.scryfall.io/normal/front/d/a/dafb512f-536f-4f96-8440-03f1d20d8a5a.jpg?1783948315'],
    ['Savannah', 'https://cards.scryfall.io/normal/front/5/a/5ae71290-c133-406c-8b17-9ea22b437806.jpg?1783948278'],
    ["Jester's Cap", 'https://cards.scryfall.io/normal/front/4/7/47ac44d0-8090-4e7b-ac47-c567294f185e.jpg?1783947458'],
    ['Counterspell', 'https://cards.scryfall.io/normal/front/7/c/7c666b4b-c4ff-40ca-9d16-c76aafebaa83.jpg?1783948580'],
    ['Juzám Djinn', 'https://cards.scryfall.io/normal/front/3/1/31bf3f14-b5df-498b-a1bb-965885c82401.jpg?1783948387'],
    ['Llanowar Elves', 'https://cards.scryfall.io/normal/front/f/e/fedd1b24-44ee-493a-b4db-3048ff5c760b.jpg?1783948544'],
    ['Shivan Dragon', 'https://cards.scryfall.io/normal/front/6/9/69199dd2-dbac-4039-b4da-eb2b0671645f.jpg?1783948307'],
    ['Time Walk', 'https://cards.scryfall.io/normal/front/a/d/ade7d00d-4e7b-46e9-ace1-63f628a589fc.jpg?1783948572'],
    ['Tolarian Academy', 'https://cards.scryfall.io/normal/front/a/d/ad7ac9a5-340f-4509-826c-7b9416d47887.jpg?1783946296'],
    ['Armageddon', 'https://cards.scryfall.io/normal/front/6/0/605e9a62-53e4-4771-9730-56c78237004a.jpg?1783948351'],
    ['Mox Sapphire', 'https://cards.scryfall.io/normal/front/f/7/f7d82f1d-631e-4668-9d10-7bf0ee515267.jpg?1783948532'],
    ['Ancestral Recall', 'https://cards.scryfall.io/normal/front/2/d/2dd41293-d7c8-4422-9f0c-b3e96350f5c9.jpg?1783948580'],
    ['Dark Ritual', 'https://cards.scryfall.io/normal/front/c/4/c4d24ff3-315d-44cd-8c27-d8ad6972e027.jpg?1783948569'],
    ['Black Lotus', 'https://cards.scryfall.io/normal/front/4/a/4a2e428c-dd25-484c-bbc8-2d6ce10ef42c.jpg?1783948539']
  ];

  // Everyone else gets 14 random cards from this pool on each visit (Scryfall images, from the deckbuilder's card data).
  var POOL = [
    ['Underground Sea', 'https://cards.scryfall.io/normal/front/b/c/bc98d888-4af3-43a3-b035-40c651057b6e.jpg?1783948526'],
    ['Taiga', 'https://cards.scryfall.io/normal/front/0/1/01006833-6007-4c16-9ebb-20d31c60a57a.jpg?1783948528'],
    ['Mox Emerald', 'https://cards.scryfall.io/normal/front/a/4/a4db5af2-9caf-4493-b340-6d64021139e2.jpg?1783948533'],
    ['Mox Jet', 'https://cards.scryfall.io/normal/front/7/0/70d6c02e-0f48-4fb0-94f3-1fc92ee1814f.jpg?1783948534'],
    ['Mox Pearl', 'https://cards.scryfall.io/normal/front/c/8/c84e8a0e-49a7-46f6-8a37-910e32753528.jpg?1783948533'],
    ['Mox Ruby', 'https://cards.scryfall.io/normal/front/2/1/21b7cbae-6647-4f36-b02d-5535ac88b1a6.jpg?1783948533'],
    ['Mox Diamond', 'https://cards.scryfall.io/normal/front/2/8/28028830-83ed-45e2-b495-3b9ad9d3e988.jpg?1783946538'],
    ['Chaos Orb', 'https://cards.scryfall.io/normal/front/7/a/7a601041-926f-40fd-8106-39099b87806f.jpg?1783948540'],
    ['Icy Manipulator', 'https://cards.scryfall.io/normal/front/2/a/2a7cf252-1af0-4b03-89bc-8287b4052a23.jpg?1783948536'],
    ['Sol Ring', 'https://cards.scryfall.io/normal/front/e/0/e07f656c-97b5-4147-821a-edbb49f34e19.jpg?1783948530'],
    ['Birds of Paradise', 'https://cards.scryfall.io/normal/front/4/e/4e50454c-3927-4e7e-b4f6-7f5d5fd9b913.jpg?1783948550'],
    ['Tsunami', 'https://cards.scryfall.io/normal/front/b/8/b8328ddc-d2d9-47d3-a98b-1a7c7b0c75a3.jpg?1783948541'],
    ['Ancient Silverback', 'https://cards.scryfall.io/normal/front/4/9/49651dd4-a489-42d3-b4eb-51f5353b334e.jpg?1783946063'],
    ['Scaled Wurm', 'https://cards.scryfall.io/normal/front/4/9/499cd7fa-c86c-4a5f-b36d-8160e8a6af1f.jpg?1783947472'],
    ['Uktabi Orangutan', 'https://cards.scryfall.io/normal/front/1/0/101c7d58-43cc-4ebd-87f1-2016fbff56dd.jpg?1783946979'],
    ['Call of the Wild', 'https://cards.scryfall.io/normal/front/a/7/a742bc7c-7f0d-4dff-b229-f16d54fe1347.jpg?1783946721'],
    ['Hammer of Bogardan', 'https://cards.scryfall.io/normal/front/f/7/f7285f52-5df0-4f90-9cf7-a57295d90fd4.jpg?1783947076'],
    ['Lightning Blast', 'https://cards.scryfall.io/normal/front/6/3/63fec3f9-d399-48e6-84b6-c8410c24c382.jpg?1783946627'],
    ['Crown of Flames', 'https://cards.scryfall.io/normal/front/f/2/f2c82741-2869-41f9-82f4-6ed88756e2fd.jpg?1783946631'],
    ['Incinerate', 'https://cards.scryfall.io/normal/front/9/c/9c3f00af-010d-4485-b8b7-47400d99c496.jpg?1783947487'],
    ['Pyroblast', 'https://cards.scryfall.io/normal/front/c/3/c342cac5-08ae-4428-9c2c-f6c5904e54d2.jpg?1783947483'],
    ['Dance of the Dead', 'https://cards.scryfall.io/normal/front/e/7/e7c53ba4-9956-4cd6-85ca-2d6b61a5127c.jpg?1783947505'],
    ['Banshee', 'https://cards.scryfall.io/normal/front/6/6/66eaa7d6-48b2-4b35-a834-790edd679e0e.jpg?1783947941'],
    ['Fallen Angel', 'https://cards.scryfall.io/normal/front/0/f/0f4174e4-0be8-49b5-8c52-22001790f6eb.jpg?1783948067'],
    ['Yawgmoth Demon', 'https://cards.scryfall.io/normal/front/0/4/04bbd231-0d5f-4cbf-92a7-10d2c5c4b82c.jpg?1783948369'],
    ['Demonic Tutor', 'https://cards.scryfall.io/normal/front/c/8/c8d5d6a5-6807-4a80-9460-7633dc430ee9.jpg?1783948567'],
    ['Nightmare', 'https://cards.scryfall.io/normal/front/7/4/747d4c99-0287-4138-af13-6244f33d2e57.jpg?1783948565'],
    ['Crusade', 'https://cards.scryfall.io/normal/front/4/b/4b9933e3-2267-4534-a1c6-c463e767480a.jpg?1783948587'],
    ['Mesa Pegasus', 'https://cards.scryfall.io/normal/front/7/f/7ff95a24-86e9-4302-bd90-89ca96164032.jpg?1783948586'],
    ['Serra Angel', 'https://cards.scryfall.io/normal/front/1/9/1941cf19-b1f6-4148-a1de-6d03531f2f1c.jpg?1783948583'],
    ['Wrath of God', 'https://cards.scryfall.io/normal/front/e/5/e57404bc-44ba-4909-87da-f4a71673168d.jpg?1783948580'],
    ['Exalted Dragon', 'https://cards.scryfall.io/normal/front/7/5/7537bab3-4bac-4b83-9ad3-dfcb4ff19d6d.jpg?1783946531'],
    ['Avenging Angel', 'https://cards.scryfall.io/normal/front/2/8/28333138-60bc-459b-a0cd-1b7fd19c89cd.jpg?1783946669'],
    ['Sliver Queen', 'https://cards.scryfall.io/normal/front/2/3/235c0ece-aed0-4120-99cc-5d0e28fa70ab.jpg?1783946543'],
    ['Vigilant Drake', 'https://cards.scryfall.io/normal/front/3/7/37940486-2d7f-40d9-9c19-151b9307d374.jpg?1783946244'],
    ['Polymorph', 'https://cards.scryfall.io/normal/front/f/b/fbae8702-a152-4c53-8a76-691a221f2475.jpg?1783947105'],
    ['Dakkon Blackblade', 'https://cards.scryfall.io/normal/front/f/b/fbfd1278-1486-4516-8846-007ce1985ee9.jpg?1783948040'],
    ['Lobotomy', 'https://cards.scryfall.io/normal/front/e/e/ee7ba92d-d327-4b1c-be40-708c5abb27df.jpg?1783946609'],
    ['Underground River', 'https://cards.scryfall.io/normal/front/9/2/92369d7e-5e5a-46f9-bb31-c57d62410283.jpg?1783947450'],
    ['Force of Will', 'https://cards.scryfall.io/normal/front/9/a/9a879b60-4381-447d-8a5a-8e0b6a1d49ca.jpg?1783947196']
  ];
  var CARDS = FEATURED;
  if (!reduce) {
    CARDS = POOL.slice();
    for (var s = CARDS.length - 1; s > 0; s--) {
      var j = Math.floor(Math.random() * (s + 1)), tmp = CARDS[s]; CARDS[s] = CARDS[j]; CARDS[j] = tmp;
    }
    CARDS = CARDS.slice(0, 14);
  }

  // Final resting poses: card centre as a fraction of the column width, plus rotation in degrees.
  var TOP_Y = [0.314, 0.280, 0.255, 0.246, 0.250, 0.270, 0.305], TOP_R = [-14, -9, -4, 0, 5, 10, 15];
  var BOT_Y = [0.676, 0.656, 0.642, 0.638, 0.646, 0.667, 0.707], BOT_R = [-14, -9, -4, 0, 4, 7, 9];
  var POSE = CARDS.map(function (c, i) {
    var row = i < 7 ? 0 : 1, k = i % 7;
    return row === 0
      ? { x: 0.228 + 0.0887 * k, y: TOP_Y[k], r: TOP_R[k] }
      : { x: 0.227 + 0.0945 * k, y: BOT_Y[k], r: BOT_R[k] };
  });

  var TOTAL = CARDS.length;
  var DURATION = 0.3;                         // each card's share of the scroll range (cards overlap in time)
  var BOUNCE = 1.1;                           // overshoot when landing (0 = none)
  var SPIN = 60;                              // degrees each card tumbles through on the way in
  var ARC = 0.2;                              // height of the flight arc, as a fraction of the column width
  var els = [];

  CARDS.forEach(function (c, i) {
    var card = document.createElement('div');
    card.className = 'deck-card';
    card.style.zIndex = String(i + 1);
    var img = document.createElement('img');
    img.alt = c[0];
    img.decoding = 'async';
    img.draggable = false;
    card.appendChild(img);
    host.appendChild(card);
    els.push({ card: card, img: img, src: c[1] });
  });

  function easeOutBack(t) {
    var c1 = BOUNCE, c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  }
  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }

  var W = 0, cw = 0, ch = 0, offX = 0;
  function measure() {
    var r = host.getBoundingClientRect();
    W = host.clientWidth;
    cw = els[0].card.offsetWidth;
    ch = els[0].card.offsetHeight;
    offX = window.innerWidth - r.left + cw * 0.6;   // card's left edge just past the right side of the screen
  }

  function render(P) {
    for (var i = 0; i < TOTAL; i++) {
      var start = i * (1 - DURATION) / (TOTAL - 1);
      var t = clamp((P - start) / DURATION);
      var m = easeOutBack(t);
      var p = POSE[i];
      var fx = p.x * W - cw / 2, fy = p.y * W - ch / 2;
      var x = fx + (offX - fx) * (1 - m);
      var y = fy - ARC * W * Math.sin(Math.PI * t);
      var r = p.r + SPIN * (1 - m);
      els[i].card.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0) rotate(' + r.toFixed(2) + 'deg)';
      els[i].card.style.visibility = t <= 0 ? 'hidden' : 'visible';
    }
  }

  var loaded = false;
  function loadImages() {
    if (loaded) return;
    loaded = true;
    els.forEach(function (e) { e.img.src = e.src; });
  }
  new IntersectionObserver(function (entries, obs) {
    if (!entries[0].isIntersecting) return;
    obs.disconnect();
    loadImages();
  }, { rootMargin: '1500px 0px' }).observe(section);

  measure();
  if (reduce) { render(1); window.addEventListener('resize', function () { measure(); render(1); }); return; }

  var target = 0, current = 0, running = false;
  function readTarget() {
    var vh = window.innerHeight, top = section.getBoundingClientRect().top;
    var from = vh * 0.8, to = vh * 0.05;            // section top position where the cards start / finish
    target = clamp((from - top) / (from - to));
  }
  function frame() {
    current += (target - current) * 0.14;
    if (Math.abs(target - current) < 0.0004) current = target;
    render(current);
    if (current !== target) requestAnimationFrame(frame); else running = false;
  }
  function kick() { if (!running) { running = true; requestAnimationFrame(frame); } }
  function onScroll() { readTarget(); kick(); }

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', function () { measure(); readTarget(); render(current); kick(); });
  readTarget();
  current = target;
  render(current);
})();
