// Debounce para eventos de resize
function debounce(func, wait) {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
}

// Observador de intersección para elementos lazy (si existen)
if ('IntersectionObserver' in window && document.querySelectorAll('img[data-src]').length) {
  const imageObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        const img = entry.target;
        img.src = img.dataset.src;
        img.removeAttribute('data-src');
        imageObserver.unobserve(img);
      }
    });
  });
  document.querySelectorAll('img[data-src]').forEach(img => imageObserver.observe(img));
}

// Cache para el servicio calculado con timestamp para invalidar cada minuto
let cachedNextService = null;
let cacheTime = 0;

// Función para calcular el próximo servicio
function calculateNextService() {
  const now = new Date();
  const nowTime = now.getTime();
  
  // Invalidar cache cada minuto
  if (cachedNextService && (nowTime - cacheTime) < 60000) {
    return cachedNextService;
  }
  
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  const daysOfWeek = today.getDay();
  const currentHour = now.getHours() + now.getMinutes() / 60;
  
  const SUNDAY_TIME = 9.5; // 9:30 AM
  const TUESDAY_TIME = 19; // 7:00 PM
  let nextService = new Date(today);
  
  // Si hoy es domingo
  if (daysOfWeek === 0) {
    // Entre las 8:30 AM y las 9:30 AM: mostrar minutos que faltan
    if (currentHour >= 8.5 && currentHour < SUNDAY_TIME) {
      const minutesUntilService = Math.ceil((SUNDAY_TIME - currentHour) * 60);
      const plural = minutesUntilService === 1 ? 'minuto' : 'minutos';
      cachedNextService = `Hoy · Faltan ${minutesUntilService} ${plural}`;
      cacheTime = nowTime;
      return cachedNextService;
    }
    
    // Antes de las 8:30 AM: mostrar hora del servicio
    if (currentHour < SUNDAY_TIME) {
      nextService.setHours(9, 30, 0, 0);
      cachedNextService = formatServiceDate(nextService);
      cacheTime = nowTime;
      return cachedNextService;
    }
  }
  
  // Si hoy es martes
  if (daysOfWeek === 2) {
    // Entre las 6:00 PM y las 7:00 PM: mostrar minutos que faltan
    if (currentHour >= 18 && currentHour < TUESDAY_TIME) {
      const minutesUntilService = Math.ceil((TUESDAY_TIME - currentHour) * 60);
      const plural = minutesUntilService === 1 ? 'minuto' : 'minutos';
      cachedNextService = `Hoy · Faltan ${minutesUntilService} ${plural}`;
      cacheTime = nowTime;
      return cachedNextService;
    }
    
    // Antes de las 6:00 PM: mostrar hora del servicio
    if (currentHour < TUESDAY_TIME) {
      nextService.setHours(19, 0, 0, 0);
      cachedNextService = formatServiceDate(nextService);
      cacheTime = nowTime;
      return cachedNextService;
    }
  }
  
  // Calcular próximo servicio
  if (daysOfWeek < 2) {
    // Antes del martes: próximo es el martes
    nextService.setDate(today.getDate() + (2 - daysOfWeek));
    nextService.setHours(19, 0, 0, 0);
  } else if (daysOfWeek === 2) {
    // Ya pasó el martes: próximo es el domingo
    nextService.setDate(today.getDate() + (7 - daysOfWeek));
    nextService.setHours(9, 30, 0, 0);
  } else if (daysOfWeek < 7) {
    // Después del martes: próximo es el domingo
    nextService.setDate(today.getDate() + (7 - daysOfWeek));
    nextService.setHours(9, 30, 0, 0);
  }
  
  cachedNextService = formatServiceDate(nextService);
  cacheTime = nowTime;
  return cachedNextService;
}

function formatServiceDate(date) {
  const options = { weekday: 'long', month: 'long', day: 'numeric' };
  const dateStr = new Intl.DateTimeFormat('es-ES', options).format(date);
  const hours = date.getHours();
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const hours12 = hours % 12 || 12;
  const ampm = hours >= 12 ? 'p.m.' : 'a.m.';
  const time = `${hours12}:${minutes} ${ampm}`;
  return `${dateStr.charAt(0).toUpperCase() + dateStr.slice(1)} · ${time}`;
}

const menuToggle = document.querySelector('.menu-toggle');
const nav = document.getElementById('mainNav');
const form = document.getElementById('contactForm');
const formStatus = document.getElementById('formStatus');

// Datos base para eventos de check-in (se puede ampliar luego)
const checkinEvents = {
  principal: {
    id: 'principal',
    title: 'Servicio dominical',
    when: 'Domingo · 9:30 AM',
    where: 'Primer Piso Ferretería Rugama, Mercedes Norte, Heredia, CR',
    mapUrl: 'https://maps.app.goo.gl/cAupyhfBca9pfhcK6',
    note: 'Llega 10 minutos antes para acomodarte con calma.'
  },
  martes: {
    id: 'martes',
    title: 'Estudio bíblico',
    when: 'Martes · 7:00 PM',
    where: 'Primer Piso Ferretería Rugama, Mercedes Norte, Heredia, CR',
    mapUrl: 'https://maps.app.goo.gl/cAupyhfBca9pfhcK6',
    note: 'Trae tu Biblia y cuaderno de notas.'
  }
};

// Actualizar el servicio cuando carga la página
document.addEventListener('DOMContentLoaded', () => {
  const nextServiceEl = document.getElementById('nextService');
  if (nextServiceEl) {
    nextServiceEl.textContent = calculateNextService();
  }

  // Inicializar menú hamburguesa
  if (menuToggle && nav) {
    // Crear overlay
    const overlay = document.createElement('div');
    overlay.className = 'nav-overlay';
    document.body.appendChild(overlay);

    // Inyectar header con branding en el panel móvil
    const mobileHeader = document.createElement('div');
    mobileHeader.className = 'nav__mobile-header';
    mobileHeader.innerHTML = `
      <img src="assets/favicon-192.png" alt="ICPA" width="40" height="40" />
      <div class="nav__mobile-brand">
        <span class="nav__mobile-brand-overline">Iglesia Cristiana</span>
        <span class="nav__mobile-brand-name">Piedra Angular</span>
      </div>
    `;
    nav.insertBefore(mobileHeader, nav.firstChild);

    // Envolver links existentes en un grupo e inyectar iconos SVG
    const navIcons = {
      'Inicio': '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>',
      'Sobre nosotros': '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
      'Ministerios': '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="2" x2="12" y2="22"/><line x1="5" y1="8" x2="19" y2="8"/></svg>',
      'Galería': '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>',
      'Contacto': '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>',
      'Dirección': '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>',
      'Alabanza': '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>',
      'Discipulado': '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>',
      'PETRA': '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>',
      'RocKids': '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/><line x1="9" y1="9" x2="9.01" y2="9"/><line x1="15" y1="9" x2="15.01" y2="9"/></svg>',
      'Misiones': '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>',
      'Piedras Preciosas': '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>'
    };
    const linksGroup = document.createElement('div');
    linksGroup.className = 'nav__links-group';
    Array.from(nav.querySelectorAll(':scope > a')).forEach(a => {
      const text = a.textContent.trim();
      const icon = navIcons[text] || navIcons['Inicio'];
      const iconSpan = document.createElement('span');
      iconSpan.className = 'nav__link-icon';
      iconSpan.innerHTML = icon;
      a.insertBefore(iconSpan, a.firstChild);
      linksGroup.appendChild(a);
    });
    nav.appendChild(linksGroup);

    // Inyectar footer con CTA y redes sociales
    const mobileFooter = document.createElement('div');
    mobileFooter.className = 'nav__mobile-footer';
    mobileFooter.innerHTML = `
      <a class="btn" href="predicaciones.html">Ver predicaciones</a>
      <div class="nav__mobile-socials">
        <a href="https://youtube.com/@iglesiacristianapiedraangu9334" target="_blank" rel="noreferrer" class="nav__mobile-social" aria-label="YouTube">
          <svg viewBox="0 0 24 24"><path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/></svg>
        </a>
        <a href="https://www.instagram.com/piedra_angular.cr" target="_blank" rel="noreferrer" class="nav__mobile-social" aria-label="Instagram">
          <svg viewBox="0 0 24 24"><path d="M7 2h10a5 5 0 0 1 5 5v10a5 5 0 0 1-5 5H7a5 5 0 0 1-5-5V7a5 5 0 0 1 5-5zm5 6.5a4 4 0 1 0 0 8.001A4 4 0 0 0 12 8.5zm4.75-2.25a1.25 1.25 0 1 0 0 2.5 1.25 1.25 0 0 0 0-2.5z"/></svg>
        </a>
        <a href="https://www.facebook.com/profile.php?id=61578581634760" target="_blank" rel="noreferrer" class="nav__mobile-social" aria-label="Facebook">
          <svg viewBox="0 0 24 24"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/></svg>
        </a>
        <a href="https://wa.me/50687838225" target="_blank" rel="noreferrer" class="nav__mobile-social" aria-label="WhatsApp">
          <svg viewBox="0 0 24 24"><path d="M20.52 3.48C18.25 1.23 15.17 0 11.99 0 5.43 0 .16 5.25.16 11.81c0 2.08.54 4.11 1.57 5.9L.16 24l6.35-1.97c1.72.94 3.66 1.43 5.68 1.43 6.56 0 11.83-5.25 11.83-11.81 0-3.15-1.23-6.22-3.47-8.45zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/></svg>
        </a>
      </div>
    `;
    nav.appendChild(mobileFooter);

    function openMenu() {
      nav.classList.add('is-open');
      menuToggle.classList.add('is-active');
      overlay.classList.add('is-visible');
      document.body.style.overflow = 'hidden';
      menuToggle.setAttribute('aria-expanded', 'true');
    }

    function closeMenu() {
      nav.classList.remove('is-open');
      menuToggle.classList.remove('is-active');
      overlay.classList.remove('is-visible');
      document.body.style.overflow = '';
      menuToggle.setAttribute('aria-expanded', 'false');
    }

    menuToggle.addEventListener('click', () => {
      nav.classList.contains('is-open') ? closeMenu() : openMenu();
    });

    overlay.addEventListener('click', closeMenu);

    nav.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', closeMenu);
    });

    // Cerrar con Escape
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && nav.classList.contains('is-open')) closeMenu();
    });
  }

  // Actualizar año en copyright automáticamente
  const copyrightEl = document.getElementById('copyright');
  if (copyrightEl) {
    const currentYear = new Date().getFullYear();
    copyrightEl.textContent = `© ${currentYear} Iglesia Cristiana Piedra Angular. Todos los derechos reservados.`;
  }
    // Reemplazar icono de Instagram por uno más simple (si aparece como SVG problemático)
    const instaSvg = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 2h10a5 5 0 0 1 5 5v10a5 5 0 0 1-5 5H7a5 5 0 0 1-5-5V7a5 5 0 0 1 5-5zm5 6.5a4 4 0 1 0 0 8.001A4 4 0 0 0 12 8.5zm4.75-2.25a1.25 1.25 0 1 0 0 2.5 1.25 1.25 0 0 0 0-2.5z"/></svg>';
    document.querySelectorAll('a.social-icon[aria-label="Instagram"]').forEach(a => {
      try { a.innerHTML = instaSvg; } catch (e) { /* ignore */ }
    });
  // Inicializar sliders en elementos marcados
  try { initSliders(); } catch (e) { /* fail silently */ }
});



// Mapeo de ministerios a URLs
const ministryURLs = {
  'Alabanza': 'alabanza.html',
  'PETRA': 'petra.html',
  'Niños': 'rockids.html',
  'Discipulado': 'discipulado.html',
  'Misiones': 'misiones.html',
  'Piedras Preciosas': 'piedras-preciosas.html'
};

// --- Check-in / Backend ---
const ADMIN_SESSION_KEY = 'icpa-admin-session';
// API base: si se sirve estático (file:// o live-server sin PHP), apunta a producción para que funcione localmente.
// En producción usamos solo el origin para evitar rutas base que rompan los endpoints.
const _isStaticDev = window.location.protocol === 'file:' || /:(5500|5501|3000|5173)/.test(window.location.host);
const PROD_API = 'https://www.piedraangularcr.org';
const API_URL = _isStaticDev ? PROD_API : window.location.origin;

function getAuthToken() {
  return localStorage.getItem(ADMIN_SESSION_KEY) || '';
}

async function safeResponseJSON(res) {
  if (!res.ok) throw new Error('Request failed: ' + res.status);
  const txt = await res.text();
  try {
    return JSON.parse(txt);
  } catch (e) {
    try {
      const firstBrace = txt.indexOf('{');
      const firstBracket = txt.indexOf('[');
      let start = -1;
      if (firstBrace !== -1 && firstBracket !== -1) start = Math.min(firstBrace, firstBracket);
      else if (firstBrace !== -1) start = firstBrace;
      else start = firstBracket;
      
      if (start >= 0) return JSON.parse(txt.substring(start));
    } catch (e2) {
      console.error('Parse failed:', e2, 'Raw:', txt);
    }
    throw new Error('Invalid JSON response');
  }
}

async function fetchRemoteCheckins() {
  const token = getAuthToken();
  const headers = token ? { Authorization: `Bearer ${token}` } : {};
  // Forzar nunca usar caché (cache-bust con timestamp)
  const url = `${API_URL}/api/checkins.php?_=${Date.now()}`;
  const res = await fetch(url, { cache: 'no-store', headers });
  return safeResponseJSON(res);
}

async function saveRemoteCheckin(record) {
  const res = await fetch(`${API_URL}/api/checkins.php`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(record),
  });
  return safeResponseJSON(res);
}

async function updateRemoteCheckin(id, updates) {
  const token = getAuthToken();
  const res = await fetch(`${API_URL}/api/checkins.php`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ id, ...updates }),
  });
  return safeResponseJSON(res);
}

async function deleteRemoteCheckin(id) {
  const token = getAuthToken();
  const url = `${API_URL}/api/checkins.php?id=${encodeURIComponent(id)}&_=${Date.now()}`;
  const res = await fetch(url, {
    method: 'DELETE',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    cache: 'no-store',
  });
  return safeResponseJSON(res);
}

function formatTime(iso) {
  try {
    return new Date(iso).toLocaleTimeString('es-CR', { hour: '2-digit', minute: '2-digit' });
  } catch (e) {
    return '';
  }
}

async function renderCheckinTable(eventId) {
  const tbody = document.getElementById('checkinTableBody');
  const totalEl = document.getElementById('checkinTotals');
  const statsEl = document.getElementById('checkinStats');
  if (!tbody) return;

  let rows = [];
  try {
    rows = (await fetchRemoteCheckins()).filter((c) => c.eventId === eventId);
  } catch (e) {
    tbody.innerHTML = '<tr><td colspan="4" class="muted">No se pudo cargar desde el servidor.</td></tr>';
    if (totalEl) totalEl.textContent = 'Total personas: 0';
    if (statsEl) statsEl.textContent = 'Personas registradas: 0';
    return;
  }

  rows = rows.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

  if (!rows.length) {
    tbody.innerHTML = '<tr><td colspan="4" class="muted">Sin registros todavía.</td></tr>';
    if (totalEl) totalEl.textContent = 'Total personas: 0';
    if (statsEl) statsEl.textContent = 'Personas registradas: 0';
    return;
  }

  const totalPeople = rows.reduce((acc, curr) => acc + 1 + (Number(curr.guests) || 0), 0);
  if (totalEl) totalEl.textContent = `Total personas: ${totalPeople}`;
  if (statsEl) statsEl.textContent = `Personas registradas: ${totalPeople}`;

  tbody.innerHTML = rows
    .map((row) => {
      const guests = Number(row.guests) || 0;
      return `<tr><td>${row.name || ''}</td><td>${row.contact || ''}</td><td>${guests}</td><td>${formatTime(row.timestamp)}</td></tr>`;
    })
    .join('');
}

function renderMemberList() {
  const container = document.getElementById('memberList');
  if (!container) return;

  const members = {};

  const fragment = Object.entries(members)
    .map(([team, list]) => {
      const names = list.map((name) => `<span class="tag" style="margin:4px 6px 4px 0; display:inline-block;">${name}</span>`).join('');
      return `<div style="margin-bottom:12px;"><strong>${team}</strong><div style="margin-top:6px;">${names}</div></div>`;
    })
    .join('');

  container.innerHTML = fragment || '<p class="muted">Agrega miembros para verlos aquí.</p>';
}

function renderCheckinStats(eventId) {
  renderCheckinTable(eventId);
}

function isLoggedIn() {
  return Boolean(localStorage.getItem(ADMIN_SESSION_KEY));
}

function setLoggedIn(token) {
  if (token) {
    localStorage.setItem(ADMIN_SESSION_KEY, token);
  } else {
    localStorage.removeItem(ADMIN_SESSION_KEY);
  }
}

function openExportDoc(html, filename = 'reporte.html') {
  const blob = new Blob([html], { type: 'text/html' });
  const url = URL.createObjectURL(blob);
  const win = window.open(url, '_blank');
  if (!win) {
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    alert('Popup bloqueado: se descargó el reporte.');
  } else {
    win.onload = () => {
      try { win.print(); } catch (e) { /* ignore */ }
    };
  }
}

async function exportCheckinsAsPdf(eventId) {
  let checkins = [];
  try {
    checkins = (await fetchRemoteCheckins()).filter((c) => c.eventId === eventId);
  } catch (e) {
    alert('No se pudo exportar: servidor no disponible.');
    return;
  }

  const total = checkins.reduce((acc, c) => acc + 1 + (Number(c.guests) || 0), 0);

  const rows = checkins
    .map((c, idx) => {
      const guests = Number(c.guests) || 0;
      return `<tr><td>${idx + 1}</td><td>${c.name || ''}</td><td>${c.contact || ''}</td><td>${guests}</td><td>${formatTime(c.timestamp)}</td></tr>`;
    })
    .join('');

  const html = `<!doctype html><html><head><meta charset="UTF-8"><title>Reporte de check-in</title>
    <style>
      body { font-family: "Inter", Arial, sans-serif; padding: 20px; }
      h1 { margin-bottom: 6px; }
      p { margin: 4px 0 14px; }
      table { width: 100%; border-collapse: collapse; }
      th, td { border: 1px solid #d0d7de; padding: 8px 10px; text-align: left; }
      th { background: #f6f8fa; }
    </style>
  </head><body>
    <h1>Reporte de check-in</h1>
    <p>Evento: ${eventId}</p>
    <p>Total personas: ${total}</p>
    <table>
      <thead><tr><th>#</th><th>Nombre</th><th>Teléfono</th><th>Acompañantes</th><th>Hora</th></tr></thead>
      <tbody>${rows || '<tr><td colspan="5">Sin registros.</td></tr>'}</tbody>
    </table>
    <script>window.print(); setTimeout(() => window.close(), 500);</script>
  </body></html>`;

  openExportDoc(html, 'reporte-checkin.html');
}

function initCheckin() {
  const loginForm = document.getElementById('loginForm');
  const loginStatus = document.getElementById('loginStatus');
  const loginView = document.getElementById('loginView');
  const adminView = document.getElementById('adminView');
  const formEl = document.getElementById('checkinForm');

  if (!loginForm && !formEl) return;

  const params = new URLSearchParams(window.location.search);
  const eventId = params.get('event') || 'principal';
  const eventData = checkinEvents[eventId] || checkinEvents.principal;

  const titleEl = document.getElementById('checkinTitle');
  const subtitleEl = document.getElementById('checkinSubtitle');
  const whenEl = document.getElementById('checkinWhen');
  const whereEl = document.getElementById('checkinWhere');
  const noteEl = document.getElementById('checkinNote');
  const qrImg = document.getElementById('checkinQr');
  const eventIdField = document.getElementById('eventId');

  if (titleEl) titleEl.textContent = eventData.title;
  if (subtitleEl) subtitleEl.textContent = `Confirma tu asistencia para ${eventData.when}`;
  if (whenEl) whenEl.textContent = eventData.when;
  if (whereEl) whereEl.textContent = eventData.where;
  if (noteEl) noteEl.textContent = eventData.note;
  if (eventIdField) eventIdField.value = eventData.id;

  if (qrImg) {
    const baseUrl = window.location.origin === 'file://'
      ? window.location.href.split('?')[0]
      : `${window.location.origin}${window.location.pathname}`;
    const shareUrl = `${baseUrl}?event=${eventData.id}`;
    qrImg.src = `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(shareUrl)}`;
    qrImg.alt = `QR de check-in para ${eventData.title}`;
  }

  function showAdmin() {
    if (loginView) loginView.classList.add('is-hidden');
    if (adminView) {
      adminView.classList.remove('is-hidden');
      adminView.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    renderMemberList();
    renderCheckinStats(eventData.id);
  }

  if (isLoggedIn()) {
    showAdmin();
  }

  if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = loginForm.loginEmail?.value.trim().toLowerCase();
      const pwd = loginForm.loginPassword?.value.trim();

      if (!email || !pwd) {
        if (loginStatus) {
          loginStatus.textContent = 'Completa correo y contraseña.';
          loginStatus.className = 'form__status form__status--error is-visible';
        }
        return;
      }

      try {
        const res = await fetch(`${API_URL}/api/login.php`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password: pwd }),
        });
        const data = await safeResponseJSON(res);
        setLoggedIn(data.token);
        if (loginStatus) {
          loginStatus.textContent = 'Acceso concedido.';
          loginStatus.className = 'form__status form__status--success is-visible';
        }
        showAdmin();
      } catch (err) {
        console.error(err);
        if (loginStatus) {
          loginStatus.textContent = 'Error: ' + err.message;
          loginStatus.className = 'form__status form__status--error is-visible';
        }
      }
    });
  }

  if (!formEl) return;

  const statusEl = document.getElementById('checkinStatus');
  const exportBtn = document.getElementById('exportPdfBtn');

  formEl.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = formEl.elements['name']?.value.trim();
    const contact = formEl.elements['contact']?.value.trim();
    const guestsRaw = formEl.elements['guests']?.value;
    const guests = guestsRaw ? Math.max(0, Number(guestsRaw)) : 0;

    if (!name || !contact) {
      if (statusEl) {
        statusEl.textContent = 'Nombre y teléfono son obligatorios.';
        statusEl.classList.add('form__status--error', 'is-visible');
        statusEl.classList.remove('form__status--success');
      }
      return;
    }

    const record = {
      id: `chk-${Date.now()}`,
      eventId: eventData.id,
      name,
      contact,
      guests,
      timestamp: new Date().toISOString(),
    };

    try {
      await saveRemoteCheckin(record);
      if (statusEl) {
        statusEl.textContent = '¡Listo! Registro guardado en el servidor.';
        statusEl.classList.remove('form__status--error');
        statusEl.classList.add('form__status--success', 'is-visible');
      }
      formEl.reset();
      renderCheckinStats(eventData.id);
    } catch (err) {
      if (statusEl) {
        statusEl.textContent = 'No se pudo guardar en el servidor. Intenta de nuevo.';
        statusEl.classList.add('form__status--error', 'is-visible');
        statusEl.classList.remove('form__status--success');
      }
    }
  });

  if (exportBtn) {
    exportBtn.addEventListener('click', () => {
      exportCheckinsAsPdf(eventData.id);
    });
  }

  renderCheckinStats(eventData.id);
}
async function renderControlTable() {
  const tbody = document.getElementById('controlTableBody');
  const totalEl = document.getElementById('controlTotal');
  const newEl = document.getElementById('controlNew');

  if (!tbody) return;

  let rows = [];
  try {
    rows = await fetchRemoteCheckins();
  } catch (e) {
    tbody.innerHTML = '<tr><td colspan="7" class="muted">No se pudo cargar desde el servidor.</td></tr>';
    if (totalEl) totalEl.textContent = 'Total personas: 0';
    if (newEl) newEl.textContent = 'Nuevos: 0';
    return;
  }

  rows = rows.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

  if (!rows.length) {
    tbody.innerHTML = '<tr><td colspan="7" class="muted">Sin registros todavía.</td></tr>';
    if (totalEl) totalEl.textContent = 'Total personas: 0';
    if (newEl) newEl.textContent = 'Nuevos: 0';
    return;
  }

  const totalPeople = rows.reduce((acc, curr) => acc + 1 + (Number(curr.guests) || 0), 0);
  const totalNew = rows.reduce((acc, curr) => acc + (curr.isNew ? 1 : 0), 0);

  if (totalEl) totalEl.textContent = `Total personas: ${totalPeople}`;
  if (newEl) newEl.textContent = `Nuevos: ${totalNew}`;

  tbody.innerHTML = rows
    .map((row, idx) => {
      const guests = Number(row.guests) || 0;
      const isNew = row.isNew ? 'Sí' : 'No';
      return `
        <tr data-id="${row.id}">
          <td>${idx + 1}</td>
          <td>${row.name || ''}</td>
          <td>${row.contact || ''}</td>
          <td>${isNew}</td>
          <td>${guests}</td>
          <td>${formatTime(row.timestamp)}</td>
          <td>
            <button class="btn btn--sm btn--outline" data-action="edit">Editar</button>
            <button class="btn btn--sm btn--ghost" data-action="delete">Borrar</button>
          </td>
        </tr>`;
    })
    .join('');

  tbody.onclick = async (ev) => {
    const btn = ev.target.closest('button[data-action]');
    if (!btn) return;
    const tr = btn.closest('tr');
    const id = tr?.dataset?.id;
    if (!id) return;

    if (btn.dataset.action === 'delete') {
      const sure = confirm('¿Borrar este registro?');
      if (!sure) return;
      try {
        await deleteRemoteCheckin(id);
        await renderControlTable();
      } catch (e) {
        alert('No se pudo borrar.');
      }
      return;
    }

    if (btn.dataset.action === 'edit') {
      const tds = tr.querySelectorAll('td');
      const current = {
        name: tds[1]?.textContent?.trim() || '',
        contact: tds[2]?.textContent?.trim() || '',
        isNew: (tds[3]?.textContent?.trim() || '').toLowerCase().startsWith('s'),
        guests: Number(tds[4]?.textContent?.trim() || 0) || 0,
      };

      const name = prompt('Nombre', current.name) || current.name;
      const contact = prompt('Teléfono', current.contact) || current.contact;
      const guests = Number(prompt('Acompañantes', current.guests) || current.guests) || 0;
      const isNew = confirm('¿Marcar como nuevo? Aceptar = Sí, Cancelar = No') ? true : false;

      try {
        await updateRemoteCheckin(id, { name, contact, guests, isNew });
        await renderControlTable();
      } catch (e) {
        alert('No se pudo actualizar.');
      }
    }
  };
}

async function exportControlPdf() {
  let checkins = [];
  try {
    checkins = await fetchRemoteCheckins();
  } catch (e) {
    alert('No se pudo exportar: servidor no disponible.');
    return;
  }
  const total = checkins.reduce((acc, c) => acc + 1 + (Number(c.guests) || 0), 0);
  const totalNew = checkins.reduce((acc, c) => acc + (c.isNew ? 1 : 0), 0);

  const rows = checkins
    .map((c, idx) => {
      const guests = Number(c.guests) || 0;
      const isNew = c.isNew ? 'Sí' : 'No';
      return `<tr><td>${idx + 1}</td><td>${c.name || ''}</td><td>${c.contact || ''}</td><td>${isNew}</td><td>${guests}</td><td>${formatTime(c.timestamp)}</td></tr>`;
    })
    .join('');

  const html = `<!doctype html><html><head><meta charset="UTF-8"><title>Reporte de asistencia</title>
    <style>
      body { font-family: "Inter", Arial, sans-serif; padding: 20px; }
      h1 { margin-bottom: 6px; }
      p { margin: 4px 0 14px; }
      table { width: 100%; border-collapse: collapse; }
      th, td { border: 1px solid #d0d7de; padding: 8px 10px; text-align: left; }
      th { background: #f6f8fa; }
    </style>
  </head><body>
    <h1>Reporte de asistencia</h1>
    <p>Total personas: ${total}</p>
    <p>Nuevos: ${totalNew}</p>
    <table>
      <thead><tr><th>#</th><th>Nombre</th><th>Teléfono</th><th>¿Nuevo?</th><th>Acompañantes</th><th>Hora</th></tr></thead>
      <tbody>${rows || '<tr><td colspan="6">Sin registros.</td></tr>'}</tbody>
    </table>
    <script>window.print(); setTimeout(() => window.close(), 500);</script>
  </body></html>`;

  openExportDoc(html, 'reporte-asistencia.html');
}

function initAsistencia() {
  const formEl = document.getElementById('asistenciaForm');
  if (!formEl) return;

  const statusEl = document.getElementById('asistenciaStatus');

  formEl.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = formEl.elements['name']?.value.trim();
    const contact = formEl.elements['contact']?.value.trim();
    const isNewValue = formEl.elements['isNew']?.value || 'no';
    const isNew = isNewValue === 'si';
    const guestsRaw = formEl.elements['guests']?.value;
    const guests = guestsRaw ? Math.max(0, Number(guestsRaw)) : 0;

    if (!name || !contact) {
      if (statusEl) {
        statusEl.textContent = 'Nombre y teléfono son obligatorios.';
        statusEl.className = 'form__status form__status--error is-visible';
      }
      return;
    }

    const record = {
      id: `chk-${Date.now()}`,
      eventId: 'asistencia',
      name,
      contact,
      isNew,
      guests,
      timestamp: new Date().toISOString()
    };

    try {
      await saveRemoteCheckin(record);
      if (statusEl) {
        statusEl.textContent = 'Registro recibido. ¡Gracias por asistir!';
        statusEl.className = 'form__status form__status--success is-visible';
      }
      formEl.reset();
    } catch (err) {
      if (statusEl) {
        statusEl.textContent = 'No se pudo guardar en el servidor. Intenta de nuevo.';
        statusEl.className = 'form__status form__status--error is-visible';
      }
    }
  });
}

function initAdminLogin() {
  const formEl = document.getElementById('adminLoginForm');
  const statusEl = document.getElementById('adminLoginStatus');
  if (!formEl) return;

  // Siempre pedir credenciales al entrar a admin
  setLoggedIn(null);

  formEl.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = formEl.adminEmail?.value.trim().toLowerCase();
    const pwd = formEl.adminPassword?.value.trim();

    if (!email || !pwd) {
      if (statusEl) {
        statusEl.textContent = 'Completa correo y contraseña.';
        statusEl.className = 'form__status form__status--error is-visible';
      }
      return;
    }

    try {
      const res = await fetch(`${API_URL}/api/login.php`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password: pwd }),
      });
      const data = await safeResponseJSON(res);
      setLoggedIn(data.token);
      if (statusEl) {
        statusEl.textContent = 'Acceso concedido. Redirigiendo...';
        statusEl.className = 'form__status form__status--success is-visible';
      }
      setTimeout(() => { window.location.href = 'control.html'; }, 350);
    } catch (err) {
      if (statusEl) {
        statusEl.textContent = 'Error: ' + err.message;
        statusEl.className = 'form__status form__status--error is-visible';
      }
    }
  });
}

async function initControl() {
  const table = document.getElementById('controlTableBody');
  if (!table) return;

  if (!isLoggedIn()) {
    window.location.href = 'admin.html';
    return;
  }

  await renderControlTable();

  const exportBtn = document.getElementById('controlExportBtn');
  if (exportBtn) {
    exportBtn.addEventListener('click', () => exportControlPdf());
  }

  const clearBtn = document.getElementById('clearAllBtn');
  if (clearBtn) {
    clearBtn.addEventListener('click', async () => {
      if (!confirm('¿Seguro que deseas borrar TODOS los registros de asistencia? Esta acción no se puede deshacer.')) return;

      // Desactivar botón y mostrar estado, pero NO limpiar la tabla hasta recibir confirmación
      clearBtn.disabled = true;
      const previousText = clearBtn.textContent;
      clearBtn.textContent = 'Limpiando...';
      let statusMsg = document.getElementById('clearStatusMsg');
      if (!statusMsg) {
        statusMsg = document.createElement('span');
        statusMsg.id = 'clearStatusMsg';
        statusMsg.style.marginLeft = '12px';
        statusMsg.style.fontWeight = 'bold';
        clearBtn.parentNode.appendChild(statusMsg);
      }
      try {
        const token = getAuthToken();
        const url = `${API_URL}/api/checkins.php?all=1&_=${Date.now()}`;
        const res = await fetch(url, {
          method: 'DELETE',
          headers: token ? { Authorization: `Bearer ${token}` } : {},
          cache: 'no-store',
        });
        await safeResponseJSON(res);
        // Forzar recarga de la tabla desde el servidor y actualizar vista
        await renderControlTable();
        statusMsg.textContent = '✔ Lista borrada con éxito';
        statusMsg.style.color = '#1a7f37';
        setTimeout(() => { statusMsg.textContent = ''; }, 3500);
      } catch (e) {
        statusMsg.textContent = 'No se pudo limpiar la lista: ' + (e.message || e);
        statusMsg.style.color = '#b91c1c';
        setTimeout(() => { statusMsg.textContent = ''; }, 5000);
      } finally {
        clearBtn.disabled = false;
        clearBtn.textContent = previousText || 'Limpiar lista';
      }
    });
  }

  const logoutBtn = document.getElementById('logoutBtn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', () => {
      setLoggedIn(null);
window.location.href = 'admin.html';
    });
  }
}

/* Slider initializer for elements marked with data-slider="true" */
function initSliders() {
  const galleries = document.querySelectorAll('[data-slider="true"]');
  if (!galleries.length) return;

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  galleries.forEach((gallery) => {
    if (gallery.dataset._inited) return;
    gallery.dataset._inited = '1';

    // prefer explicit gallery__item, otherwise use direct children as slides
    let items = Array.from(gallery.querySelectorAll('.gallery__item'));
    if (!items.length) {
      // collect direct children that look like slides (exclude controls/dots/track)
      items = Array.from(gallery.querySelectorAll(':scope > *')).filter((el) => {
        return !el.classList.contains('slider-controls') && !el.classList.contains('slider-dots') && !el.classList.contains('gallery__track');
      });
    }
    if (!items.length) return;

    // make items focusable and inject responsive <img> from inline --photo when present
    items.forEach((item) => {
      item.tabIndex = 0;
      if (!item.querySelector('img')) {
        const inlineStyle = item.getAttribute('style') || '';
        const m = inlineStyle.match(/--photo:\s*url\(['"]?(.*?)['"]?\)/i);
        if (m && m[1]) {
          try {
            const img = document.createElement('img');
            img.className = 'gallery__img';
            img.src = m[1];
            img.loading = 'lazy';
            img.alt = item.dataset.ministry || '';
            item.insertBefore(img, item.firstChild);
            // remove the inline custom property so background doesn't duplicate
            item.style.removeProperty('--photo');
          } catch (e) {
            // ignore failures creating images
          }
        }
      }
    });

    // wrap items in track (avoid double-wrap)
    let track = gallery.querySelector('.gallery__track');
    if (!track) {
      track = document.createElement('div');
      track.className = 'gallery__track';
      items.forEach((it) => track.appendChild(it));
      gallery.appendChild(track);
    }

    // controls (create once)
    if (!gallery.querySelector('.slider-controls')) {
      const controls = document.createElement('div');
      controls.className = 'slider-controls';
      const prevBtn = document.createElement('button');
      prevBtn.type = 'button';
      prevBtn.className = 'slider-prev';
      prevBtn.setAttribute('aria-label', 'Anterior');
      prevBtn.innerHTML = '‹';
      const nextBtn = document.createElement('button');
      nextBtn.type = 'button';
      nextBtn.className = 'slider-next';
      nextBtn.setAttribute('aria-label', 'Siguiente');
      nextBtn.innerHTML = '›';
      controls.appendChild(prevBtn);
      controls.appendChild(nextBtn);
      gallery.appendChild(controls);
    }

    // dots
    if (!gallery.querySelector('.slider-dots')) {
      const dotsWrap = document.createElement('div');
      dotsWrap.className = 'slider-dots';
      gallery.appendChild(dotsWrap);
    }

    const dotsWrap = gallery.querySelector('.slider-dots');

    let index = 0;
    let visible = 1;
    let maxIndex = Math.max(0, items.length - visible);
    let autoTimer = null;
    let isHover = false;
    const GAP = 14; // gap in CSS
    const centerMode = gallery.dataset.sliderMode === 'center';

    function recalc() {
      const itemRect = items[0].getBoundingClientRect();
      const galleryWidth = gallery.clientWidth;
      if (centerMode) {
        visible = 1;
        maxIndex = Math.max(0, items.length - 1);
      } else {
        visible = Math.max(1, Math.floor(galleryWidth / (itemRect.width + 0.5)));
        maxIndex = Math.max(0, items.length - visible);
      }
      if (index > maxIndex) index = maxIndex;
      buildDots();
      update();
    }

    function buildDots() {
      dotsWrap.innerHTML = '';
      const pages = centerMode ? (items.length) : (maxIndex + 1);
      for (let i = 0; i < pages; i++) {
        const b = document.createElement('button');
        b.type = 'button';
        if (i === index) b.classList.add('is-active');
        b.addEventListener('click', () => { index = i; update(); resetAutoplay(); });
        dotsWrap.appendChild(b);
      }
    }

    function update() {
      const itemRect = items[0].getBoundingClientRect();
      const itemW = itemRect.width + GAP;
      let translate = 0;
      if (centerMode) {
        const galleryW = gallery.clientWidth;
        const centerOffset = (galleryW - itemRect.width) / 2;
        translate = -index * itemW + centerOffset;
      } else {
        translate = -index * itemW;
      }
      // add animating class to enable blur effect during transition
      gallery.classList.add('is-animating');
      // apply transform (this will trigger CSS transition)
      track.style.transform = `translateX(${translate}px)`;
      // update dots active
      Array.from(dotsWrap.children).forEach((b, i) => b.classList.toggle('is-active', i === index));
      // mark active slide for styling and ensure focused slide is in view
      items.forEach((el, i) => el.classList.toggle('is-active', i === index));

      // remove animating class when transition ends (or fallback timeout)
      const onEnd = () => {
        gallery.classList.remove('is-animating');
        track.removeEventListener('transitionend', onEnd);
        if (gallery._animTimeout) { clearTimeout(gallery._animTimeout); gallery._animTimeout = null; }
      };
      track.addEventListener('transitionend', onEnd);
      if (gallery._animTimeout) clearTimeout(gallery._animTimeout);
      gallery._animTimeout = setTimeout(() => { gallery.classList.remove('is-animating'); }, 900);
    }

    function prev() {
      index = Math.max(0, index - 1);
      update();
      resetAutoplay();
    }

    function next() {
      index = Math.min(maxIndex, index + 1);
      if (index >= maxIndex) index = (index === maxIndex ? 0 : index);
      update();
      resetAutoplay();
    }

    const prevBtn = gallery.querySelector('.slider-prev');
    const nextBtn = gallery.querySelector('.slider-next');
    prevBtn && prevBtn.addEventListener('click', prev);
    nextBtn && nextBtn.addEventListener('click', next);

    // autoplay
    function startAutoplay() {
      if (prefersReduced) return;
      stopAutoplay();
      autoTimer = setInterval(() => {
        if (!isHover) {
          index = index >= maxIndex ? 0 : index + 1;
          update();
        }
      }, 3500);
    }

    function stopAutoplay() {
      if (autoTimer) { clearInterval(autoTimer); autoTimer = null; }
    }

    function resetAutoplay() {
      stopAutoplay();
      startAutoplay();
    }

    // pause on hover/focus
    gallery.addEventListener('mouseenter', () => { isHover = true; stopAutoplay(); });
    gallery.addEventListener('mouseleave', () => { isHover = false; startAutoplay(); });
    gallery.addEventListener('focusin', () => { isHover = true; stopAutoplay(); });
    gallery.addEventListener('focusout', () => { isHover = false; startAutoplay(); });

    // keyboard navigation: left/right when gallery focused
    gallery.tabIndex = 0;
    gallery.setAttribute('role', 'region');
    gallery.setAttribute('aria-label', gallery.getAttribute('aria-label') || 'Galería deslizante');
    gallery.addEventListener('keydown', (ev) => {
      if (ev.key === 'ArrowLeft') { ev.preventDefault(); prev(); }
      if (ev.key === 'ArrowRight') { ev.preventDefault(); next(); }
    });

    // focus on individual slides sets index
    items.forEach((it, ii) => {
      it.addEventListener('focus', () => { index = ii; update(); });
    });

    // touch / swipe support
    let startX = 0;
    let deltaX = 0;
    gallery.addEventListener('touchstart', (ev) => {
      startX = ev.touches[0].clientX;
      deltaX = 0;
      stopAutoplay();
    }, { passive: true });
    gallery.addEventListener('touchmove', (ev) => {
      deltaX = ev.touches[0].clientX - startX;
    }, { passive: true });
    gallery.addEventListener('touchend', () => {
      if (Math.abs(deltaX) > 40) {
        if (deltaX < 0) next(); else prev();
      }
      deltaX = 0;
      startAutoplay();
    });

    // resize handling
    const onResize = debounce(() => recalc(), 120);
    window.addEventListener('resize', onResize);

    // initial setup
    // ensure track has will-change for smooth animation
    track.style.transition = prefersReduced ? 'none' : 'transform 0.48s cubic-bezier(.22,.94,.35,1)';
    track.style.willChange = 'transform';
    // small timeout to allow layout
    setTimeout(() => {
      recalc();
      startAutoplay();
    }, 50);
  });
}

// Manejo del formulario de contacto: validación + envío AJAX sin redirección
if (form) {
  form.addEventListener('submit', async (event) => {
    event.preventDefault();

    const nombre = form.nombre.value.trim();
    const correo = form.email.value.trim();
    const telefono = form.phone.value.trim();
    const ministerio = form.ministerio.value;
    const mensaje = form.message.value.trim();

    // Validaciones básicas antes de enviar
    if (!nombre || !correo || !ministerio || !mensaje) {
      showStatus('Por favor completa todos los campos obligatorios.', false);
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(correo)) {
      showStatus('Ingresa un correo electrónico válido.', false);
      return;
    }

    const submitBtn = form.querySelector('button[type="submit"]');
    const originalText = submitBtn ? submitBtn.textContent : '';
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Enviando...';
    }

    try {
      const response = await fetch('https://formsubmit.co/ajax/dereckvargas500@gmail.com', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify({
          nombre: nombre,
          email: correo,
          phone: telefono,
          ministerio: ministerio,
          message: mensaje,
        }),
      });

      if (response.ok) {
        showStatus(`¡Gracias, ${nombre}! Hemos recibido tu mensaje.`, true);
        form.reset();
      } else {
        showStatus('Error al enviar. Intenta nuevamente.', false);
      }
    } catch (error) {
      console.error('Error al enviar el formulario:', error);
      showStatus('Error de conexión. Intenta nuevamente.', false);
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = originalText;
      }
    }
  });
}

function showStatus(text, success) {
  formStatus.textContent = text;
  formStatus.className = 'form__status is-visible ' + (success ? 'form__status--success' : 'form__status--error');
}

// Cerrar nav en mobile cuando se da resize
const mobileMedia = window.matchMedia('(min-width: 961px)');
mobileMedia.addEventListener('change', (e) => {
  if (e.matches && nav && nav.classList.contains('is-open')) {
    nav.classList.remove('is-open');
    nav.style.display = '';
    document.body.style.overflow = '';
    if (menuToggle) menuToggle.classList.remove('is-active');
    const overlay = document.querySelector('.nav-overlay');
    if (overlay) overlay.classList.remove('is-visible');
  }
});

// ===== CALENDARIO DE EVENTOS =====

const eventsData = {
  // Enero
  '2026-01-07': { title: 'Discipulado', time: '7:00PM', description: 'Reunión de discipulado' },
  '2026-01-08': { title: 'Oración', time: '7:00PM', description: 'Reunión de oración' },
  '2026-01-10': { title: 'PETRA', time: '4:30PM', description: 'Reunión de jóvenes PETRA' },
  '2026-01-12': { title: 'Oración', time: '7:00PM', description: 'Reunión de oración' },
  '2026-01-14': { title: 'Discipulado', time: '7:00PM', description: 'Reunión de discipulado' },
  '2026-01-15': { title: 'Música y Visitación', time: '7:00PM', description: 'Ensayo de música y salida de visitación' },
  '2026-01-21': { title: 'Discipulado', time: '7:00PM', description: 'Reunión de discipulado' },
  '2026-01-22': { title: 'Oración', time: '7:00PM', description: 'Reunión de oración' },
  '2026-01-23': { title: 'Piedras Preciosas', time: '7:00PM', description: 'Reunión del ministerio Piedras Preciosas' },
  '2026-01-24': { title: 'Instituto', time: '8:00AM', description: 'Clases del instituto' },
  '2026-01-25': { title: 'Ensayo Coro y Teatro Negro', time: '12:00PM', description: 'Ensayo de coro y teatro negro' },
  '2026-01-28': { title: 'Discipulado', time: '7:00PM', description: 'Reunión de discipulado' },
  '2026-01-29': { title: 'Música', time: '7:00PM', description: 'Ensayo de música' },
  '2026-01-31': { title: 'Núcleo', time: 'Por definir', description: 'Reunión de núcleo' },
  
  // Febrero
  '2026-02-04': { title: 'Discipulado', time: '7:00PM', description: 'Reunión de discipulado' },
  '2026-02-05': { title: 'Oración', time: '7:00PM', description: 'Reunión de oración' },
  '2026-02-07': { title: 'PETRA y Danza', time: 'PETRA: 4:30PM - Danza: 1:30PM', description: 'Reunión de jóvenes PETRA y ensayo de danza' },
  '2026-02-09': { title: 'Oración', time: '7:00PM', description: 'Reunión de oración' },
  '2026-02-11': { title: 'Discipulado', time: '7:00PM', description: 'Reunión de discipulado' },
  '2026-02-12': { title: 'Música y Visitación', time: '7:00PM', description: 'Ensayo de música y salida de visitación' },
  '2026-02-13': { title: 'Matrimonios', time: 'Por definir', description: 'Reunión del ministerio de matrimonios' },
  '2026-02-15': { title: 'Evangelismo', time: '5:00PM', description: 'Salida de evangelismo' },
  '2026-02-18': { title: 'Discipulado', time: '7:00PM', description: 'Reunión de discipulado' },
  '2026-02-19': { title: 'Oración', time: '7:00PM', description: 'Reunión de oración' },
  '2026-02-20': { title: 'Piedras Preciosas', time: '7:00PM', description: 'Reunión del ministerio Piedras Preciosas' },
  '2026-02-21': { title: 'Instituto', time: '8:00AM', description: 'Clases del instituto' },
  '2026-02-22': { title: 'Ensayo Coro y Teatro Negro', time: '12:00PM', description: 'Ensayo de coro y teatro negro' },
  '2026-02-25': { title: 'Discipulado', time: '7:00PM', description: 'Reunión de discipulado' },
  '2026-02-26': { title: 'Música', time: '7:00PM', description: 'Ensayo de música' },
  '2026-02-28': { title: 'Florece', time: 'Por definir', description: 'Evento especial Florece' },

  // Marzo
  '2026-03-04': { title: 'Discipulado', time: '7:00PM', description:'Reunión de discipulado' },
  '2026-03-05': { title: 'Oración', time: '7:00PM', description:'Reunión de Oración' },
  '2026-03-07': { title: 'PETRA y Danza', time: 'PETRA: 4:30PM - Danza: 1:30PM', description: 'Reunión de jóvenes PETRA y ensayo de danza' },
  '2026-03-09': { title: 'Oración', time: '7:00PM', description:'Reunión de Oración' },
  '2026-03-11': { title: 'Discipulado', time: '7:00PM', description:'Reunión de discipulado' },
  '2026-03-12': { title: 'Música y Visitación', time: '7:00PM', description: 'Ensayo de música y salida de visitación' },
  '2026-03-18': { title: 'Discipulado', time: '7:00PM', description:'Reunión de discipulado' },
  '2026-03-19': { title: 'Oración', time: '7:00PM', description:'Reunión de Oración' },
  '2026-03-20': { title: 'Piedras Preciosas', time: '7:00PM', description: 'Reunión del ministerio Piedras Preciosas' },
  '2026-03-21': { title: 'Instituto', time: '8:00AM', description: 'Clases del instituto' },
  '2026-03-22': { title: 'Ensayo Coro y Teatro Negro', time: '12:00PM', description: 'Ensayo de coro y teatro negro' },
  '2026-03-25': { title: 'Discipulado', time: '7:00PM', description:'Reunión de discipulado' },
  '2026-03-26': { title: 'Música', time: '7:00PM', description: 'Ensayo de música' },
  '2026-03-28': { title: 'Núcleo', time: 'Por definir', description: 'Reunión de jóvenes hombres' },
  '2026-03-29': { title: 'Evangelismo', time: '5:00PM', description:'Evangelismo' },

  // Abril
  '2026-04-01': { title: 'Discipulado', time: '7:00PM', description: 'Reunión de discipulado' },
  '2026-04-02': { title: 'Oración', time: '7:00PM', description: 'Reunión de oración' },
  '2026-04-05': { title: 'Culto de resurrección', time: '9:30AM', description: 'Servicio especial de resurrección' },
  '2026-04-08': { title: 'Discipulado', time: '7:00PM', description: 'Reunión de discipulado' },
  '2026-04-09': { title: 'Música', time: '7:00PM', description: 'Ensayo de música' },
  '2026-04-11': { title: 'PETRA y Danza', time: 'PETRA: 4:30PM - Danza: 1:30PM', description: 'Reunión de jóvenes PETRA y ensayo de danza' },
  '2026-04-13': { title: 'Oración', time: '7:00PM', description: 'Reunión de oración' },
  '2026-04-15': { title: 'Discipulado', time: '7:00PM', description: 'Reunión de discipulado' },
  '2026-04-16': { title: 'Oración y Visitación', time: '7:00PM', description: 'Oración y salida de visitación' },
  '2026-04-17': { title: 'Piedras Preciosas', time: '7:00PM', description: 'Reunión del ministerio Piedras Preciosas' },
  '2026-04-18': { title: 'Instituto', time: '8:00AM', description: 'Clases del instituto' },
  '2026-04-19': { title: 'Ensayo Teatro Negro', time: '12:00PM', description: 'Ensayo de coro y teatro negro' },
  '2026-04-22': { title: 'Discipulado', time: '7:00PM', description: 'Reunión de discipulado' },
  '2026-04-23': { title: 'Música', time: '7:00PM', description: 'Ensayo de música' },
  '2026-04-24': { title: 'Matrimonios', time: 'Por definir', description: 'Reunión del ministerio de matrimonios' },
  '2026-04-25': { title: 'Florece', time: 'Por definir', description: 'Evento especial Florece' },
  '2026-04-26': { title: 'Evangelismo', time: '5:00PM', description:'Evangelismo' },

  // Mayo
  '2026-05-06': { title: 'Discipulado', time: '7:00PM', description: 'Reunión de discipulado' },
  '2026-05-07': { title: 'Música', time: '7:00PM', description: 'Ensayo de música' },
  '2026-05-09': { title: 'Núcleo', time: 'Por definir', description: 'Reunión de núcleo' },
  '2026-05-11': { title: 'Oración', time: '7:00PM', description: 'Reunión de oración' },
  '2026-05-13': { title: 'Discipulado', time: '7:00PM', description: 'Reunión de discipulado' },
  '2026-05-14': { title: 'Oración y Visitación', time: '7:00PM', description: 'Oración y salida de visitación' },
  '2026-05-15': { title: 'Piedras Preciosas', time: '7:00PM', description: 'Reunión del ministerio Piedras Preciosas' },
  '2026-05-16': { title: 'PETRA y Danza', time: 'PETRA: 4:30PM - Danza: 1:30PM', description: 'Reunión de jóvenes PETRA y ensayo de danza' },
  '2026-05-18': { title: 'Instituto', time: '8:00AM', description: 'Clases del instituto' },
  '2026-05-20': { title: 'Discipulado', time: '7:00PM', description: 'Reunión de discipulado' },
  '2026-05-21': { title: 'Música', time: '7:00PM', description: 'Ensayo de música' },
  '2026-05-23': { title: 'Instituto', time: '8:00AM', description: 'Clases del instituto' },
  '2026-05-24': { title: 'Ensayo Coro y Teatro Negro', time: '12:00PM', description: 'Ensayo de coro y teatro negro' },
  '2026-05-27': { title: 'Discipulado', time: '7:00PM', description: 'Reunión de discipulado' },
  '2026-05-28': { title: 'Oración', time: '7:00PM', description: 'Reunión de oración' },
  '2026-05-31': { title: 'Evangelismo', time: '5:00PM', description:'Evangelismo' },

  // Junio
  '2026-06-03': { title: 'Discipulado', time: '7:00PM', description: 'Reunión de discipulado' },
  '2026-06-04': { title: 'Música', time: '7:00PM', description: 'Ensayo de música' },
  '2026-06-06': { title: 'Florece', time: 'Por definir', description: 'Evento especial Florece' },
  '2026-06-08': { title: 'Oración', time: '7:00PM', description: 'Reunión de oración' },
  '2026-06-10': { title: 'Discipulado', time: '7:00PM', description: 'Reunión de discipulado' },
  '2026-06-11': { title: 'Oración y Visitación', time: '7:00PM', description: 'Oración y salida de visitación' },
  '2026-06-13': { title: 'PETRA y Danza', time: 'PETRA: 4:30PM - Danza: 1:30PM', description: 'Reunión de jóvenes PETRA y ensayo de danza' },
  '2026-06-14': { title: 'Ensayo Coro y Teatro Negro', time: '12:00PM', description: 'Ensayo de coro y teatro negro' },
  '2026-06-17': { title: 'Discipulado', time: '7:00PM', description: 'Reunión de discipulado' },
  '2026-06-19': { title: 'Piedras Preciosas', time: '7:00PM', description: 'Reunión del ministerio Piedras Preciosas' },
  '2026-06-18': { title: 'Música', time: '7:00PM', description: 'Ensayo de música' },
  '2026-06-20': { title: 'Instituto', time: '8:00AM', description: 'Clases del instituto' },
  '2026-06-21': { title: 'Evangelismo', time: '5:00PM', description:'Evangelismo' },
  '2026-06-24': { title: 'Discipulado', time: '7:00PM', description: 'Reunión de discipulado' },
  '2026-06-25': { title: 'Oración', time: '7:00PM', description: 'Reunión de oración' },
  '2026-06-26': { title: 'Matrimonios', time: 'Por definir', description: 'Reunión del ministerio de matrimonios' },
  '2026-06-28': { title: 'Ensayo Coro', time: '12:00PM', description: 'Ensayo de coro' },

  // Julio
  '2026-07-01': { title: 'Discipulado', time: '7:00PM', description: 'Reunión de discipulado' },
  '2026-07-02': { title: 'Música', time: '7:00PM', description: 'Ensayo de música' },
  '2026-07-03': { title: 'Culto de Aniversario', time: '7:00PM', description: 'Culto de aniversario' },
  '2026-07-04': { title: 'Culto de Aniversario', time: '7:00PM', description: 'Culto de aniversario' },
  '2026-07-05': { title: 'Culto de Aniversario', time: '9:30AM', description: 'Culto de aniversario' },
  '2026-07-08': { title: 'Escuelita de Vacaciones y Discipulado', time: 'EBV: 1:30PM - Disicpulado: 7:00PM', description: 'EBV y Reunión de discipulado' },
  '2026-07-09': { title: 'Escuelita de Vacaciones y Oración', time: 'EBV: 1:30PM - Oración: 7:00PM', description: 'EBV y Reunión de oración' },
  '2026-07-10': { title: 'Escuelita de Vacaciones', time: '1:30PM', description: 'Escuelita de vacaciones' },
  '2026-07-11': { title: 'Núcleo', time: 'Por definir', description: 'Reunión de núcleo' },
  '2026-07-13': { title: 'Oración', time: '7:00PM', description: 'Reunión de oración' },
  '2026-07-15': { title: 'Discipulado', time: '7:00PM', description: 'Reunión de discipulado' },
  '2026-07-16': { title: 'Música y Visitación', time: '7:00PM', description: 'Ensayo de música y salida de visitación' },
  '2026-07-17': { title: 'Piedras Preciosas', time: '7:00PM', description: 'Reunión del ministerio Piedras Preciosas' },
  '2026-07-18': { title: 'Instituto', time: '8:00AM', description: 'Clases del instituto' },
  '2026-07-22': { title: 'Discipulado', time: '7:00PM', description: 'Reunión de discipulado' },
  '2026-07-23': { title: 'Oración', time: '7:00PM', description: 'Reunión de oración' },
  '2026-07-25': { title: 'PETRA y Danza', time: 'PETRA: 4:30PM - Danza: 1:30PM', description: 'Reunión de jóvenes PETRA y ensayo de danza' },
  '2026-07-26': { title: 'Evangelismo', time: '5:00PM', description:'Evangelismo' },
  '2026-07-29': { title: 'Discipulado', time: '7:00PM', description: 'Reunión de discipulado' },
  '2026-07-30': { title: 'Música', time: '7:00PM', description: 'Ensayo de música' },

  // Agosto
  '2026-08-05': { title: 'Discipulado', time: '7:00PM', description: 'Reunión de discipulado' },
  '2026-08-06': { title: 'Oración', time: '7:00PM', description: 'Reunión de oración' },
  '2026-08-08': { title: 'Florece', time: 'Por definir', description: 'Evento especial Florece' },
  '2026-08-10': { title: 'Oración', time: '7:00PM', description: 'Reunión de oración' },
  '2026-08-12': { title: 'Discipulado', time: '7:00PM', description: 'Reunión de discipulado' },
  '2026-08-13': { title: 'Música y Visitación', time: '7:00PM', description: 'Ensayo de música y salida de visitación' },
  '2026-08-18': { title: 'Instituto', time: '8:00AM', description: 'Clases del instituto' },
  '2026-08-19': { title: 'Discipulado', time: '7:00PM', description: 'Reunión de discipulado' },
  '2026-08-20': { title: 'Oración', time: '7:00PM', description: 'Reunión de oración' },
  '2026-08-21': { title: 'Piedras Preciosas', time: '7:00PM', description: 'Reunión del ministerio Piedras Preciosas' },
  '2026-08-23': { title: 'Ensayo Coro', time: '12:00PM', description: 'Ensayo de coro' },
  '2026-08-26': { title: 'Discipulado', time: '7:00PM', description: 'Reunión de discipulado' },
  '2026-08-27': { title: 'Música', time: '7:00PM', description: 'Ensayo de música' },
  '2026-08-28': { title: 'Matrimonios', time: 'Por definir', description: 'Reunión del ministerio de matrimonios' },
  '2026-08-29': { title: 'PETRA y Danza', time: 'PETRA: 4:30PM - Danza: 1:30PM', description: 'Reunión de jóvenes PETRA y ensayo de danza' },
  '2026-08-30': { title: 'Evangelismo', time: '5:00PM', description:'Evangelismo' },


  // Setiembre
  '2026-09-02': { title: 'Discipulado', time: '7:00PM', description: 'Reunión de discipulado' },
  '2026-09-03': { title: 'Oración', time: '7:00PM', description: 'Reunión de oración' },
  '2026-09-05': { title: 'Núcleo', time: 'Por definir', description: 'Reunión de núcleo' },
  '2026-09-09': { title: 'Discipulado', time: '7:00PM', description: 'Reunión de discipulado' },
  '2026-09-10': { title: 'Música', time: '7:00PM', description: 'Ensayo de música' },
  '2026-09-16': { title: 'Discipulado', time: '7:00PM', description: 'Reunión de discipulado' },
  '2026-09-17': { title: 'Oración y Visitación', time: '7:00PM', description: 'Oración y salida de visitación' },
  '2026-09-18': { title: 'Piedras Preciosas', time: '7:00PM', description: 'Reunión del ministerio Piedras Preciosas' },
  '2026-09-19': { title: 'Instituto', time: '8:00AM', description: 'Clases del instituto' },
  '2026-09-20': { title: 'Ensayo Coro', time: '12:00PM', description: 'Ensayo de coro' },
  '2026-09-23': { title: 'Discipulado', time: '7:00PM', description: 'Reunión de discipulado' },
  '2026-09-24': { title: 'Música', time: '7:00PM', description: 'Ensayo de música' },
  '2026-09-26': { title: 'PETRA y Danza', time: 'PETRA: 4:30PM - Danza: 1:30PM', description: 'Reunión de jóvenes PETRA y ensayo de danza' },
  '2026-09-27': { title: 'Evangelismo', time: '5:00PM', description:'Evangelismo' },
  '2026-09-30': { title: 'Discipulado', time: '7:00PM', description: 'Reunión de discipulado' },

  // Octubre
  '2026-10-01': { title: 'Oración', time: '7:00PM', description: 'Reunión de oración' },
  '2026-10-02': { title: 'Campaña de la Familia', time: '7:00PM', description: 'Campaña de la familia' },
  '2026-10-03': { title: 'Paseo Familiar', time: '8:00AM', description: 'Paseo familiar' },
  '2026-10-04': { title: 'Campaña de la Familia', time: '9:30AM', description: 'Campaña de la familia' },
  '2026-10-07': { title: 'Discipulado', time: '7:00PM', description: 'Reunión de discipulado' },
  '2026-10-08': { title: 'Música', time: '7:00PM', description: 'Ensayo de música' },
  '2026-10-10': { title: 'Florece', time: 'Por definir', description: 'Evento especial Florece' },
  '2026-10-12': { title: 'Oración', time: '7:00PM', description: 'Reunión de oración' },
  '2026-10-14': { title: 'Discipulado', time: '7:00PM', description: 'Reunión de discipulado' },
  '2026-10-15': { title: 'Oración y Visitación', time: '7:00PM', description: 'Oración y salida de visitación' },
  '2026-10-16': { title: 'Piedras Preciosas', time: '7:00PM', description: 'Reunión del ministerio Piedras Preciosas' },
  '2026-10-17': { title: 'PETRA y Danza', time: 'PETRA: 4:30PM - Danza: 1:30PM', description: 'Reunión de jóvenes PETRA y ensayo de danza' },
  '2026-10-18': { title: 'Ensayo Coro', time: '12:00PM', description: 'Ensayo de coro' },
  '2026-10-21': { title: 'Discipulado', time: '7:00PM', description: 'Reunión de discipulado' },
  '2026-10-22': { title: 'Música', time: '7:00PM', description: 'Ensayo de música' },
  '2026-10-23': { title: 'Matrimonios', time: 'Por definir', description: 'Reunión del ministerio de matrimonios' },
  '2026-10-24': { title: 'Instituto', time: '8:00AM', description: 'Clases del instituto' },
  '2026-10-25': { title: 'Evangelismo', time: '5:00PM', description:'Evangelismo' },
  '2026-10-28': { title: 'Discipulado', time: '7:00PM', description: 'Reunión de discipulado' },
  '2026-10-29': { title: 'Oración', time: '7:00PM', description: 'Reunión de oración' },

  // Noviembre
  '2026-11-04': { title: 'Discipulado', time: '7:00PM', description: 'Reunión de discipulado' },
  '2026-11-05': { title: 'Música', time: '7:00PM', description: 'Ensayo de música' },
  '2026-11-07': { title: 'Núcleo', time: 'Por definir', description: 'Reunión de núcleo' },
  '2026-11-09': { title: 'Oración', time: '7:00PM', description: 'Reunión de oración' },
  '2026-11-11': { title: 'Discipulado', time: '7:00PM', description: 'Reunión de discipulado' },
  '2026-11-12': { title: 'Oración y Visitación', time: '7:00PM', description: 'Oración y salida de visitación' },
  '2026-11-14': { title: 'PETRA y Danza', time: 'PETRA: 4:30PM - Danza: 1:30PM', description: 'Reunión de jóvenes PETRA y ensayo de danza' },
  '2026-11-15': { title: 'Culto de Acción de Gracias', time: '5:00PM', description: 'Culto de acción de gracias' },
  '2026-11-18': { title: 'Discipulado', time: '7:00PM', description: 'Reunión de discipulado' },
  '2026-11-19': { title: 'Música', time: '7:00PM', description: 'Ensayo de música' },
  '2026-11-20': { title: 'Piedras Preciosas', time: '7:00PM', description: 'Reunión del ministerio Piedras Preciosas' },
  '2026-11-21': { title: 'Instituto', time: '8:00AM', description: 'Clases del instituto' },
  '2026-11-22': { title: 'Evangelismo', time: '5:00PM', description:'Evangelismo' },
  '2026-11-25': { title: 'Discipulado', time: '7:00PM', description: 'Reunión de discipulado' },
  '2026-11-26': { title: 'Oración', time: '7:00PM', description: 'Reunión de oración' },
  '2026-11-29': { title: 'Ensayo Coro', time: '12:00PM', description: 'Ensayo de coro' },

  // Diciembre
  '2026-12-02': { title: 'Discipulado', time: '7:00PM', description: 'Reunión de discipulado' },
  '2026-12-03': { title: 'Música', time: '7:00PM', description: 'Ensayo de música' },
  '2026-12-05': { title: 'Florece', time: 'Por definir', description: 'Evento especial Florece' },
  '2026-12-09': { title: 'Discipulado', time: '7:00PM', description: 'Reunión de discipulado' },
  '2026-12-10': { title: 'Oración y Visitación', time: '7:00PM', description: 'Oración y salida de visitación' },
  '2026-12-11': { title: 'Matrimonios', time: 'Por definir', description: 'Reunión del ministerio de matrimonios' },
  '2026-12-12': { title: 'PETRA y Danza', time: 'PETRA: 4:30PM - Danza: 1:30PM', description: 'Reunión de jóvenes PETRA y ensayo de danza' },
  '2026-12-13': { title: 'Ensayo Coro', time: '12:00PM', description: 'Ensayo de coro' },
  '2026-12-14': { title: 'Oración', time: '7:00PM', description: 'Reunión de oración' },
  '2026-12-15': { title: 'Tarde Navideña', time: 'Por definir', description: 'Tarde navideña' },
  '2026-12-16': { title: 'Discipulado', time: '7:00PM', description: 'Reunión de discipulado' },
  '2026-12-17': { title: 'Música', time: '7:00PM', description: 'Ensayo de música' },
  '2026-12-18': { title: 'Piedras Preciosas', time: '7:00PM', description: 'Reunión del ministerio Piedras Preciosas' },
  '2026-12-20': { title: 'Culto Navideño y Posadas', time: 'Culto Navideño: 9:30AM - Posadas: 5:00PM', description: 'Culto navideño y Posadas' },
  '2026-12-24': { title: 'Oración', time: '7:00PM', description: 'Reunión de oración' },

};

// Horarios oficiales para que la vista y la descarga mantengan la misma información.
Object.entries(eventsData).forEach(([dateStr, eventData]) => {
  const title = eventData.title;

  if (title === 'PETRA y Danza') {
    delete eventsData[dateStr];
    eventsData[`${dateStr}-petra`] = {
      title: 'PETRA',
      time: '4:30PM - 7:00PM',
      description: 'Reunión de jóvenes PETRA'
    };
    eventsData[`${dateStr}-danza`] = {
      title: 'Danza',
      time: '1:30PM - 2:30PM',
      description: 'Ensayo de danza'
    };
    return;
  }

  if (title === 'PETRA') eventData.time = '4:30PM - 7:00PM';
  if (title === 'Danza') eventData.time = '1:30PM - 2:30PM';
  if (title === 'Música' || title === 'Música y Visitación') eventData.time = '7:00PM - 9:00PM';
  if (title === 'Oración') eventData.time = '7:00PM - 8:00PM';
  if (title === 'Discipulado') eventData.time = '7:00PM - 8:00PM';
  if (title === 'Oración y Visitación') eventData.time = '7:00PM - 9:00PM';
  if (title === 'Piedras Preciosas') eventData.time = '6:30PM - 9:00PM';
  if (title === 'Instituto') eventData.time = '8:00AM - 3:00PM';
  if (/Ensayo Coro|Ensayo Teatro Negro/.test(title)) eventData.time = '12:00PM - 1:00PM';
  if (title === 'Evangelismo') eventData.time = '5:00PM - 7:00PM';
  if (title === 'Culto de Acción de Gracias') eventData.time = '5:00PM - 7:00PM';
  if (/Núcleo|Florece|Paseo Familiar|Tarde Navideña/.test(title)) eventData.time = 'Todo el día';
});

// Devuelve el evento para una fecha concreta
// Solo usa los eventos definidos manualmente en eventsData
function getEventsForDate(year, monthZeroBased, day) {
  const datePrefix = `${year}-${String(monthZeroBased + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

  return Object.entries(eventsData)
    .filter(([dateStr]) => dateStr === datePrefix || dateStr.startsWith(`${datePrefix}-`))
    .map(([dateStr, eventData]) => ({ dateStr: datePrefix, ...eventData }));
}

function getEventForDate(year, monthZeroBased, day) {
  return getEventsForDate(year, monthZeroBased, day)[0] || null;
}

let currentCalendarDate = new Date();
let showingAllSidebarEvents = false;

const modal = document.getElementById('eventoModal');
const modalOverlay = document.querySelector('.modal__overlay');
const modalClose = document.querySelector('.modal__close');

function parseEventTimes(timeText) {
  if (!timeText || /por definir/i.test(timeText)) return [];

  const matches = [...timeText.matchAll(/(\d{1,2}):(\d{2})\s*(AM|PM)/gi)];
  if (!matches.length) return [];

  const times = matches.map((match) => {
    let hours = parseInt(match[1], 10);
    const minutes = parseInt(match[2], 10);
    const suffix = match[3].toUpperCase();

    if (suffix === 'PM' && hours < 12) hours += 12;
    if (suffix === 'AM' && hours === 12) hours = 0;

    return { hours, minutes };
  });

  const hasLabeledActivities = /(?:EBV|PETRA|Danza|Culto Navideño|Posadas|Discipulado|Oración):/i.test(timeText);
  return hasLabeledActivities ? times : [times[0]];
}

function getEventDurationMinutes(eventData) {
  const title = eventData.title;
  if (/Núcleo|Florece|Paseo Familiar|Tarde Navideña/.test(title)) return null;
  if (title === 'PETRA') return 150;
  if (title === 'Danza' || /Ensayo Coro|Ensayo Teatro Negro/.test(title)) return 60;
  if (title === 'Oración' || title === 'Discipulado') return 60;
  if (title === 'Música' || title === 'Música y Visitación') return 120;
  if (title === 'Oración y Visitación') return 120;
  if (title === 'Piedras Preciosas') return 150;
  if (title === 'Instituto') return 420;
  if (title === 'Evangelismo' || title === 'Culto de Acción de Gracias') return 120;
  return 60;
}

function formatCalendarDate(date) {
  const pad = (value) => String(value).padStart(2, '0');
  return `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}T${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}`;
}

function formatIcsDate(date) {
  return formatCalendarDate(date);
}

function escapeIcsText(text) {
  return String(text || '')
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

function buildIcsEvents(dateStr, eventData) {
  const [year, month, day] = dateStr.split('-').map((n) => parseInt(n, 10));
  const times = parseEventTimes(eventData.time);
  const durationMinutes = getEventDurationMinutes(eventData);

  if (!times.length || durationMinutes === null) {
    const nextDay = new Date(year, month - 1, day + 1);
    return [[
      'BEGIN:VEVENT',
      `UID:${dateStr}-${encodeURIComponent(eventData.title)}@piedraangular`,
      `DTSTART;VALUE=DATE:${dateStr.replace(/-/g, '')}`,
      `DTEND;VALUE=DATE:${formatIcsDate(nextDay).slice(0, 8)}`,
      `SUMMARY:${escapeIcsText(eventData.title)}`,
      `DESCRIPTION:${escapeIcsText(eventData.description)}`,
      `LOCATION:${escapeIcsText('Iglesia Cristiana Piedra Angular')}`,
      'END:VEVENT'
    ].join('\n')];
  }

  return times.map((time, index) => {
    const start = new Date(year, month - 1, day, time.hours, time.minutes);
    const end = new Date(start.getTime() + durationMinutes * 60 * 1000);
    return [
      'BEGIN:VEVENT',
      `UID:${dateStr}-${encodeURIComponent(eventData.title)}-${index}@piedraangular`,
      `DTSTART;TZID=America/Costa_Rica:${formatIcsDate(start)}`,
      `DTEND;TZID=America/Costa_Rica:${formatIcsDate(end)}`,
      `SUMMARY:${escapeIcsText(eventData.title)}`,
      `DESCRIPTION:${escapeIcsText(eventData.description)}`,
      `LOCATION:${escapeIcsText('Iglesia Cristiana Piedra Angular')}`,
      'END:VEVENT'
    ].join('\n');
  });
}

function downloadIcsFile(events, fileName) {
  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Iglesia Cristiana Piedra Angular//Calendario//ES',
    'CALSCALE:GREGORIAN',
    'X-WR-TIMEZONE:America/Costa_Rica',
    ...events.flatMap((event) => buildIcsEvents(event.dateStr, event)),
    'END:VCALENDAR'
  ].join('\n');
  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(link.href);
}

function openModal(dateStr, eventData) {
  if (!modal) return;
  const [y, m, d] = dateStr.split('-').map((n) => parseInt(n, 10));
  const date = new Date(y, m - 1, d);
  const monthNames = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const dayOfWeek = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
  
  const modalTitle = document.getElementById('modalTitle');
  const modalDate = document.getElementById('modalDate');
  const modalDesc = document.getElementById('modalDescription');
  const downloadEvent = document.getElementById('downloadEvent');
  if (modalTitle) modalTitle.textContent = eventData.title;
  if (modalDate) modalDate.textContent = `${dayOfWeek[date.getDay()]}, ${date.getDate()} de ${monthNames[date.getMonth()]}`;
  const modalTimeEl = document.getElementById('modalTime');
  if (modalTimeEl) {
    modalTimeEl.innerHTML = `
      <span class="modal-time__icon" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
          <circle cx="12" cy="12" r="8" stroke="currentColor" stroke-width="1.8" />
          <path d="M12 7.5V12l2.4 1.6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
      </span>
      <span class="modal-time__text">${eventData.time}</span>
    `;
  }
  if (modalDesc) modalDesc.textContent = eventData.description;
  if (downloadEvent) {
    downloadEvent.onclick = (event) => {
      event.preventDefault();
      downloadIcsFile([{ dateStr, ...eventData }], `${dateStr}-${eventData.title.replace(/\s+/g, '-').toLowerCase()}.ics`);
    };
  }
  
  modal.classList.add('is-open');
  modal.setAttribute('aria-hidden', 'false');
}

function closeModal() {
  if (!modal) return;
  modal.classList.remove('is-open');
  modal.setAttribute('aria-hidden', 'true');
}

if (modal && modalClose && modalOverlay) {
  modalClose.addEventListener('click', closeModal);
  modalOverlay.addEventListener('click', closeModal);

  // Cerrar con tecla Escape
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal.classList.contains('is-open')) {
      closeModal();
    }
  });
}

function generateCalendar(date) {
  const year = date.getFullYear();
  const month = date.getMonth();
  
  // Actualizar título
  const monthNames = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
  document.getElementById('currentMonth').textContent = `${monthNames[month]} ${year}`;
  
  // Obtener primer día del mes y cantidad de días
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const daysInPrevMonth = new Date(year, month, 0).getDate();
  
  const calendarDays = document.getElementById('calendarDays');
  calendarDays.innerHTML = '';
  
  // Días del mes anterior
  for (let i = firstDay - 1; i >= 0; i--) {
    const day = document.createElement('div');
    day.className = 'calendario__day other-month';
    day.textContent = daysInPrevMonth - i;
    calendarDays.appendChild(day);
  }
  
  // Días del mes actual
  const today = new Date();
  for (let i = 1; i <= daysInMonth; i++) {
    const day = document.createElement('div');
    day.className = 'calendario__day';
    day.textContent = i;
    
    const eventInfo = getEventForDate(year, month, i);
    if (eventInfo) {
      day.classList.add('has-event');
      day.style.cursor = 'pointer';
      day.addEventListener('click', () => {
        openModal(eventInfo.dateStr, eventInfo);
      });
    }
    
    if (today.getFullYear() === year && today.getMonth() === month && today.getDate() === i) {
      day.classList.add('today');
    }
    
    calendarDays.appendChild(day);
  }
  
  // Días del próximo mes
  const totalCells = calendarDays.children.length;
  const remainingCells = 42 - totalCells;
  for (let i = 1; i <= remainingCells; i++) {
    const day = document.createElement('div');
    day.className = 'calendario__day other-month';
    day.textContent = i;
    calendarDays.appendChild(day);
  }

  // Actualizar lista de "Eventos Próximos" basada en la fecha de hoy
  buildUpcomingEventsSidebar(3);
  showingAllSidebarEvents = false;
  const toggleBtn = document.getElementById('toggleEventosSidebar');
  if (toggleBtn) {
    toggleBtn.textContent = 'Ver todos los eventos';
  }
}
// Helpers para construir listas de eventos próximos
const monthShort = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

function getAllEventsArray() {
  return Object.entries(eventsData)
    .map(([dateStr, data]) => {
      const dateMatch = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})/);
      if (!dateMatch) return null;

      const [, yearText, monthText, dayText] = dateMatch;
      const y = parseInt(yearText, 10);
      const m = parseInt(monthText, 10);
      const d = parseInt(dayText, 10);
      const date = new Date(y, m - 1, d);
      date.setHours(0, 0, 0, 0);
      return {
        dateStr: `${yearText}-${monthText}-${dayText}`,
        year: y,
        month: m - 1,
        day: d,
        title: data.title,
        time: data.time,
        description: data.description,
        date,
      };
    })
    .filter(Boolean)
    .sort((a, b) => a.date - b.date);
}

function createEventCard(ev) {
  const article = document.createElement('article');
  article.className = 'evento-card';

  const dateDiv = document.createElement('div');
  dateDiv.className = 'evento-card__date';

  const daySpan = document.createElement('span');
  daySpan.className = 'evento-card__day';
  daySpan.textContent = String(ev.date.getDate());

  const monthSpan = document.createElement('span');
  monthSpan.className = 'evento-card__month';
  monthSpan.textContent = monthShort[ev.date.getMonth()];

  dateDiv.appendChild(daySpan);
  dateDiv.appendChild(monthSpan);

  const contentDiv = document.createElement('div');
  contentDiv.className = 'evento-card__content';

  const title = document.createElement('h4');
  title.textContent = ev.title;

  const timeP = document.createElement('p');
  timeP.className = 'muted';
  timeP.textContent = ev.time;

  const descP = document.createElement('p');
  descP.className = 'small';
  descP.textContent = ev.description;

  contentDiv.appendChild(title);
  contentDiv.appendChild(timeP);
  contentDiv.appendChild(descP);

  article.appendChild(dateDiv);
  article.appendChild(contentDiv);

  return article;
}
// Lista lateral: eventos próximos solo del mes actual (según la fecha de hoy)
function buildUpcomingEventsSidebar(limit = 3) {
  const listContainer = document.getElementById('eventosList');
  if (!listContainer) return;

  listContainer.innerHTML = '';

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const currentYear = today.getFullYear();
  const currentMonth = today.getMonth();

  const upcoming = getAllEventsArray().filter((ev) => {
    return (
      ev.date >= today &&
      ev.date.getFullYear() === currentYear &&
      ev.date.getMonth() === currentMonth
    );
  });

  if (!upcoming.length) {
    const empty = document.createElement('p');
    empty.className = 'muted small';
    empty.textContent = 'Por ahora no hay eventos próximos programados para este mes.';
    listContainer.appendChild(empty);
    return;
  }

  const eventsToShow =
    limit === Number.POSITIVE_INFINITY ? upcoming : upcoming.slice(0, limit);

  eventsToShow.forEach((ev) => {
    listContainer.appendChild(createEventCard(ev));
  });
}

// Inicializar calendario (solo si existe en la página)
const calendarDaysElement = document.getElementById('calendarDays');
if (calendarDaysElement) {
  generateCalendar(currentCalendarDate);

  // Botones de navegación
  const prevMonth = document.getElementById('prevMonth');
  const nextMonth = document.getElementById('nextMonth');
  
  if (prevMonth) {
    prevMonth.addEventListener('click', () => {
      currentCalendarDate.setMonth(currentCalendarDate.getMonth() - 1);
      generateCalendar(currentCalendarDate);
    });
  }

  if (nextMonth) {
    nextMonth.addEventListener('click', () => {
      currentCalendarDate.setMonth(currentCalendarDate.getMonth() + 1);
      generateCalendar(currentCalendarDate);
    });
  }

  const toggleBtn = document.getElementById('toggleEventosSidebar');
  if (toggleBtn) {
    toggleBtn.addEventListener('click', (e) => {
      e.preventDefault();
      const limit = showingAllSidebarEvents ? 3 : Number.POSITIVE_INFINITY;
      buildUpcomingEventsSidebar(limit);
      showingAllSidebarEvents = !showingAllSidebarEvents;
      toggleBtn.textContent = showingAllSidebarEvents
        ? 'Ver menos eventos'
        : 'Ver todos los eventos';
    });
  }

  const downloadCalendar = document.getElementById('downloadCalendar');
  if (downloadCalendar) {
    downloadCalendar.addEventListener('click', () => {
      downloadIcsFile(getAllEventsArray(), 'calendario-iglesia-piedra-angular.ics');
    });
  }
}

// ==========================================
// Animaciones de scroll (scroll reveal)
// ==========================================

function initScrollReveal() {
  const candidates = document.querySelectorAll(
    'section, .hero, .card, .gallery__item, .evento-card, .visit, .footer__col, .reveal'
  );

  if (!candidates.length) return;

  if (!('IntersectionObserver' in window)) {
    candidates.forEach((el) => el.classList.add('reveal-visible'));
    return;
  }

  const observer = new IntersectionObserver(
    (entries, obs) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('reveal-visible');
          obs.unobserve(entry.target);
        }
      });
    },
    {
      threshold: 0.12,
      rootMargin: '0px 0px -10% 0px',
    }
  );

  candidates.forEach((el, index) => {
    if (!el.classList.contains('reveal')) {
      el.classList.add('reveal');
      el.style.setProperty('--reveal-delay', `${index * 40}ms`);
    }
    observer.observe(el);
  });
}

async function updateLatestArchivedStream() {
  const poster = document.querySelector('.video-player__poster');
  if (!poster) return;

  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 45000);
  try {
    const response = await fetch(`${API_URL}/api/youtube-latest.php`, {
      signal: controller.signal,
      cache: 'no-store',
    });
    if (!response.ok) return;

    const video = await response.json();
    if (!/^[A-Za-z0-9_-]{11}$/.test(video?.videoId || '')) return;

    const title = video.title || 'Última transmisión archivada';
    const image = poster.querySelector('img');
    poster.href = `https://www.youtube.com/watch?v=${video.videoId}`;
    poster.setAttribute('aria-label', `Ver ${title} en YouTube`);
    image.src = `https://i.ytimg.com/vi/${video.videoId}/hqdefault.jpg`;
    image.alt = `Miniatura de ${title}`;
    poster.querySelector('.video-player__title').textContent = title;
  } catch (error) {
    // Conserva la miniatura inicial si el servidor o YouTube no responde.
  } finally {
    window.clearTimeout(timeout);
  }
}

function onDomReady() {
  updateLatestArchivedStream();
  window.setInterval(updateLatestArchivedStream, 5 * 60 * 1000);
  initScrollReveal();
  initCheckin();
  initAsistencia();
  initAdminLogin();
  initControl();
  const yearSpans = document.querySelectorAll('[data-year]');
  if (yearSpans.length) {
    const year = new Date().getFullYear();
    yearSpans.forEach((el) => {
      el.textContent = year;
    });
  }
}

// Cargar automáticamente al abrir la página
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', onDomReady);
} else {
  onDomReady();
}

/* ═══════════════ Lightbox for worship gallery ═══════════════ */
(function () {
  const lightbox = document.getElementById('lightbox');
  if (!lightbox) return;

  const img = lightbox.querySelector('.lightbox__img');
  const counter = lightbox.querySelector('.lightbox__counter');
  const closeBtn = lightbox.querySelector('.lightbox__close');
  const prevBtn = lightbox.querySelector('.lightbox__prev');
  const nextBtn = lightbox.querySelector('.lightbox__next');
  // Capturar la URL de cada imagen al cargar. NO usar dataset.src después:
  // el lazy-loader borra data-src cuando la imagen entra en pantalla y eso
  // rompía la imagen del lightbox (src quedaba en undefined).
  const items = Array.from(
    document.querySelectorAll('.worship-gallery__item[data-src], .missions-gallery-strip img')
  )
    .map(function (el) {
      const src = el.hasAttribute('data-src')
        ? el.getAttribute('data-src')
        : el.getAttribute('src') || el.currentSrc || '';
      return {
        el: el,
        src: src,
        alt: el.getAttribute('alt') || 'Imagen ampliada'
      };
    })
    .filter(function (item) { return item.src; });
  let current = 0;

  function show(index) {
    if (!items.length) return;
    current = (index + items.length) % items.length;
    img.src = items[current].src;
    img.alt = items[current].alt;
    counter.textContent = (current + 1) + ' / ' + items.length;
    lightbox.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }

  function hide() {
    lightbox.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  items.forEach(function (item, i) {
    item.el.addEventListener('click', function () { show(i); });
    item.el.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); show(i); }
    });
  });

  closeBtn.addEventListener('click', hide);
  prevBtn.addEventListener('click', function () { show(current - 1); });
  nextBtn.addEventListener('click', function () { show(current + 1); });

  lightbox.addEventListener('click', function (e) {
    if (e.target === lightbox) hide();
  });

  document.addEventListener('keydown', function (e) {
    if (lightbox.getAttribute('aria-hidden') !== 'false') return;
    if (e.key === 'Escape') hide();
    if (e.key === 'ArrowLeft') show(current - 1);
    if (e.key === 'ArrowRight') show(current + 1);
  });
})();

/* ── Count-up animation for missions stats (repeatable) ── */
(function () {
  var stats = document.querySelectorAll('.missions-stat');
  var counters = document.querySelectorAll('.missions-stat__number[data-count]');
  if (!counters.length) return;

  function animateCounters() {
    stats.forEach(function (s) { s.classList.add('is-visible'); });

    counters.forEach(function (el) {
      var target = el.getAttribute('data-count');
      if (target === '∞') return;
      var end = parseInt(target, 10);
      if (isNaN(end)) return;

      var duration = 1000;
      var startTime = null;
      el.textContent = '0';

      function step(ts) {
        if (!startTime) startTime = ts;
        var progress = Math.min((ts - startTime) / duration, 1);
        /* elastic ease-out */
        var t = progress;
        var eased = t < 1 ? 1 - Math.pow(1 - t, 4) : 1;
        var val = Math.round(eased * end);
        el.textContent = val;
        if (progress < 1) {
          requestAnimationFrame(step);
        } else {
          el.textContent = end;
          /* pop effect on landing */
          el.classList.remove('pop');
          void el.offsetWidth;
          el.classList.add('pop');
        }
      }
      requestAnimationFrame(step);
    });
  }

  function resetCounters() {
    stats.forEach(function (s) { s.classList.remove('is-visible'); });
    counters.forEach(function (el) {
      var target = el.getAttribute('data-count');
      if (target !== '∞') el.textContent = '0';
      el.classList.remove('pop');
    });
  }

  if ('IntersectionObserver' in window) {
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          animateCounters();
        } else {
          resetCounters();
        }
      });
    }, { threshold: 0.25 });
    var statsEl = document.querySelector('.missions-stats');
    if (statsEl) observer.observe(statsEl);
  } else {
    animateCounters();
  }
})();