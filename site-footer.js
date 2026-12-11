const footerScript = document.currentScript;
const footer = document.createElement('footer');
footer.className = 'footer page-width';

const topHref = footerScript.dataset.top;
const topLabel = footerScript.dataset.topLabel || 'Back to top';

footer.innerHTML = `
  <a class="footer__logo" href="https://wrongwaygames.com" aria-label="90s Magic home"><img src="Assets/Logos/Logo%20Square3%20128.png" alt=""></a>
  <div class="footer__text">
    <p>Made with lots of love, support, and many sleepless nights.</p>
  </div>
  <a href="${topHref}" class="footer__top">${topLabel} <span class="arrow arrow--n" aria-hidden="true"></span></a>
  <p class="footer__disclaimer">'90s Magic is unofficial Fan Content permitted under the <a href="https://company.wizards.com/en/legal/fancontentpolicy" target="_blank" rel="noopener">Fan Content Policy</a>. Not approved/endorsed by Wizards. Portions of the materials used are property of Wizards of the Coast. &copy;Wizards of the Coast LLC.<br>Original game, code, art and writing &copy; 2026 Ian Corrigan / Wrong Way Games.</p>
`;

footerScript.before(footer);
footerScript.remove();
