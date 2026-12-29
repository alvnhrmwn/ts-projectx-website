import { CONFIG } from './config.js';
const banner = document.querySelector('[data-env-banner]');
if (banner && CONFIG.environment !== 'produksi') banner.hidden = false;
const toggle = document.querySelector('.nav-toggle');
const nav = document.getElementById('nav');
toggle?.addEventListener('click', () => {
  const open = nav.classList.toggle('open');
  toggle.setAttribute('aria-expanded', String(open));
});
const slot = document.querySelector('[data-wa-slot]');
if (slot && /^62\d{8,13}$/.test(CONFIG.whatsappAdmin)) {
  const a = document.createElement('a');
  a.href = `https://wa.me/${CONFIG.whatsappAdmin}`; a.className = 'btn'; a.rel = 'noopener';
  a.textContent = 'Chat admin TS';
  slot.replaceChildren(a);
}
