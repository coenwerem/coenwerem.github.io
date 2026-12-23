// Shared section links and DexReach-style responsive content browser
// (desktop right rail >= 1320px; collapsible floating "Contents" pill < 1320px)
// for standard project pages.
document.addEventListener('DOMContentLoaded', function () {
  var root = document.querySelector('[data-project-navigation]');
  if (!root) return;

  var headings = Array.from(root.querySelectorAll('h2, h3')).filter(function (heading) {
    if (heading.hasAttribute('data-toc-skip')) return false;
    if (heading.closest('header, details, .control-diagram, .dx-card, .dx-callout, .publication-title')) return false;
    if (heading.hasAttribute('data-toc')) return true;
    if (heading.closest('figure, .method-steps, .method-card, .edf-idea, .comparison-grid, .cvar-claims, .rl-results-grid')) return false;
    return true;
  });
  if (headings.length < 2) return;

  var rail = document.createElement('nav');
  rail.className = 'rail project-rail';
  rail.id = 'rail';
  rail.setAttribute('aria-label', 'On this page');

  var title = document.createElement('p');
  title.className = 'rail-title';
  title.textContent = 'On This Page';
  rail.appendChild(title);

  var topList = document.createElement('ol');
  var spyTargets = [];
  var railLinks = [];
  var currentTopItem = null;
  var currentSubList = null;

  headings.forEach(function (heading) {
    var fullText = heading.textContent.trim();
    var labelText = (heading.getAttribute('data-toc-label') || fullText).trim();
    var section = heading.closest('section');
    var target = (heading.tagName === 'H2' && section && section.id)
      ? section
      : (heading.id ? heading : (section && section.id && heading.tagName === 'H2' ? section : heading));

    if (!target.id) {
      var base = fullText.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'section';
      var id = base;
      var n = 2;
      while (document.getElementById(id)) id = base + '-' + n++;
      target.id = id;
    }
    target.classList.add('project-section-target');

    var anchor = document.createElement('a');
    anchor.className = 'project-heading-anchor';
    anchor.href = '#' + target.id;
    anchor.textContent = '#';
    anchor.setAttribute('aria-label', 'Link to ' + fullText);
    heading.appendChild(anchor);

    var item = document.createElement('li');
    var link = document.createElement('a');
    link.href = '#' + target.id;
    link.textContent = labelText;
    item.appendChild(link);

    if (heading.tagName === 'H2' || !currentTopItem) {
      topList.appendChild(item);
      currentTopItem = item;
      currentSubList = null;
    } else {
      if (!currentSubList) {
        currentSubList = document.createElement('ol');
        currentTopItem.appendChild(currentSubList);
      }
      currentSubList.appendChild(item);
    }

    railLinks.push(link);
    if (spyTargets.indexOf(target) < 0) spyTargets.push(target);
  });

  rail.appendChild(topList);

  var tocBtn = document.createElement('button');
  tocBtn.className = 'toc-btn project-toc-btn';
  tocBtn.type = 'button';
  tocBtn.id = 'tocToggle';
  tocBtn.setAttribute('aria-controls', 'rail');
  tocBtn.setAttribute('aria-expanded', 'false');
  tocBtn.innerHTML =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">' +
    '<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>' +
    '</svg>Contents';

  var tocBackdrop = document.createElement('div');
  tocBackdrop.className = 'toc-backdrop project-toc-backdrop';
  tocBackdrop.id = 'tocBackdrop';

  document.body.appendChild(rail);
  document.body.appendChild(tocBtn);
  document.body.appendChild(tocBackdrop);

  function setCurrent(id) {
    var current = null;
    railLinks.forEach(function (a) {
      var on = a.getAttribute('href') === '#' + id;
      a.classList.toggle('is-current', on);
      if (on) {
        a.setAttribute('aria-current', 'location');
        current = a;
      } else {
        a.removeAttribute('aria-current');
      }
    });
    Array.from(rail.querySelectorAll('li')).forEach(function (li) {
      li.classList.remove('is-open');
    });
    if (current) {
      var top = current.closest('.rail > ol > li');
      if (top) {
        top.classList.add('is-open');
        var parent = top.querySelector(':scope > a');
        if (parent && parent !== current) {
          parent.classList.add('is-current');
        }
      }
    }
  }

  var ticking = false;
  var lastId = null;
  function onScroll() {
    ticking = false;
    var line = window.innerHeight * 0.3;
    var id = spyTargets.length ? spyTargets[0].id : null;
    spyTargets.forEach(function (el) {
      if (!el.offsetParent && el.tagName !== 'SECTION') return;
      if (el.getBoundingClientRect().top <= line) id = el.id;
    });
    var atBottom = (window.innerHeight + window.scrollY) >= (document.documentElement.scrollHeight - 10);
    if (atBottom && spyTargets.length) {
      id = spyTargets[spyTargets.length - 1].id;
    }
    if (id !== lastId) {
      lastId = id;
      setCurrent(id);
    }
  }
  function requestSpy() {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(onScroll);
    }
  }
  window.addEventListener('scroll', requestSpy, { passive: true });
  window.addEventListener('resize', requestSpy);
  onScroll();

  function setToc(open) {
    document.body.classList.toggle('toc-open', open);
    tocBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
  }
  tocBtn.addEventListener('click', function () {
    setToc(!document.body.classList.contains('toc-open'));
  });
  tocBackdrop.addEventListener('click', function () {
    setToc(false);
  });
  rail.addEventListener('click', function (e) {
    if (e.target.closest('a')) setToc(false);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && document.body.classList.contains('toc-open')) {
      setToc(false);
      tocBtn.focus();
    }
  });
  var desktopQuery = window.matchMedia('(min-width: 1320px)');
  var onDesktopChange = function (e) {
    if (e.matches && document.body.classList.contains('toc-open')) setToc(false);
  };
  if (desktopQuery.addEventListener) desktopQuery.addEventListener('change', onDesktopChange);
  else if (desktopQuery.addListener) desktopQuery.addListener(onDesktopChange);

  if (location.hash) {
    var initial = document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (initial) initial.scrollIntoView();
  }
});
