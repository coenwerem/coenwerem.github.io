// Blog reading ergonomics: sticky sidebar TOC scroll-spy, heading anchors, and code copy buttons.
document.addEventListener('DOMContentLoaded', function () {
  // 1. Heading hover anchors (#)
  document.querySelectorAll('.blog-body h2[id], .blog-body h3[id]').forEach(function (heading) {
    if (heading.querySelector('.blog-heading-anchor')) return;
    const anchor = document.createElement('a');
    anchor.className = 'blog-heading-anchor';
    anchor.href = '#' + heading.id;
    anchor.textContent = '#';
    anchor.setAttribute('aria-label', 'Link to ' + heading.textContent.trim());
    heading.appendChild(anchor);
  });

  // 2. Code block copy buttons
  document.querySelectorAll('.blog-body pre').forEach(function (pre) {
    if (pre.parentElement && pre.parentElement.classList.contains('blog-code-wrap')) return;
    const wrap = document.createElement('div');
    wrap.className = 'blog-code-wrap';
    pre.parentNode.insertBefore(wrap, pre);
    wrap.appendChild(pre);

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'blog-copy-btn';
    btn.textContent = 'Copy';
    btn.setAttribute('aria-label', 'Copy code to clipboard');
    wrap.appendChild(btn);

    let timer = null;
    btn.addEventListener('click', function () {
      const code = pre.querySelector('code');
      const text = code ? code.innerText : pre.innerText;
      const done = function () {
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
        const ta = document.createElement('textarea');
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

  // 3. Sticky sidebar TOC scroll-spy
  const tocLinks = Array.from(document.querySelectorAll('.blog-toc a[href^="#"]'));
  if (!tocLinks.length) return;

  const entries = tocLinks
    .map(function (link) {
      const id = decodeURIComponent(link.getAttribute('href').slice(1));
      const heading = document.getElementById(id);
      return heading ? { id: id, link: link, heading: heading } : null;
    })
    .filter(Boolean);
  if (!entries.length) return;

  let currentId = entries[0].id;
  function setActive(id) {
    if (!id) return;
    currentId = id;
    entries.forEach(function (item) {
      const active = item.id === id;
      item.link.classList.toggle('is-active', active);
      if (active) item.link.setAttribute('aria-current', 'location');
      else item.link.removeAttribute('aria-current');
    });
  }

  function updateFromScroll() {
    const threshold = 110;
    let chosen = entries[0].id;
    for (const item of entries) {
      if (item.heading.getBoundingClientRect().top <= threshold) {
        chosen = item.id;
      } else {
        break;
      }
    }
    if (chosen !== currentId) setActive(chosen);
  }

  let ticking = false;
  window.addEventListener('scroll', function () {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(function () {
        updateFromScroll();
        ticking = false;
      });
    }
  }, { passive: true });

  setActive(entries[0].id);
  updateFromScroll();
});
