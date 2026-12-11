const footerScript = document.currentScript;
const footer = document.createElement('footer');
footer.className = 'footer page-width';

const topHref = footerScript.dataset.top;
const topLabel = footerScript.dataset.topLabel || 'Back to top';

footer.innerHTML = `
  <a class="footer__logo" href="https://wrongwaygames.com" aria-label="90s Magic home"><img src="Assets/Logos/Logo%20Square3%20128.png" alt=""></a>
  <div class="footer__text">
    <p><strong>'90s Magic and this website are being made with:</strong> Unity, Blender, Visual Studio Code, Claude, Figma, Photoshop, InDesign, After Effects, Lottie, lots of love, support, and many, many sleepless nights.</p>
  </div>
  <a href="${topHref}" class="footer__top">${topLabel} <span class="arrow arrow--n" aria-hidden="true"></span></a>
  <p class="footer__disclaimer"><strong>'90s Magic</strong> is unofficial Fan Content permitted under the <a href="https://company.wizards.com/en/legal/fancontentpolicy" target="_blank" rel="noopener">Fan Content Policy</a>, and is not approved/endorsed by Wizards of the Coast. Portions of the materials used are property of Wizards of the Coast. <span class="footer__copy">&copy;</span> Wizards of the Coast LLC.<br><br>Original game, code, art, writing, and <em>Radicle!</em> <span class="footer__copy">&copy;</span> Wrong Way Games.</p>
`;

footerScript.before(footer);
footerScript.remove();
