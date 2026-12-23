// Shared section links and responsive contents navigation for long project pages.
document.addEventListener('DOMContentLoaded', function () {
  var root = document.querySelector('[data-project-navigation]');
  if (!root) return;
  var headings = Array.from(root.querySelectorAll('h2, h3')).filter(function (heading) {
    return !heading.closest('header, figure, details, .dx-card, .dx-callout, .publication-title');
  });
  if (headings.length < 5) return;

  var layout = document.createElement('div');
  layout.className = 'project-navigation-layout';
  var article = document.createElement('div');
  article.className = 'project-navigation-content';
  var children = Array.from(root.children);
  var firstSection = children.find(function (child) {
    return child.matches('section') || child.contains(headings[0]);
  });
  if (!firstSection) return;
  root.insertBefore(layout, firstSection);
  var started = false;
  children.forEach(function (child) {
    if (child === firstSection) started = true;
    if (started && !child.matches('script, #footer-placeholder')) article.appendChild(child);
  });
  layout.appendChild(article);

  var aside = document.createElement('aside');
  aside.className = 'project-navigation';
  var details = document.createElement('details');
  var wideQuery = document.body.classList.contains('caron-layout') ? '(min-width: 1280px)' : '(min-width: 1101px)';
  details.open = window.matchMedia(wideQuery).matches;
  var summary = document.createElement('summary');
  summary.textContent = 'On this page';
  details.appendChild(summary);
  var nav = document.createElement('nav');
  nav.setAttribute('aria-label', 'On this page');
  var list = document.createElement('ul');
  var targets = [];
  headings.forEach(function (heading) {
    var text = heading.textContent.trim();
    var section = heading.closest('section');
    var target = heading.id ? heading :
      heading.tagName === 'H2' && section && section.id ? section : heading;
    if (!target.id) {
      var base = text.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'section';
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
    anchor.setAttribute('aria-label', 'Link to ' + text);
    heading.appendChild(anchor);
    var item = document.createElement('li');
    if (heading.tagName === 'H3') item.className = 'project-navigation-subsection';
    var link = document.createElement('a');
    link.href = '#' + target.id;
    link.textContent = text;
    item.appendChild(link);
    list.appendChild(item);
    targets.push({ element: target, link: link });
  });
  nav.appendChild(list);
  details.appendChild(nav);
  aside.appendChild(details);
  layout.appendChild(aside);
  var desktop = window.matchMedia(wideQuery);
  desktop.addEventListener('change', function (event) { details.open = event.matches; });
  var scheduled = false;
  function updateActive() {
    scheduled = false;
    var active = targets[0];
    targets.forEach(function (target) {
      if (target.element.getBoundingClientRect().top <= 120) active = target;
    });
    targets.forEach(function (target) {
      target.link.classList.toggle('is-active', target === active);
      if (target === active) target.link.setAttribute('aria-current', 'location');
      else target.link.removeAttribute('aria-current');
    });
  }
  window.addEventListener('scroll', function () {
    if (!scheduled) { scheduled = true; window.requestAnimationFrame(updateActive); }
  }, { passive: true });
  updateActive();
  // Honor existing deep links after the layout has been constructed.
  if (location.hash) {
    var initial = document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (initial) initial.scrollIntoView();
  }
});
