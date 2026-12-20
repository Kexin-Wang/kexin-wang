// Kexin Wang — site behaviour. Plain script, no dependencies.
(() => {
  const root = document.documentElement;

  // Light / dark toggle. Follows the system setting until the visitor chooses.
  const themeButton = document.querySelector('.theme-toggle');
  if (themeButton) {
    themeButton.addEventListener('click', () => {
      const dark = root.dataset.theme
        ? root.dataset.theme === 'dark'
        : window.matchMedia('(prefers-color-scheme: dark)').matches;
      const next = dark ? 'light' : 'dark';
      root.dataset.theme = next;
      try { localStorage.setItem('kw-theme', next); } catch (err) { /* storage unavailable: the choice lasts for this page only */ }
    });
  }

  // Mobile menu.
  const navButton = document.querySelector('.nav-toggle');
  const nav = document.getElementById('site-nav');
  if (navButton && nav) {
    navButton.addEventListener('click', () => {
      const open = nav.classList.toggle('is-open');
      navButton.setAttribute('aria-expanded', String(open));
    });
  }

  // Email: the address is assembled here so it is not sitting in the page as plain text.
  document.querySelectorAll('.copy-email').forEach((button) => {
    const address = button.dataset.user + '@' + button.dataset.domain;
    let timer;
    button.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(address);
        button.textContent = 'Copied';
      } catch (err) {
        button.textContent = address;
      }
      clearTimeout(timer);
      timer = setTimeout(() => { button.textContent = 'Copy'; }, 4000);
    });
  });

  // Paper figures open in a viewer instead of leaving the page.
  const thumbs = document.querySelectorAll('a.pub-thumb, a.area-zoom');
  if (thumbs.length && typeof HTMLDialogElement === 'function') {
    const dialog = document.createElement('dialog');
    dialog.className = 'lightbox';
    dialog.innerHTML =
      '<div class="lightbox-inner">' +
        '<div class="lightbox-bar"><p class="lightbox-caption"></p>' +
        '<button type="button" class="lightbox-close">Close</button></div>' +
        '<div class="lightbox-body"><img alt=""></div>' +
      '</div>';
    document.body.appendChild(dialog);
    const image = dialog.querySelector('img');
    const caption = dialog.querySelector('.lightbox-caption');
    dialog.querySelector('.lightbox-close').addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', (event) => { if (event.target === dialog) dialog.close(); });
    thumbs.forEach((link) => link.addEventListener('click', (event) => {
      event.preventDefault();
      image.src = link.getAttribute('href');
      image.alt = link.dataset.alt || '';
      caption.textContent = link.dataset.caption || '';
      dialog.showModal();
    }));
  }

  // Z-spectrum figure: choosing a signal highlights it on the plot and shows its note.
  const fig = document.getElementById('zfig');
  if (fig) {
    const pools = fig.querySelectorAll('.pool');
    pools.forEach((button) => button.addEventListener('click', () => {
      fig.dataset.sel = button.dataset.pool;
      pools.forEach((other) => other.setAttribute('aria-pressed', String(other === button)));
    }));
  }
})();
