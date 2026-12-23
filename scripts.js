// Function to apply the correct theme based on the user's preference or system setting
// function applyTheme(theme) {
//   // Remove both dark and light mode classes to prevent conflicts
//   document.body.classList.remove('dark-mode', 'light-mode');
  
//   if (theme) {
//     document.body.classList.add(theme);
//   } else {
//     document.body.classList.add('light-mode'); // Default to light mode if no theme is set
//   }
// }
function isDarkMode() {
  return document.documentElement.classList.contains('dark-mode');
}

function swapThemedVideo(video) {
  var dark = isDarkMode();
  var nextSrc = (dark && video.dataset.darkSrc) || video.dataset.lightSrc || '';
  var nextPoster = (dark && video.dataset.darkPoster) || video.dataset.lightPoster || '';
  if (!nextSrc) return;
  if (nextPoster && video.getAttribute('poster') !== nextPoster) {
    video.setAttribute('poster', nextPoster);
    video.poster = nextPoster;
  }
  var container = video.parentElement;
  if (container && container.hasAttribute('data-theme-poster-bg') && nextPoster) {
    container.style.backgroundImage = 'url("' + nextPoster + '")';
  }
  var source = video.querySelector('source');
  var currentSrc = source ? source.getAttribute('src') : video.getAttribute('src');
  if (currentSrc === nextSrc) return;
  var wasActive = !video.paused || video.readyState > 0;
  var resumeTime = Number.isFinite(video.currentTime) ? video.currentTime : 0;
  var wasPaused = video.paused;
  var rate = Number.isFinite(video.playbackRate) && video.playbackRate > 0 ? video.playbackRate : 1;
  if (source) {
    source.setAttribute('src', nextSrc);
  } else {
    video.setAttribute('src', nextSrc);
  }
  if (!wasActive && video.getAttribute('preload') === 'none' && !video.autoplay) {
    return;
  }
  if (resumeTime > 0) {
    video.addEventListener('loadedmetadata', function () {
      if (Number.isFinite(video.duration) && resumeTime < video.duration) {
        video.currentTime = resumeTime;
      }
      configureDemoPlayback(video, rate);
      if (!wasPaused) video.play().catch(function () {});
    }, { once: true });
  }
  video.load();
  configureDemoPlayback(video, rate);
  if (!wasPaused || video.autoplay) {
    video.play().catch(function () {});
  }
}

function syncThemeMedia() {
  document.querySelectorAll('video[data-light-src][data-dark-src]').forEach(swapThemedVideo);
}

var THEME_OVERRIDE_KEY = 'theme-override';
var themeMql = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;

function getSystemTheme() {
  return themeMql && themeMql.matches ? 'dark-mode' : 'light-mode';
}

function getStoredThemeOverride() {
  try {
    localStorage.removeItem('theme');
    var v = localStorage.getItem(THEME_OVERRIDE_KEY);
    return v === 'dark-mode' || v === 'light-mode' ? v : null;
  } catch (e) {
    return null;
  }
}

function resolveTheme() {
  var sys = getSystemTheme();
  var stored = getStoredThemeOverride();
  if (stored === sys) {
    try { localStorage.removeItem(THEME_OVERRIDE_KEY); } catch (e) {}
    return sys;
  }
  return stored || sys;
}

// Function to apply the correct theme based on the user's preference or system setting
function applyTheme(theme) {
  var t = theme === 'dark-mode' ? 'dark-mode' : 'light-mode';
  document.documentElement.classList.remove('dark-mode', 'light-mode');
  document.documentElement.classList.add(t);
  if (document.body) {
    document.body.classList.remove('dark-mode', 'light-mode');
    document.body.classList.add(t);
  }
  updateThemeToggle();
  syncThemeMedia();
  window.dispatchEvent(new CustomEvent('site-theme-change', { detail: { theme: t } }));
}


function updateThemeToggle() {
  const isDark = document.documentElement.classList.contains('dark-mode');
  const label = isDark ? 'Switch to light mode' : 'Switch to dark mode';
  document.querySelectorAll('#themeToggle, [data-theme-toggle]').forEach(function (button) {
    button.setAttribute('aria-pressed', String(isDark));
    button.setAttribute('aria-label', label);
    button.title = label;
    const textEl = button.querySelector('.theme-toggle-label');
    if (textEl) textEl.textContent = isDark ? 'Light mode' : 'Dark mode';
  });
}

// Function to toggle between light and dark modes
function toggleDarkMode() {
  var next = isDarkMode() ? 'light-mode' : 'dark-mode';
  applyTheme(next);
  try {
    if (next === getSystemTheme()) {
      localStorage.removeItem(THEME_OVERRIDE_KEY);
    } else {
      localStorage.setItem(THEME_OVERRIDE_KEY, next);
    }
  } catch (e) {}
}

// Initialize theme based on user's saved preference or system setting
// document.addEventListener('DOMContentLoaded', () => {
//   const savedTheme = localStorage.getItem('theme'); // Check if user has saved their theme preference
//   const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches; // Check user's system theme preference
  
//   if (savedTheme) {
//     applyTheme(savedTheme); // Apply saved theme
//   } else {
//     // If no saved theme, apply the system default (dark if the system prefers it)
//     applyTheme(prefersDark ? 'dark-mode' : 'light-mode');
//   }
// });
// Initialize theme based on user's saved preference or system setting
// document.addEventListener('DOMContentLoaded', () => {
//   const savedTheme = localStorage.getItem('theme'); // Check if user has saved their theme preference
//   const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches; // Check user's system theme preference

//   // Apply the theme as soon as possible
//   if (savedTheme) {
//     applyTheme(savedTheme); // Apply saved theme
//   } else {
//     // If no saved theme, apply the system default (dark if the system prefers it)
//     applyTheme(prefersDark ? 'dark-mode' : 'light-mode');
//   }

//   // Once the theme is applied, make the page visible
//   document.body.style.visibility = 'visible';
// });
(function() {
  applyTheme(resolveTheme());
  if (document.body) document.body.style.visibility = 'visible';
})();

// Handle system theme change live (also clears any stale manual override)
if (themeMql) {
  var handleSystemThemeChange = function(e) {
    try { localStorage.removeItem(THEME_OVERRIDE_KEY); } catch (err) {}
    applyTheme(e.matches ? 'dark-mode' : 'light-mode');
  };
  if (themeMql.addEventListener) {
    themeMql.addEventListener('change', handleSystemThemeChange);
  } else if (themeMql.addListener) {
    themeMql.addListener(handleSystemThemeChange);
  }
}

window.addEventListener('pageshow', function() {
  var target = resolveTheme();
  if (!document.documentElement.classList.contains(target) || (document.body && !document.body.classList.contains(target))) {
    applyTheme(target);
  }
});

window.addEventListener('storage', function(e) {
  if (e.key === THEME_OVERRIDE_KEY || e.key === null) {
    var target = resolveTheme();
    if (!document.documentElement.classList.contains(target)) {
      applyTheme(target);
    }
  }
});

// Function to reveal extra bio
function revealExtraBio() {
  var x = document.getElementById("extraBio");
  if (x.style.display === "none") {
      x.style.display = "block";
  } else {
      x.style.display = "none";
  }
}

function myFunction() {
  var x = document.getElementById("myTopnav");
  if (x.className === "topnav") {
    x.className += " responsive";
  } else {
    x.className = "topnav";
  }
}

// Path from the current page to the site root. Top-level pages use './'.
// Project subpages one directory down (e.g. /gdf/) declare their own root by
// setting window.SITE_ROOT = '../' before this script loads. Deriving depth
// from location.pathname breaks when the site is served from a subdirectory
// of the server root, so the page declares it instead.
function siteRoot() {
  return window.SITE_ROOT || './';
}

// Load the navbar
document.addEventListener('DOMContentLoaded', function() {
  const pathToRoot = siteRoot();
  // On project subpages no top-level nav item is the current page
  const pathArray = pathToRoot === './' ? (window.location.pathname.split('/').pop() || 'index.html') : null;

  // Fetch the navbar HTML file
  fetch(pathToRoot + 'navbar.html?v=20261223-nav')
    .then(response => response.text())
    .then(data => {
      const placeholder = document.getElementById('navbar-placeholder');
      if (!placeholder) return;
      const tempDiv = document.createElement('div');
      tempDiv.innerHTML = data; // Insert the navbar HTML into a temporary div

      // Update the href links to ensure they are correct relative paths
      const links = tempDiv.querySelectorAll('a');
      links.forEach(link => {
        const href = link.getAttribute('href');
        if (href && !href.startsWith('http') && !href.startsWith('#')) {
          link.href = pathToRoot + href;
        }
      });
      tempDiv.querySelectorAll('img').forEach(img => {
        const src = img.getAttribute('src');
        if (src && !src.startsWith('http') && !src.startsWith('data:') && !src.startsWith('/') && !src.startsWith('#')) {
          img.setAttribute('src', pathToRoot + src);
        }
      });

      // Insert the updated navbar into the placeholder
      placeholder.innerHTML = tempDiv.innerHTML;
      placeholder.querySelectorAll('#themeToggle, [data-theme-toggle]').forEach(btn => {
        btn.addEventListener('click', toggleDarkMode);
      });
      updateThemeToggle();

      // Mobile drawer toggle (< 1024px), framework-independent
      const mobileToggle = document.getElementById('mobileNavToggle');
      const mainNavbar = document.getElementById('mainNavbar');
      function closeMobileNav() {
        if (!mobileToggle || !mainNavbar) return;
        mobileToggle.setAttribute('aria-expanded', 'false');
        mainNavbar.classList.remove('is-open', 'show');
      }
      if (mobileToggle && mainNavbar) {
        mobileToggle.addEventListener('click', function (event) {
          event.stopPropagation();
          const open = mobileToggle.getAttribute('aria-expanded') === 'true';
          mobileToggle.setAttribute('aria-expanded', String(!open));
          mainNavbar.classList.toggle('is-open', !open);
          mainNavbar.classList.toggle('show', !open);
        });
        mainNavbar.addEventListener('click', function (event) {
          if (event.target.closest('a')) closeMobileNav();
        });
        document.addEventListener('click', function (event) {
          if (!placeholder.contains(event.target)) closeMobileNav();
        });
        document.addEventListener('keydown', function (event) {
          if (event.key === 'Escape') closeMobileNav();
        });
      }

      // Determine the current page and set the active class
      const currentPage = pathArray;
      const navLinks = document.querySelectorAll('.navbar-nav .nav-item > a');
      const navTabLinks = document.querySelectorAll('.nav .nav-tabs .nav-item a');
      
      const more = document.querySelector('.nav-more');
      const moreToggle = document.getElementById('moreToggle');
      const moreMenu = document.getElementById('moreMenu');
      const moreLinks = moreMenu ? moreMenu.querySelectorAll('a') : [];
      function closeMore() {
        if (!moreToggle || !moreMenu) return;
        moreToggle.setAttribute('aria-expanded', 'false');
        moreMenu.hidden = true;
      }
      if (more && moreToggle && moreMenu) {
        moreToggle.addEventListener('click', () => {
          const expanded = moreToggle.getAttribute('aria-expanded') === 'true';
          moreToggle.setAttribute('aria-expanded', String(!expanded));
          moreMenu.hidden = expanded;
        });
        document.addEventListener('click', event => {
          if (!more.contains(event.target)) closeMore();
        });
        more.addEventListener('focusout', event => {
          if (!more.contains(event.relatedTarget)) closeMore();
        });
        more.addEventListener('keydown', event => {
          if (event.key === 'Escape') {
            closeMore();
            moreToggle.focus();
            event.preventDefault();
          }
        });
        moreMenu.addEventListener('click', event => {
          if (event.target.closest('a')) closeMore();
        });
      }
      // Match section links separately so only the selected destination is current.
      function updateNavCurrent() {
        const pathname = window.location.pathname;
        const inBlog = /(?:^|\/)blog(?:\/|$)/.test(pathname);
        const inResearchSubpage = !inBlog && pathToRoot !== './';
        const isArchive = currentPage === 'research_archive.html';
        navLinks.forEach(link => {
          const url = new URL(link.href);
          const targetPage = url.pathname.split('/').pop();
          const isBlogLink = /(?:^|\/)blog\/?$/.test(url.pathname);
          const isResearchLink = targetPage === 'research.html';
          const samePage = (currentPage && targetPage === currentPage)
            || (inBlog && isBlogLink)
            || ((inResearchSubpage || isArchive) && isResearchLink);
          const active = samePage && (!url.hash || url.hash === window.location.hash);
          link.parentElement.classList.toggle('active', Boolean(active));
          if (active) link.setAttribute('aria-current', url.hash ? 'location' : 'page');
          else link.removeAttribute('aria-current');
        });
        moreLinks.forEach(link => {
          const url = new URL(link.href);
          const active = Boolean(currentPage && url.pathname.split('/').pop() === currentPage);
          if (active) link.setAttribute('aria-current', 'page');
          else link.removeAttribute('aria-current');
        });
        if (more) {
          more.classList.toggle('active', ['teaching.html', 'peer-review.html', 'outside-robotics.html'].includes(currentPage));
        }
      }
      updateNavCurrent();
      window.addEventListener('hashchange', updateNavCurrent);

      // Get the current tab from the URL fragment (only present on pages with nav-tabs)
      const activeTabEl = document.querySelector('.nav-tabs .nav-link.active');
      if (activeTabEl) {
        const currentTab = activeTabEl.getAttribute('href').replace('#', '');
        navTabLinks.forEach(tabLink => {
          const tabId = tabLink.getAttribute('href').replace('#', '');
          if (tabId === currentTab) {
            tabLink.classList.add('active');
            tabLink.setAttribute('aria-selected', 'true');
          } else {
            tabLink.classList.remove('active');
            tabLink.setAttribute('aria-selected', 'false');
          }
        });
      }
    })
    .catch(error => console.error('Error loading navbar:', error));
});

// Load the footer
document.addEventListener('DOMContentLoaded', function() {
  const pathToRoot = siteRoot();

  // Fetch and load the footer HTML
  fetch(pathToRoot + 'footer.html?v=20261223-editorial')
    .then(response => response.text())
    .then(data => {
      const tempDiv = document.createElement('div');
      tempDiv.innerHTML = data;

      // Update all relative links to use the correct root path
      const links = tempDiv.querySelectorAll('a');
      links.forEach(link => {
        const href = link.getAttribute('href');
        if (href && !href.startsWith('http') && !href.startsWith('#')) {
          link.href = pathToRoot + href;
        }
      });

      // Insert the loaded footer into the placeholder element
      const footerEl = document.getElementById('footer-placeholder');
      if (footerEl) footerEl.innerHTML = tempDiv.innerHTML;
    })
    .catch(error => console.error('Error loading footer:', error));
});

// Preserve configured demo speed when loading a clip or opening its enlarged view.
function configureDemoPlayback(video, rate) {
  var speed = Number(rate);
  if (!Number.isFinite(speed) || speed <= 0) return;
  function applySpeed() {
    video.defaultPlaybackRate = speed;
    video.playbackRate = speed;
  }
  applySpeed();
  video.addEventListener('loadedmetadata', applySpeed);
}
document.addEventListener('DOMContentLoaded', function () {
  syncThemeMedia();
  document.querySelectorAll('video[data-playback-rate]').forEach(function (video) {
    configureDemoPlayback(video, video.dataset.playbackRate);
  });
});

// Click-to-enlarge lightbox for demo media (ported from the EquiDexFlow project page).
// Targets the demo gifs/videos in research/software cards (.sw-video img), the index
// research row (.embed-responsive-item), and anything explicitly tagged .zoomable / .hw-vid.
document.addEventListener('DOMContentLoaded', function () {
  var overlay = document.createElement('div');
  overlay.className = 'lightbox-overlay';
  overlay.innerHTML = '<button class="lightbox-close" aria-label="Close">&times;</button><div class="lightbox-content"></div>';
  document.body.appendChild(overlay);
  var content = overlay.querySelector('.lightbox-content');
  var trigger = null;
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-label', 'Demo preview');

  function closeLightbox() {
    if (!overlay.classList.contains('is-open')) return;
    overlay.classList.remove('is-open');
    content.innerHTML = '';
    if (trigger) trigger.focus({ preventScroll: true });
    trigger = null;
  }

  var media = document.querySelectorAll('.hw-vid, .zoomable, .sw-video img, .embed-responsive-item, a[data-video-lightbox]');
  media.forEach(function (el) {
    var isVideoLink = el.matches('a[data-video-lightbox]');
    if (!isVideoLink) el.style.cursor = 'zoom-in';

    // Per-clip cue: a small expand badge in the corner so users see it's expandable.
    var container = el.parentElement;
    if (!isVideoLink && container && !container.querySelector('.zoom-cue')) {
      if (getComputedStyle(container).position === 'static') {
        container.style.position = 'relative';
      }
      var cue = document.createElement('span');
      cue.className = 'zoom-cue';
      cue.setAttribute('aria-hidden', 'true');
      cue.innerHTML = '<i class="fas fa-expand"></i>';
      container.appendChild(cue);
    }

    el.addEventListener('click', function (event) {
      if (isVideoLink && (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)) return;
      event.preventDefault();
      trigger = el;
      var node;
      if (isVideoLink || el.tagName.toLowerCase() === 'video') {
        var source = el.querySelector('source');
        var hasThemePair = Boolean(el.dataset && el.dataset.lightSrc && el.dataset.darkSrc);
        var lightboxOverride = el.dataset && el.dataset.lightboxSrc;
        var src = isVideoLink ? el.getAttribute('href') :
          lightboxOverride ? lightboxOverride :
          hasThemePair ? ((isDarkMode() && el.dataset.darkSrc) || el.dataset.lightSrc) :
          (source && source.getAttribute('src')) || el.getAttribute('src');
        var poster = (el.dataset && el.dataset.lightboxPoster) ? el.dataset.lightboxPoster :
          hasThemePair ?
          ((isDarkMode() && el.dataset.darkPoster) || el.dataset.lightPoster || '') :
          (el.getAttribute('poster') || '');
        node = document.createElement('video');
        node.autoplay = true;
        node.loop = true;
        node.muted = true;
        node.controls = true;
        node.setAttribute('controlslist', 'nodownload');
        node.setAttribute('playsinline', '');
        if (poster) node.setAttribute('poster', poster);
        if (hasThemePair) {
          node.dataset.lightSrc = el.dataset.lightSrc;
          node.dataset.darkSrc = el.dataset.darkSrc;
          if (el.dataset.lightPoster) node.dataset.lightPoster = el.dataset.lightPoster;
          if (el.dataset.darkPoster) node.dataset.darkPoster = el.dataset.darkPoster;
        }
        var s = document.createElement('source');
        s.setAttribute('src', src);
        s.setAttribute('type', 'video/mp4');
        node.appendChild(s);
        var lightboxRate = (el.dataset && el.dataset.lightboxPlaybackRate) ? el.dataset.lightboxPlaybackRate : null;
        configureDemoPlayback(node, lightboxRate || (isVideoLink ? (el.dataset.playbackRate || 1) : el.playbackRate));
      } else {
        node = document.createElement('img');
        node.setAttribute('src', el.getAttribute('src'));
        node.setAttribute('alt', el.getAttribute('alt') || '');
      }
      content.innerHTML = '';
      content.appendChild(node);
      overlay.setAttribute('aria-label', el.getAttribute('aria-label') || 'Demo preview');
      overlay.classList.add('is-open');
      overlay.querySelector('.lightbox-close').focus();
    });
  });

  overlay.addEventListener('click', function (e) {
    if (e.target === overlay || e.target.classList.contains('lightbox-close') || e.target.classList.contains('lightbox-content')) {
      closeLightbox();
    }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') closeLightbox();
  });
});


// Populate a native email link without embedding the address in the static HTML.
function initializeEmailLink() {
  const emailLink = document.getElementById('contact-email');
  if (emailLink) {
    emailLink.href = ['mailto:', 'enwerem', '@', 'umd', '.', 'edu'].join('');
  }
}
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initializeEmailLink, { once: true });
} else {
  initializeEmailLink();
}
