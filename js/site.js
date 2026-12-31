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

/* 점 토글: 흩어진 배치, 연도별 그룹, 날짜순 경로 */
const dotStage = document.getElementById('dot-stage');
if (dotStage) {
  const dotRecords = [
    { year: 2024, size: 17, sx: 10, sy: 22 },
    { year: 2024, size: 12, sx: 30, sy: 12 },
    { year: 2025, size: 19, sx: 52, sy: 30, mine: true },
    { year: 2025, size: 14, sx: 74, sy: 18 },
    { year: 2026, size: 12, sx: 90, sy: 28 },
    { year: 2024, size: 12, sx: 18, sy: 58 },
    { year: 2025, size: 11, sx: 38, sy: 72 },
    { year: 2026, size: 15, sx: 62, sy: 62 },
    { year: 2025, size: 12, sx: 82, sy: 52 },
    { year: 2026, size: 14, sx: 93, sy: 78 },
    { year: 2026, size: 11, sx: 70, sy: 85 },
    { year: 2024, size: 14, sx: 42, sy: 45 },
    { year: 2026, size: 12, sx: 24, sy: 82 },
    { year: 2025, size: 11, sx: 56, sy: 14 },
    { year: 2024, size: 12, sx: 8, sy: 76 },
  ];
  const dotPath = document.getElementById('dot-path');
  const dots = dotRecords.map((r) => {
    const d = document.createElement('span');
    d.className = r.mine ? 'ddot is-mine' : 'ddot';
    d.setAttribute('aria-hidden', 'true');
    d.style.width = `${r.size}px`;
    d.style.height = `${r.size}px`;
    d.style.left = `${r.sx}%`;
    d.style.top = `${r.sy}%`;
    dotStage.appendChild(d);
    return d;
  });
  function setDotMode(mode) {
    if (mode === 'group') {
      const centers = [[22, 40], [50, 66], [78, 40]];
      const offsets = [[-8, -9], [7, -5], [-5, 6], [8, 7], [0, 0]];
      dotRecords.forEach((r, i) => {
        const center = centers[Math.floor(i / 5)];
        const offset = offsets[i % 5];
        dots[i].style.left = `${center[0] + offset[0]}%`;
        dots[i].style.top = `${center[1] + offset[1]}%`;
      });
    } else if (mode === 'path') {
      const order = dotRecords
        .map((r, i) => i)
        .sort((a, b) => dotRecords[a].year - dotRecords[b].year);
      const pts = order.map((dotIndex, idx) => {
        const x = 5 + idx * (90 / (dotRecords.length - 1));
        const y = 50 + Math.sin(idx * 0.9) * 22;
        dots[dotIndex].style.left = `${x}%`;
        dots[dotIndex].style.top = `${y}%`;
        return `${x},${y}`;
      });
      if (dotPath) dotPath.setAttribute('points', pts.join(' '));
    } else {
      dotRecords.forEach((r, i) => {
        dots[i].style.left = `${r.sx}%`;
        dots[i].style.top = `${r.sy}%`;
      });
    }
    dotStage.classList.toggle('is-group', mode === 'group');
    dotStage.classList.toggle('is-path', mode === 'path');
    document.querySelectorAll('.dot-mode').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.dataset.mode === mode));
    });
  }
  document.querySelectorAll('.dot-mode').forEach((btn) => {
    btn.addEventListener('click', () => setDotMode(btn.dataset.mode));
  });
}
