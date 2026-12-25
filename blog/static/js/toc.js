// Engineering Notes reading ergonomics: dynamic title-inherited BibTeX citations,
// heading hover anchors, code copy buttons, and DexReach-style responsive content
// browser (right rail >= 1320px; collapsible floating "Contents" pill < 1320px).
document.addEventListener('DOMContentLoaded', function () {
  var MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
  var MONTH_NAMES = {
    january: 'jan', february: 'feb', march: 'mar', april: 'apr', may: 'may', june: 'jun',
    july: 'jul', august: 'aug', september: 'sep', october: 'oct', november: 'nov', december: 'dec',
    jan: 'jan', feb: 'feb', mar: 'mar', apr: 'apr', jun: 'jun', jul: 'jul',
    aug: 'aug', sep: 'sep', sept: 'sep', oct: 'oct', nov: 'nov', dec: 'dec'
  };
  var KEY_STOPWORDS = {
    a: 1, an: 1, the: 1, and: 1, or: 1, of: 1, on: 1, in: 1, to: 1, for: 1,
    with: 1, from: 1, by: 1, at: 1, via: 1, into: 1, over: 1, under: 1,
    through: 1, across: 1, between: 1, without: 1, using: 1, as: 1, is: 1, are: 1
  };

  function escHtml(s) {
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  function cleanSpaces(s) {
    return String(s || '').replace(/\s+/g, ' ').trim();
  }

  function protectBibtexSubtoken(tok) {
    if (!tok || tok.indexOf('{') !== -1 || tok.indexOf('}') !== -1) return tok;
    var m = /^([^A-Za-z0-9]*)([A-Za-z0-9]+(?:['\u2019][A-Za-z0-9]+)?)([^A-Za-z0-9]*)$/.exec(tok);
    if (!m) return tok;
    var lead = m[1], core = m[2], trail = m[3];
    var upperCount = (core.match(/[A-Z]/g) || []).length;
    var hasInternalUpper = /[A-Z]/.test(core.slice(1));
    if (upperCount >= 2 || hasInternalUpper) {
      return lead + '{' + core + '}' + trail;
    }
    return tok;
  }

  function protectBibtexTitle(title) {
    var clean = cleanSpaces(title);
    if (!clean || (clean.indexOf('{') !== -1 && clean.indexOf('}') !== -1)) return clean;
    return clean.split(' ').map(function (word) {
      return word.split(/([\/\u2013\u2014-])/).map(function (part, idx) {
        return idx % 2 === 1 ? part : protectBibtexSubtoken(part);
      }).join('');
    }).join(' ');
  }

  function parseAuthors(rawAuthor) {
    var raw = cleanSpaces(rawAuthor);
    if (!raw) raw = 'Clinton Enwerem';
    // Already in BibTeX "Last, First and Last, First" form
    if (/,/.test(raw) && /\band\b/.test(raw)) {
      var parts = raw.split(/\s+and\s+/);
      if (parts.every(function (p) { return p.indexOf(',') !== -1; })) {
        return {
          bibtex: parts.map(cleanSpaces).join(' and '),
          firstSurname: cleanSpaces(parts[0].split(',')[0])
        };
      }
    }
    var normalized = raw
      .replace(/\s*,?\s+(?:and|&)\s+/gi, ' | ')
      .replace(/\s*,\s*/g, ' | ');
    var names = normalized.split('|').map(cleanSpaces).filter(Boolean);
    if (!names.length) names = ['Clinton Enwerem'];
    var firstSurname = 'enwerem';
    var formatted = names.map(function (full, idx) {
      var tokens = full.split(/\s+/);
      if (tokens.length === 1) {
        if (idx === 0) firstSurname = tokens[0];
        return tokens[0];
      }
      var last = tokens[tokens.length - 1];
      var given = tokens.slice(0, -1).join(' ');
      if (idx === 0) firstSurname = last;
      return last + ', ' + given;
    });
    return {
      bibtex: formatted.join(' and '),
      firstSurname: firstSurname
    };
  }

  function parseDateInfo(timeEl, overrideYear, overrideMonth) {
    var year = cleanSpaces(overrideYear);
    var month = cleanSpaces(overrideMonth).toLowerCase();
    if (timeEl) {
      var dt = cleanSpaces(timeEl.getAttribute('datetime'));
      var mIso = /^(\d{4})(?:-(\d{2}))?/.exec(dt);
      if (mIso) {
        if (!year) year = mIso[1];
        if (!month && mIso[2]) {
          var mIdx = parseInt(mIso[2], 10) - 1;
          if (mIdx >= 0 && mIdx < 12) month = MONTHS[mIdx];
        }
      }
      if (!year || !month) {
        var txt = cleanSpaces(timeEl.textContent);
        var mYear = /\b(20\d{2}|19\d{2})\b/.exec(txt);
        if (!year && mYear) year = mYear[1];
        var words = txt.toLowerCase().replace(/[^a-z\s]/g, ' ').split(/\s+/);
        for (var i = 0; i < words.length && !month; i++) {
          if (MONTH_NAMES[words[i]]) month = MONTH_NAMES[words[i]];
        }
      }
    }
    if (!year) year = String(new Date().getFullYear());
    if (month && MONTH_NAMES[month]) month = MONTH_NAMES[month];
    return { year: year, month: month };
  }

  function deriveCitationKey(firstSurname, year, title) {
    var surnameSlug = String(firstSurname || 'enwerem')
      .normalize('NFKD')
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '') || 'enwerem';
    var words = cleanSpaces(title)
      .normalize('NFKD')
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter(function (w) { return w.length >= 2 && !KEY_STOPWORDS[w]; });
    var titleSlug = words.slice(0, 2).join('') || 'note';
    return surnameSlug + year + titleSlug;
  }

  function extractAuthorFromMetaEl(metaEl) {
    if (!metaEl) return '';
    var text = metaEl.textContent || '';
    var head = text.split('\u00b7')[0];
    return cleanSpaces(head);
  }

  function buildBibtexEntry(opts) {
    var title = cleanSpaces(opts.title);
    var authorInfo = parseAuthors(opts.author);
    var dateInfo = parseDateInfo(opts.timeEl, opts.year, opts.month);
    var key = cleanSpaces(opts.key) || deriveCitationKey(authorInfo.firstSurname, dateInfo.year, title);
    var howpublished = cleanSpaces(opts.howpublished) || 'Engineering Note';
    var url = cleanSpaces(opts.url);

    var lines = [
      '@misc{' + key + ',',
      '  title        = {' + protectBibtexTitle(title) + '},',
      '  author       = {' + authorInfo.bibtex + '},',
      '  year         = {' + dateInfo.year + '},'
    ];
    if (dateInfo.month) {
      lines.push('  month        = ' + dateInfo.month + ',');
    }
    lines.push('  howpublished = {' + howpublished + '}' + (url ? ',' : ''));
    if (url) {
      lines.push('  url          = {' + url + '}');
    }
    lines.push('}');
    return lines.join('\n');
  }

  function highlightBibtexHtml(bib) {
    return bib.split('\n').map(function (line, idx) {
      if (idx === 0) {
        var mHead = /^(@[a-zA-Z]+)(\{)([^,]+)(,)$/.exec(line);
        if (mHead) {
          return '<span class="tok-cmd">' + escHtml(mHead[1]) + '</span>' +
            escHtml(mHead[2]) +
            '<span class="tok-val">' + escHtml(mHead[3]) + '</span>' +
            escHtml(mHead[4]);
        }
      }
      var mField = /^(\s+)([a-zA-Z]+)(\s*=\s*)(.+)$/.exec(line);
      if (mField) {
        return escHtml(mField[1]) +
          '<span class="tok-flag">' + escHtml(mField[2]) + '</span>' +
          escHtml(mField[3]) +
          escHtml(mField[4]);
      }
      return escHtml(line);
    }).join('\n');
  }

  function canonicalBaseUrl() {
    var link = document.querySelector('link[rel="canonical"]');
    if (link && link.getAttribute('href')) {
      return link.getAttribute('href').trim();
    }
    return 'https://clintonenwerem.com' + window.location.pathname.replace(/index\.html$/, '');
  }

  // 0a. Automatic dynamic citation section & header/TOC link on individual Engineering Note pages
  var articleBody = document.querySelector('.blog-body');
  var hero = document.querySelector('.gdf-hero');
  if (articleBody && !articleBody.hasAttribute('data-citation-disable')) {
    var dataset = Object.assign({}, hero ? hero.dataset : {}, articleBody.dataset);
    var h1El = (hero && hero.querySelector('.gdf-title, h1')) || document.querySelector('h1');
    var ogTitle = document.querySelector('meta[property="og:title"]');
    var rawTitle = dataset.citationTitle ||
      (h1El ? h1El.textContent : '') ||
      (ogTitle ? ogTitle.getAttribute('content') : '') ||
      document.title.replace(/\s*\|\s*Clinton Enwerem.*$/i, '');

    var metaAuthorTag = document.querySelector('meta[name="author"]');
    var heroMeta = hero ? hero.querySelector('.blog-meta') : null;
    var rawAuthor = dataset.citationAuthor ||
      (heroMeta ? extractAuthorFromMetaEl(heroMeta) : '') ||
      (metaAuthorTag ? metaAuthorTag.getAttribute('content') : '');
    var timeEl = heroMeta ? heroMeta.querySelector('time') : document.querySelector('time[datetime]');
    var noteUrl = dataset.citationUrl || canonicalBaseUrl();

    if (!document.getElementById('BibTeX') && !document.getElementById('citation')) {
      var bibText = buildBibtexEntry({
        title: rawTitle,
        author: rawAuthor,
        timeEl: timeEl,
        year: dataset.citationYear,
        month: dataset.citationMonth,
        key: dataset.citationKey,
        howpublished: dataset.citationHowpublished,
        url: noteUrl
      });

      var citeSection = document.createElement('section');
      citeSection.className = 'blog-citation';
      citeSection.id = 'citation';
      citeSection.setAttribute('aria-labelledby', 'BibTeX');

      var citeHeading = document.createElement('h2');
      citeHeading.id = 'BibTeX';
      citeHeading.textContent = 'BibTeX';

      var citePre = document.createElement('pre');
      citePre.setAttribute('data-lang', 'bibtex');
      var citeCode = document.createElement('code');
      citeCode.className = 'language-bibtex';
      citeCode.innerHTML = highlightBibtexHtml(bibText);
      citePre.appendChild(citeCode);

      citeSection.appendChild(citeHeading);
      citeSection.appendChild(citePre);
      articleBody.appendChild(citeSection);
    }

    var targetHash = document.getElementById('BibTeX') ? '#BibTeX' : '#citation';
    if (heroMeta && !heroMeta.querySelector('a[href="#BibTeX"], a[href="#citation"], .blog-cite-link')) {
      heroMeta.appendChild(document.createTextNode(' \u00b7 '));
      var citeLink = document.createElement('a');
      citeLink.href = targetHash;
      citeLink.className = 'blog-cite-link';
      citeLink.textContent = 'BibTeX';
      heroMeta.appendChild(citeLink);
    }

    var tocList = document.querySelector('.blog-toc > ol');
    if (tocList && !tocList.querySelector('a[href="#BibTeX"], a[href="#citation"]')) {
      var tocLi = document.createElement('li');
      var tocA = document.createElement('a');
      tocA.href = targetHash;
      tocA.textContent = 'BibTeX';
      tocLi.appendChild(tocA);
      tocList.appendChild(tocLi);
    }
  }

  // 0b. Automatic dynamic citation links & expandable BibTeX drawers on the Engineering Notes index (/blog/)
  var blogCards = Array.from(document.querySelectorAll('.blog-list .blog-card'));
  if (blogCards.length) {
    var baseCanonical = canonicalBaseUrl();
    if (!/\/$/.test(baseCanonical)) baseCanonical += '/';

    blogCards.forEach(function (card, idx) {
      if (card.hasAttribute('data-citation-disable') || card.querySelector('.blog-card-cite-toggle')) return;
      var titleAnchor = card.querySelector('h2 a, h3 a');
      var headingEl = card.querySelector('h2, h3');
      var cardBody = (headingEl && headingEl.parentElement) || card;
      var metaEl = card.querySelector('.blog-meta');
      var timeEl = metaEl ? metaEl.querySelector('time') : card.querySelector('time');
      var relHref = titleAnchor ? titleAnchor.getAttribute('href') : '';
      var noteUrl = card.dataset.citationUrl || (relHref ? new URL(relHref, baseCanonical).href : baseCanonical);
      var cardTitle = card.dataset.citationTitle || (titleAnchor ? titleAnchor.textContent : (headingEl ? headingEl.textContent : ''));
      var cardAuthor = card.dataset.citationAuthor || extractAuthorFromMetaEl(metaEl);

      var bibText = buildBibtexEntry({
        title: cardTitle,
        author: cardAuthor,
        timeEl: timeEl,
        year: card.dataset.citationYear,
        month: card.dataset.citationMonth,
        key: card.dataset.citationKey,
        howpublished: card.dataset.citationHowpublished,
        url: noteUrl
      });

      var drawerId = 'blog-card-bib-' + idx;
      var linksRow = card.querySelector('.blog-card-links');
      if (!linksRow) {
        linksRow = document.createElement('p');
        linksRow.className = 'editorial-links blog-card-links';
        if (relHref) {
          var readLink = document.createElement('a');
          readLink.href = relHref;
          readLink.textContent = 'Note';
          linksRow.appendChild(readLink);
          var sep = document.createElement('span');
          sep.className = 'link-sep';
          sep.setAttribute('aria-hidden', 'true');
          sep.innerHTML = '&bull;';
          linksRow.appendChild(sep);
        }
        cardBody.appendChild(linksRow);
      }

      var toggleLink = document.createElement('a');
      toggleLink.href = (relHref || '') + '#BibTeX';
      toggleLink.className = 'blog-card-cite-toggle';
      toggleLink.setAttribute('role', 'button');
      toggleLink.setAttribute('aria-expanded', 'false');
      toggleLink.setAttribute('aria-controls', drawerId);
      toggleLink.textContent = 'BibTeX';
      linksRow.appendChild(toggleLink);

      var drawer = document.createElement('div');
      drawer.className = 'blog-card-bib';
      drawer.id = drawerId;
      drawer.hidden = true;

      var pre = document.createElement('pre');
      pre.setAttribute('data-lang', 'bibtex');
      var code = document.createElement('code');
      code.className = 'language-bibtex';
      code.innerHTML = highlightBibtexHtml(bibText);
      pre.appendChild(code);
      drawer.appendChild(pre);
      card.appendChild(drawer);

      toggleLink.addEventListener('click', function (e) {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
        e.preventDefault();
        var nextOpen = drawer.hidden;
        drawer.hidden = !nextOpen;
        toggleLink.setAttribute('aria-expanded', nextOpen ? 'true' : 'false');
      });
    });
  }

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

  // 2. Code block copy buttons (article body + index card BibTeX drawers)
  document.querySelectorAll('.blog-body pre, .blog-card-bib pre').forEach(function (pre) {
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
      var text = (code ? code.textContent : pre.textContent).replace(/\n$/, '');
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

  // If the page loaded with #BibTeX or #citation in the URL hash, scroll to the dynamically injected section
  if (window.location.hash) {
    var rawHash = decodeURIComponent(window.location.hash.slice(1));
    var hashTarget = document.getElementById(rawHash) ||
      (/^bibtex$/i.test(rawHash) ? document.getElementById('BibTeX') : null) ||
      (/^citation$/i.test(rawHash) ? document.getElementById('citation') : null);
    if (hashTarget) {
      window.requestAnimationFrame(function () {
        hashTarget.scrollIntoView();
      });
    }
  }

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
