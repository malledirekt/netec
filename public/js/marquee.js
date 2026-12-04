/*
 * Netec – Laufbänder (.marquee).
 * Laufen langsam von selbst durch und lassen sich per Daumen (Touch) oder
 * Maus (Ziehen, Trackpad, Mausrad mit Shift) manuell verschieben.
 * Der zweite .marquee-group-Satz ist eine Kopie für die Endlosschleife.
 * .marquee-reverse läuft in Gegenrichtung. Bei "reduzierter Bewegung" kein Autolauf.
 */
(function () {
  "use strict";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var LOOP_SECONDS = 70;   // Dauer für einen kompletten Durchlauf
  var RESUME_MS = 2500;    // Pause nach manueller Bedienung

  document.querySelectorAll(".marquee").forEach(function (el) {
    var track = el.querySelector(".marquee-track");
    if (!track) return;
    var dir = el.classList.contains("marquee-reverse") ? -1 : 1;
    var pos = 0, hover = false, holding = false, resumeAt = 0, last = 0;

    function half() { return track.scrollWidth / 2; }
    function wrap() {
      if (reduce) return;
      var h = half();
      if (h <= el.clientWidth) return;
      if (el.scrollLeft >= h) el.scrollLeft -= h;
      else if (el.scrollLeft <= 0) el.scrollLeft += h;
    }
    function pauseBriefly() { resumeAt = performance.now() + RESUME_MS; }

    // Manuelles Scrollen erkennen (Touch, Trackpad, Ziehen) und Position übernehmen
    el.addEventListener("scroll", function () {
      if (Math.abs(el.scrollLeft - pos) > 2) {
        wrap();
        pos = el.scrollLeft;
        pauseBriefly();
      }
    }, { passive: true });

    el.addEventListener("mouseenter", function () { hover = true; });
    el.addEventListener("mouseleave", function () { hover = false; });
    el.addEventListener("focusin", function () { hover = true; });
    el.addEventListener("focusout", function () { hover = false; });
    el.addEventListener("touchstart", function () { holding = true; }, { passive: true });
    el.addEventListener("touchend", function () { holding = false; pauseBriefly(); }, { passive: true });
    el.addEventListener("touchcancel", function () { holding = false; pauseBriefly(); }, { passive: true });

    // Ziehen mit der Maus
    var dragX = null, dragStart = 0, dragged = false;
    el.addEventListener("pointerdown", function (e) {
      if (e.pointerType !== "mouse" || e.button !== 0) return;
      dragX = e.clientX; dragStart = el.scrollLeft; dragged = false;
    });
    window.addEventListener("pointermove", function (e) {
      if (dragX === null) return;
      var dx = e.clientX - dragX;
      if (!dragged && Math.abs(dx) > 5) { dragged = true; el.classList.add("is-dragging"); }
      if (dragged) { el.scrollLeft = dragStart - dx; wrap(); pos = el.scrollLeft; dragStart = pos + dx; pauseBriefly(); }
    });
    window.addEventListener("pointerup", function () {
      if (dragX === null) return;
      dragX = null; el.classList.remove("is-dragging");
      if (dragged) pauseBriefly();
    });
    // Nach dem Ziehen keinen Link öffnen
    el.addEventListener("click", function (e) {
      if (dragged) { e.preventDefault(); e.stopPropagation(); dragged = false; }
    }, true);
    el.addEventListener("dragstart", function (e) { e.preventDefault(); });

    if (reduce) return;

    // Autolauf
    function start() {
      if (dir < 0) el.scrollLeft = half();
      pos = el.scrollLeft;
      last = performance.now();
      requestAnimationFrame(tick);
    }
    function tick(now) {
      var dt = Math.min(now - last, 100) / 1000;
      last = now;
      if (!hover && !holding && dragX === null && now >= resumeAt) {
        var h = half();
        pos += dir * (h / LOOP_SECONDS) * dt;
        if (pos >= h) pos -= h;
        else if (pos <= 0) pos += h;
        el.scrollLeft = pos;
      }
      requestAnimationFrame(tick);
    }
    if (document.readyState === "complete") start();
    else window.addEventListener("load", start);
  });
})();
