const MAX_LOG = 5;

export function setupHUD(lot, { onReserve, onMenuOpen, onMenuClose } = {}) {
  const root = document.getElementById('hud');
  root.innerHTML = `
    <div class="panel top-left" id="hud-floors">
      <h2>Occupancy</h2>
    </div>
    <div class="panel lpr-log" id="hud-lpr">
      <h2>LPR events</h2>
      <div class="entries"></div>
    </div>
    <div class="menu-hint" id="hud-menu-hint">Press <kbd>M</kbd> for controls</div>
    <div class="menu-overlay hidden" id="hud-menu">
      <div class="menu-card">
        <div class="menu-head">
          <h2>Controls</h2>
          <button class="menu-close" data-menu="close" aria-label="Close">&times;</button>
        </div>
        <div class="menu-buttons" id="hud-buttons">
          <button data-action="add">+ Add car</button>
          <button data-action="remove">– Remove last</button>
          <button data-action="fill">Fill 50%</button>
          <button data-action="empty">Empty all</button>
          <button data-action="reserve">Reserve next free spot</button>
        </div>
        <p class="menu-foot">Press <kbd>M</kbd> or <kbd>Esc</kbd> to close</p>
      </div>
    </div>
  `;

  const floorsEl = document.getElementById('hud-floors');
  const entriesEl = root.querySelector('#hud-lpr .entries');
  const menuEl = document.getElementById('hud-menu');
  const hintEl = document.getElementById('hud-menu-hint');

  let menuOpen = false;

  function setMenu(open) {
    if (open === menuOpen) return;
    menuOpen = open;
    menuEl.classList.toggle('hidden', !open);
    hintEl.classList.toggle('hidden', open);
    if (open) onMenuOpen?.();
    else onMenuClose?.();
  }

  function toggleMenu() { setMenu(!menuOpen); }

  function renderFloors() {
    const counts = lot.freeCountByFloor();
    const total = counts.reduce((a, b) => a + b, 0);
    const rows = counts.map((c, i) => `
      <div class="floor-row"><span>Floor ${i + 1}</span><span class="count">${c} / ${lot.spotsPerFloor} free</span></div>
    `).join('');
    floorsEl.innerHTML = `<h2>Occupancy</h2>${rows}
      <div class="floor-row" style="margin-top:6px;border-top:1px solid rgba(255,255,255,0.08);padding-top:6px">
        <span><strong>Total</strong></span><span class="count"><strong>${total} / ${lot.spots.length} free</strong></span>
      </div>`;
  }

  function logEvent(text) {
    const entry = document.createElement('div');
    entry.className = 'lpr-entry';
    entry.textContent = text;
    entriesEl.prepend(entry);
    while (entriesEl.children.length > MAX_LOG) entriesEl.lastChild.remove();
  }

  lot.on('spotChanged', renderFloors);
  lot.on('carAdded', ({ car, spot }) => {
    logEvent(`[LPR] Plate ${car.plate} detected at gate → Floor ${spot.floor + 1}`);
  });
  lot.on('carRemoved', ({ car, spot }) => {
    logEvent(`[exit] ${car.plate || 'unknown'} left Floor ${spot.floor + 1}`);
  });

  document.getElementById('hud-buttons').addEventListener('click', (e) => {
    const action = e.target?.dataset?.action;
    if (!action) return;
    switch (action) {
      case 'add': lot.addCarRandom(); break;
      case 'remove': lot.removeLast(); break;
      case 'fill': lot.fill(0.5); break;
      case 'empty': lot.empty(); break;
      case 'reserve': onReserve?.(); break;
    }
  });

  menuEl.addEventListener('click', (e) => {
    if (e.target?.dataset?.menu === 'close' || e.target === menuEl) setMenu(false);
  });

  window.addEventListener('keydown', (e) => {
    if (e.code === 'KeyM') {
      e.preventDefault();
      toggleMenu();
    } else if (e.code === 'Escape' && menuOpen) {
      setMenu(false);
    }
  });

  renderFloors();

  return { toggleMenu, openMenu: () => setMenu(true), closeMenu: () => setMenu(false) };
}
