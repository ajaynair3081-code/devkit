import { initBase64Tool } from './tools/base64Tool.js';
import { initJsonFormatter } from './tools/jsonFormatter.js';
import { initJsonValidator } from './tools/jsonValidator.js';
import { initPasswordGenerator } from './tools/passwordGenerator.js';
import { initUrlTool } from './tools/urlTool.js';
import { initUuidGenerator } from './tools/uuidGenerator.js';

const ROUTE_TITLES = {
  home: 'All Developer Tools',
  'json-formatter': 'JSON Formatter',
  'json-validator': 'JSON Validator',
  'uuid-generator': 'UUID v4 Generator',
  base64: 'Base64 Encoder / Decoder',
  'url-codec': 'URL Encoder / Decoder',
  'password-generator': 'Password Generator'
};

/**
 * Resolves the active route name from window.location.hash.
 * @returns {string}
 */
function getRouteFromHash() {
  const hash = window.location.hash.replace(/^#/, '').trim();
  return Object.prototype.hasOwnProperty.call(ROUTE_TITLES, hash) ? hash : 'home';
}

/**
 * Sets up hash routing, active navigation states, and responsive mobile drawer controls.
 */
function initNavigation() {
  const panels = Array.from(document.querySelectorAll('.tool-panel'));
  const navLinks = Array.from(document.querySelectorAll('.nav-link[data-route]'));
  const topbarTitle = document.getElementById('topbar-title');
  const sidebar = document.getElementById('sidebar');
  const backdrop = document.getElementById('sidebar-backdrop');
  const menuToggle = document.getElementById('menu-toggle');
  const sidebarClose = document.getElementById('sidebar-close');
  const mainContent = document.getElementById('main-content');

  const closeMobileSidebar = () => {
    sidebar.classList.remove('is-open');
    backdrop.classList.remove('is-visible');
    backdrop.hidden = true;
    menuToggle.setAttribute('aria-expanded', 'false');
  };

  const openMobileSidebar = () => {
    sidebar.classList.add('is-open');
    backdrop.hidden = false;
    backdrop.classList.add('is-visible');
    menuToggle.setAttribute('aria-expanded', 'true');
  };

  const activateRoute = (route, { moveFocus = false } = {}) => {
    const safeRoute = Object.prototype.hasOwnProperty.call(ROUTE_TITLES, route) ? route : 'home';

    panels.forEach((panel) => {
      const isMatch = panel.dataset.panel === safeRoute;
      panel.hidden = !isMatch;
      panel.classList.toggle('is-active', isMatch);
    });

    navLinks.forEach((link) => {
      const isMatch = link.dataset.route === safeRoute;
      link.classList.toggle('is-active', isMatch);
      if (isMatch) {
        link.setAttribute('aria-current', 'page');
      } else {
        link.removeAttribute('aria-current');
      }
    });

    const pageTitle = ROUTE_TITLES[safeRoute];
    if (topbarTitle) {
      topbarTitle.textContent = pageTitle;
    }
    document.title = safeRoute === 'home' ? 'DEVKIT — Developer Utilities' : `${pageTitle} · DEVKIT`;

    closeMobileSidebar();

    if (moveFocus && mainContent) {
      mainContent.focus({ preventScroll: true });
    }
  };

  menuToggle.addEventListener('click', () => {
    if (sidebar.classList.contains('is-open')) {
      closeMobileSidebar();
    } else {
      openMobileSidebar();
    }
  });

  sidebarClose.addEventListener('click', closeMobileSidebar);
  backdrop.addEventListener('click', closeMobileSidebar);

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && sidebar.classList.contains('is-open')) {
      closeMobileSidebar();
      menuToggle.focus();
    }
  });

  document.querySelectorAll('[data-route]').forEach((el) => {
    el.addEventListener('click', () => {
      const targetRoute = el.dataset.route;
      if (targetRoute && window.location.hash === `#${targetRoute}`) {
        activateRoute(targetRoute, { moveFocus: true });
      }
    });
  });

  window.addEventListener('hashchange', () => {
    activateRoute(getRouteFromHash(), { moveFocus: true });
  });

  activateRoute(getRouteFromHash(), { moveFocus: false });
}

document.addEventListener('DOMContentLoaded', () => {
  initNavigation();
  initJsonFormatter();
  initJsonValidator();
  initUuidGenerator();
  initBase64Tool();
  initUrlTool();
  initPasswordGenerator();
});
