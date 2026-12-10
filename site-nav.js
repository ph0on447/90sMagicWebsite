const navScript = document.currentScript;
const navMode = navScript.dataset.nav;
const isHome = navMode === 'home';
const isPage = navMode === 'page';
const nav = document.createElement('nav');

nav.className = `site-nav${isPage ? ' site-nav--page' : ''}`;
nav.setAttribute('aria-label', 'Main navigation');
if (!isHome) nav.id = 'top';

const links = isHome
  ? { about: '#about', blog: '#blog', media: '#media', deckbuilder: '#deckbuilder', radicle: '#radicle', forum: '#forum' }
  : {
      about: 'https://wrongwaygames.com/about',
      blog: 'https://wrongwaygames.com/blog',
      media: 'https://wrongwaygames.com/media',
      deckbuilder: 'https://wrongwaygames.com/deckbuilder',
      radicle: 'https://wrongwaygames.com/radicle',
      forum: 'https://90smagic.proboards.com/'
    };

nav.innerHTML = `
  <a class="site-nav__brand" href="https://wrongwaygames.com" aria-label="90s Magic home"><img src="Assets/Logos/Logo%20Square3%20128.png" alt=""></a>
  <div class="site-nav__links">
    <a href="${links.about}">About</a>
    <a href="${links.blog}">Dev blog</a>
    <a href="${links.media}">Media</a>
    <a href="${links.deckbuilder}">Deckbuilder</a>
    <a href="${links.radicle}">Radicle!</a>
    <a href="${links.forum}"${isHome ? '' : ' target="_blank" rel="noopener"'}>Forum</a>
    <a class="site-nav__icon" href="https://www.youtube.com/@90sMagic-Game" target="_blank" rel="noopener" aria-label="YouTube channel"><svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true" focusable="false"><path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/></svg></a>
    <a class="site-nav__icon" href="https://discord.gg/27Jt2hM6v" target="_blank" rel="noopener" aria-label="Discord server"><svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true" focusable="false"><path d="M20.317 4.3698a19.7913 19.7913 0 00-4.8851-1.5152.0741.0741 0 00-.0785.0371c-.211.3753-.4447.8648-.6083 1.2495-1.8447-.2762-3.68-.2762-5.4868 0-.1636-.3933-.4058-.8742-.6177-1.2495a.077.077 0 00-.0785-.037 19.7363 19.7363 0 00-4.8852 1.515.0699.0699 0 00-.0321.0277C.5334 9.0458-.319 13.5799.0992 18.0578a.0824.0824 0 00.0312.0561c2.0528 1.5076 4.0413 2.4228 5.9929 3.0294a.0777.0777 0 00.0842-.0276c.4616-.6304.8731-1.2952 1.226-1.9942a.076.076 0 00-.0416-.1057c-.6528-.2476-1.2743-.5495-1.8722-.8923a.077.077 0 01-.0076-.1277c.1258-.0943.2517-.1923.3718-.2914a.0743.0743 0 01.0776-.0105c3.9278 1.7933 8.18 1.7933 12.0614 0a.0739.0739 0 01.0785.0095c.1202.099.246.1981.3728.2924a.077.077 0 01-.0066.1276 12.2986 12.2986 0 01-1.873.8914.0766.0766 0 00-.0407.1067c.3604.698.7719 1.3628 1.225 1.9932a.076.076 0 00.0842.0286c1.961-.6067 3.9495-1.5219 6.0023-3.0294a.077.077 0 00.0313-.0552c.5004-5.177-.8382-9.6739-3.5485-13.6604a.061.061 0 00-.0312-.0286zM8.02 15.3312c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9555-2.4189 2.157-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.9555 2.4189-2.1569 2.4189zm7.9748 0c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9554-2.4189 2.1569-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.946 2.4189-2.1568 2.4189z"/></svg></a>
  </div>
  <a class="site-nav__status" href="https://wrongwaygames.com/blog"><span></span> Updated: <time data-updated>10.7.26</time></a>
`;

if (!isHome) {
  const slug = location.pathname.replace(/\/+$/, '').split('/').pop().replace(/\.html$/, '');
  nav.querySelectorAll('.site-nav__links a:not(.site-nav__icon)').forEach((link) => {
    if (slug && link.pathname.replace(/\/+$/, '').split('/').pop() === slug) link.setAttribute('aria-current', 'page');
  });
}

navScript.before(nav);
navScript.remove();
