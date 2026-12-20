/**
 * SAIRA – page behaviour: header shadow, sticky mobile CTA, scroll reveal, footer year.
 * No tracking, no analytics, no third-party code.
 */
(function () {
  "use strict";

  var root = document.documentElement;
  root.classList.add("js");

  var yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  var header = document.querySelector(".site-header");
  var sticky = document.getElementById("sticky-cta");
  var stickyLink = sticky && sticky.querySelector("a");
  var heroCta = document.getElementById("hero-cta");
  var signup = document.getElementById("early-access");

  if (!("IntersectionObserver" in window)) {
    // Old browsers: show everything, keep sticky CTA hidden.
    document.querySelectorAll(".reveal").forEach(function (el) { el.classList.add("is-in"); });
    return;
  }

  /* Header border once the page scrolls */
  var onScroll = function () { header.classList.toggle("is-scrolled", window.scrollY > 8); };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* Sticky CTA: visible when the hero CTA is off-screen AND the form is not on screen */
  var heroVisible = true;
  var signupVisible = false;
  var submitted = false;

  function updateSticky() {
    var show = !heroVisible && !signupVisible && !submitted;
    sticky.classList.toggle("is-visible", show);
    sticky.setAttribute("aria-hidden", String(!show));
    stickyLink.tabIndex = show ? 0 : -1;
  }

  if (sticky && heroCta && signup) {
    new IntersectionObserver(function (entries) {
      heroVisible = entries[0].isIntersecting;
      updateSticky();
    }).observe(heroCta);

    new IntersectionObserver(function (entries) {
      signupVisible = entries[0].isIntersecting;
      updateSticky();
    }, { rootMargin: "0px 0px -20% 0px" }).observe(signup);

    document.addEventListener("saira:submitted", function () { submitted = true; updateSticky(); });
  }

  /* Scroll reveal */
  var revealObserver = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-in");
        revealObserver.unobserve(entry.target);
      }
    });
  }, { rootMargin: "0px 0px -8% 0px", threshold: 0.05 });

  document.querySelectorAll(".reveal").forEach(function (el, i) {
    // light stagger within each group
    el.style.transitionDelay = (i % 5) * 60 + "ms";
    revealObserver.observe(el);
  });
})();
