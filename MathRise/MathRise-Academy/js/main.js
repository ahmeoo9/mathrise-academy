/* MathRise Academy: interactions. Contact details live in config.js. */
(function () {
  "use strict";
  var cfg = window.MATHRISE_CONFIG || {};
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function value(key) {
    var v = String(cfg[key] || "").trim();
    return /^REPLACE_/i.test(v) ? "" : v;
  }

  /* ---------- configured links ---------- */
  var phone = value("whatsappNumber").replace(/[\s+\-()]/g, "");
  var email = value("contactEmail");
  var community = value("whatsappCommunityUrl");
  var links = {
    whatsapp: /^[1-9]\d{10,14}$/.test(phone)
      ? "https://wa.me/" + phone + "?text=" + encodeURIComponent("Hello, I would like to know more about " + (cfg.academyName || "the academy") + ".") : "",
    email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
      ? "mailto:" + email + "?subject=" + encodeURIComponent("Enquiry: mathematics coaching") : "",
    community: /^https:\/\/(chat\.whatsapp\.com|(www\.)?whatsapp\.com\/channel)\//.test(community) ? community : ""
  };

  var toast = $(".toast"), toastTimer;
  function notify(message) {
    toast.textContent = message;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.classList.remove("show"); }, 3500);
  }

  $$("[data-contact]").forEach(function (a) {
    var url = links[a.dataset.contact];
    if (url) {
      a.href = url;
      if (a.dataset.contact !== "email") { a.target = "_blank"; a.rel = "noopener"; }
    } else {
      a.removeAttribute("href");
      a.setAttribute("role", "link");
      a.setAttribute("tabindex", "0");
      a.setAttribute("aria-disabled", "true");
      a.textContent = a.dataset.label + " (coming soon)";
      var say = function () { notify("This contact option is coming soon."); };
      a.addEventListener("click", say);
      a.addEventListener("keydown", function (e) { if (e.key === "Enter") say(); });
    }
  });

  ["academyName", "tagline"].forEach(function (key) {
    if (value(key)) $$('[data-cfg="' + key + '"]').forEach(function (el) { el.textContent = value(key); });
  });
  $("#year").textContent = new Date().getFullYear();

  /* ---------- menu ---------- */
  var burger = $(".burger"), menu = $("#menu");
  function setMenu(open) {
    burger.setAttribute("aria-expanded", String(open));
    menu.classList.toggle("open", open);
  }
  burger.addEventListener("click", function () { setMenu(burger.getAttribute("aria-expanded") !== "true"); });
  menu.addEventListener("click", function (e) { if (e.target.closest("a")) setMenu(false); });
  document.addEventListener("click", function (e) { if (!e.target.closest(".site-header")) setMenu(false); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && menu.classList.contains("open")) { setMenu(false); burger.focus(); }
  });

  /* ---------- scroll: header, progress, active link, mobile CTA ---------- */
  var header = $(".site-header"), bar = $(".progress span"), cta = $(".mobile-cta");
  var navLinks = $$(".menu ul a");
  var sections = navLinks.map(function (a) { return $(a.getAttribute("href")); })
    .sort(function (a, b) { return a.offsetTop - b.offsetTop; });
  var ticking = false;
  function onScroll() {
    var y = window.scrollY, max = document.documentElement.scrollHeight - innerHeight;
    header.classList.toggle("scrolled", y > 8);
    bar.style.transform = "scaleX(" + (max > 0 ? Math.min(y / max, 1) : 0) + ")";
    var current = sections[0];
    sections.forEach(function (s) { if (s.getBoundingClientRect().top <= innerHeight * 0.35) current = s; });
    if (y >= max - 4) current = sections[sections.length - 1];
    navLinks.forEach(function (a) {
      var on = a.getAttribute("href") === "#" + current.id;
      a.classList.toggle("active", on);
      if (on) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current");
    });
    var reg = $("#register").getBoundingClientRect(), foot = $(".site-footer").getBoundingClientRect();
    cta.classList.toggle("hide", y < 420 || (reg.top < innerHeight && reg.bottom > 0) || foot.top < innerHeight);
    ticking = false;
  }
  addEventListener("scroll", function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  addEventListener("resize", onScroll);
  onScroll();

  /* ---------- reveal on scroll ---------- */
  var reveals = $$(".reveal");
  if ("IntersectionObserver" in window && !reduce) {
    var io = new IntersectionObserver(function (items) {
      items.forEach(function (i) { if (i.isIntersecting) { i.target.classList.add("in"); io.unobserve(i.target); } });
    }, { threshold: 0.08 });
    reveals.forEach(function (el) { io.observe(el); });
  } else reveals.forEach(function (el) { el.classList.add("in"); });

  /* ---------- teaching journey ---------- */
  var steps = $$(".step"), track = $(".track span");
  steps.forEach(function (b, i) {
    b.addEventListener("click", function () {
      steps.forEach(function (s, j) { s.classList.toggle("on", i === j); s.setAttribute("aria-pressed", String(i === j)); });
      track.style.width = (i / (steps.length - 1)) * 100 + "%";
    });
  });

  /* ---------- FAQ ---------- */
  var questions = $$(".faq-item button");
  questions.forEach(function (q) {
    q.addEventListener("click", function () {
      var open = q.getAttribute("aria-expanded") !== "true";
      questions.forEach(function (other) {
        var on = other === q && open;
        other.setAttribute("aria-expanded", String(on));
        document.getElementById(other.getAttribute("aria-controls")).classList.toggle("open", on);
      });
    });
  });
})();
