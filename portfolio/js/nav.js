// Collapsible main navigation for small screens.
// Without JavaScript the links simply stay visible.
(function () {
  const nav = document.querySelector('.site-header .nav');
  if (!nav) return;
  const toggle = nav.querySelector('.nav-toggle');
  const links = nav.querySelector('.nav-links');
  if (!toggle || !links) return;

  nav.classList.add('nav-js');
  toggle.hidden = false;

  function setOpen(open) {
    nav.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
  }

  toggle.addEventListener('click', function () {
    setOpen(toggle.getAttribute('aria-expanded') !== 'true');
  });

  // Close with Escape, or when a link is chosen.
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && nav.classList.contains('is-open')) {
      setOpen(false);
      toggle.focus();
    }
  });
  links.addEventListener('click', function (e) {
    if (e.target.closest('a')) setOpen(false);
  });

  // Reset when the screen grows past the mobile breakpoint.
  window.matchMedia('(min-width: 721px)').addEventListener('change', function (e) {
    if (e.matches) setOpen(false);
  });
})();
