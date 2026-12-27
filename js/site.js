const navLinks = [...document.querySelectorAll('.nav-item')];
const panels = navLinks
  .map((link) => document.querySelector(link.getAttribute('href')))
  .filter(Boolean);
const validPanelIds = new Set(panels.map((panel) => panel.id));

function showPanel(id, { updateHistory = false } = {}) {
  const activeId = validPanelIds.has(id) ? id : 'overview';
  const changed = panels.some((panel) => panel.id === activeId && panel.hidden);

  panels.forEach((panel) => {
    panel.hidden = panel.id !== activeId;
  });

  navLinks.forEach((link) => {
    const active = link.hash === `#${activeId}`;
    link.classList.toggle('is-active', active);
    if (active) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });

  if (updateHistory && window.location.hash !== `#${activeId}`) {
    window.history.pushState(null, '', `#${activeId}`);
  }

  if (changed) window.scrollTo({ top: 0, behavior: 'auto' });
}

navLinks.forEach((link, index) => {
  link.addEventListener('click', (event) => {
    event.preventDefault();
    showPanel(link.hash.slice(1), { updateHistory: true });
  });

  link.addEventListener('keydown', (event) => {
    let nextIndex;
    if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
      nextIndex = (index + 1) % navLinks.length;
    } else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
      nextIndex = (index - 1 + navLinks.length) % navLinks.length;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = navLinks.length - 1;
    } else {
      return;
    }

    event.preventDefault();
    navLinks[nextIndex].focus();
    showPanel(navLinks[nextIndex].hash.slice(1), { updateHistory: true });
  });
});

function syncPanelWithLocation() {
  showPanel(window.location.hash.slice(1));
}

window.addEventListener('hashchange', syncPanelWithLocation);
window.addEventListener('popstate', syncPanelWithLocation);
syncPanelWithLocation();

const menuToggle = document.getElementById('sidebar-menu-toggle');
const sidebarInfo = document.getElementById('sidebar-info');

if (menuToggle && sidebarInfo) {
  function setPanelOpen(open) {
    sidebarInfo.hidden = !open;
    menuToggle.setAttribute('aria-expanded', String(open));
  }

  setPanelOpen(!window.matchMedia('(max-width: 1024px)').matches);
  menuToggle.addEventListener('click', () => setPanelOpen(sidebarInfo.hidden));
  navLinks.forEach((link) => {
    link.addEventListener('click', () => {
      if (window.matchMedia('(max-width: 1024px)').matches) setPanelOpen(false);
    });
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !sidebarInfo.hidden && window.matchMedia('(max-width: 1024px)').matches) {
      setPanelOpen(false);
      menuToggle.focus();
    }
  });
}
