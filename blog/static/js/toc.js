// Engineering Notes reading ergonomics: heading hover anchors, code copy buttons,
// and DexReach-style responsive content browser (right rail >= 1320px;
// collapsible floating "Contents" pill < 1320px).
document.addEventListener('DOMContentLoaded', function () {
  // 1. Heading hover anchors (#)
  document.querySelectorAll('.blog-body h2[id], .blog-body h3[id]').forEach(function (heading) {
    if (heading.querySelector('.blog-heading-anchor')) return;
    var anchor = document.createElement('a');
    anchor.className = 'blog-heading-anchor';
    anchor.href = '#' + heading.id;
    anchor.textContent = '#';
    anchor.setAttribute('aria-label', 'Link to ' + heading.textContent.trim());
    heading.appendChild(anchor);
  });

  // 2. Code block copy buttons
  document.querySelectorAll('.blog-body pre').forEach(function (pre) {
    if (pre.parentElement && pre.parentElement.classList.contains('blog-code-wrap')) return;
    var wrap = document.createElement('div');
    wrap.className = 'blog-code-wrap';
    pre.parentNode.insertBefore(wrap, pre);
    wrap.appendChild(pre);

    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'blog-copy-btn';
    btn.textContent = 'Copy';
    btn.setAttribute('aria-label', 'Copy code to clipboard');
    wrap.appendChild(btn);

    var timer = null;
    btn.addEventListener('click', function () {
      var code = pre.querySelector('code');
      var text = code ? code.innerText : pre.innerText;
      var done = function () {
        btn.textContent = 'Copied';
        btn.classList.add('is-copied');
        clearTimeout(timer);
        timer = setTimeout(function () {
          btn.textContent = 'Copy';
          btn.classList.remove('is-copied');
        }, 1600);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done).catch(function () {});
      } else {
        var ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand('copy'); done(); } catch (e) {}
        document.body.removeChild(ta);
      }
    });
  });

  // 3. Content browser (right rail >= 1320px; collapsible "Contents" pill < 1320px)
  var sidebar = document.querySelector('.blog-sidebar');
  var toc = document.querySelector('.blog-toc');
  var tocLinks = Array.from(document.querySelectorAll('.blog-toc a[href^="#"]'));
  if (!sidebar || !toc || !tocLinks.length) return;
  if (!sidebar.id) sidebar.id = 'rail';

  var titleEl = toc.querySelector('.blog-toc-title');
  if (titleEl) titleEl.textContent = 'On This Page';

  var tocBtn = document.createElement('button');
  tocBtn.className = 'toc-btn blog-toc-btn';
  tocBtn.type = 'button';
  tocBtn.id = 'tocToggle';
  tocBtn.setAttribute('aria-controls', sidebar.id);
  tocBtn.setAttribute('aria-expanded', 'false');
  tocBtn.innerHTML =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">' +
    '<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>' +
    '</svg>Contents';

  var tocBackdrop = document.createElement('div');
  tocBackdrop.className = 'toc-backdrop blog-toc-backdrop';
  tocBackdrop.id = 'tocBackdrop';

  document.body.appendChild(tocBtn);
  document.body.appendChild(tocBackdrop);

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
  sidebar.addEventListener('click', function (e) {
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

  var entries = tocLinks
    .map(function (link) {
      var id = decodeURIComponent(link.getAttribute('href').slice(1));
      var heading = document.getElementById(id);
      return heading ? { id: id, link: link, heading: heading } : null;
    })
    .filter(Boolean);
  if (!entries.length) return;

  var currentId = null;
  function setActive(id) {
    if (!id) return;
    currentId = id;
    var activeLink = null;
    entries.forEach(function (item) {
      var active = item.id === id;
      item.link.classList.toggle('is-active', active);
      item.link.classList.toggle('is-current', active);
      if (active) {
        item.link.setAttribute('aria-current', 'location');
        activeLink = item.link;
      } else {
        item.link.removeAttribute('aria-current');
      }
    });
    Array.from(toc.querySelectorAll('li')).forEach(function (li) {
      li.classList.remove('is-open');
    });
    if (activeLink) {
      var topItem = activeLink.closest('.blog-toc > ol > li');
      if (topItem) {
        topItem.classList.add('is-open');
        var parentLink = topItem.querySelector(':scope > a');
        if (parentLink && parentLink !== activeLink) {
          parentLink.classList.add('is-active');
          parentLink.classList.add('is-current');
        }
      }
    }
  }

  function updateFromScroll() {
    var threshold = window.innerHeight * 0.3;
    var chosen = entries[0].id;
    entries.forEach(function (item) {
      if (item.heading.getBoundingClientRect().top <= threshold) {
        chosen = item.id;
      }
    });
    var atBottom = (window.innerHeight + window.scrollY) >= (document.documentElement.scrollHeight - 10);
    if (atBottom && entries.length) {
      chosen = entries[entries.length - 1].id;
    }
    if (chosen !== currentId) setActive(chosen);
  }

  var ticking = false;
  function requestSpy() {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(function () {
        ticking = false;
        updateFromScroll();
      });
    }
  }
  window.addEventListener('scroll', requestSpy, { passive: true });
  window.addEventListener('resize', requestSpy);
  updateFromScroll();
});
