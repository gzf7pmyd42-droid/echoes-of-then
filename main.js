/* Echoes of Then – page behaviour */
(function () {
  "use strict";
  var site = window.SITE || {};
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  function parseDate(s) {
    var p = String(s || "").split("-");
    return { y: p[0], m: parseInt(p[1], 10), d: parseInt(p[2], 10) };
  }
  function longDate(s) {
    var d = parseDate(s);
    return d.d + " " + (MONTHS[d.m - 1] || "") + " " + d.y;
  }
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  /* ---- Steam buttons: become links as soon as data.js has a steamUrl ---- */
  ["steam-pill", "steam-pill-2"].forEach(function (id) {
    var pill = document.getElementById(id);
    if (pill && site.steamUrl) {
      pill.href = site.steamUrl;
      pill.target = "_blank";
      pill.rel = "noopener";
      pill.removeAttribute("aria-disabled");
      pill.hidden = false;
      pill.querySelector(".pill__label").textContent = "Wishlist on Steam";
    }
  });

  /* ---- Glitch titles: copy text for the colour slices, glitch now and then ---- */
  document.querySelectorAll(".glitch").forEach(function (title, i) {
    title.querySelectorAll(".glitch__line").forEach(function (l) { l.setAttribute("data-line", l.textContent); });
    if (reduce) return;
    var glitch = function () {
      title.classList.remove("is-glitching");
      void title.offsetWidth;
      title.classList.add("is-glitching");
    };
    setTimeout(glitch, 500 + i * 900);
    (function loop() { setTimeout(function () { glitch(); loop(); }, 3200 + Math.random() * 4200); })();
  });

  /* ---- Draggable seams (hero and compare pictures) ---- */
  function makeSeam(box, handle, prop, min, max, label) {
    var pos = 50;
    var set = function (p) {
      pos = Math.max(min, Math.min(max, p));
      box.style.setProperty(prop, pos + "%");
      handle.setAttribute("aria-valuenow", Math.round(pos));
      handle.setAttribute("aria-valuetext", Math.round(pos) + "% " + label[0] + ", " + Math.round(100 - pos) + "% " + label[1]);
    };
    var fromEvent = function (e) {
      var r = box.getBoundingClientRect();
      set(((e.clientX - r.left) / r.width) * 100);
    };
    handle.addEventListener("pointerdown", function (e) {
      handle.setPointerCapture(e.pointerId);
      handle.classList.add("is-drag");
      fromEvent(e);
    });
    handle.addEventListener("pointermove", function (e) { if (handle.classList.contains("is-drag")) fromEvent(e); });
    var end = function () { handle.classList.remove("is-drag"); };
    handle.addEventListener("pointerup", end);
    handle.addEventListener("pointercancel", end);
    handle.addEventListener("keydown", function (e) {
      var k = { ArrowLeft: -5, ArrowRight: 5 }[e.key];
      if (k) { set(pos + k); e.preventDefault(); }
      if (e.key === "Home") { set(min); e.preventDefault(); }
      if (e.key === "End") { set(max); e.preventDefault(); }
    });
    // clicking anywhere on a compare picture moves the line there
    if (box !== handle.parentNode || prop === "--pos") {
      box.addEventListener("pointerdown", function (e) { if (e.target !== handle && !handle.contains(e.target)) fromEvent(e); });
    }
  }
  var hero = document.querySelector(".hero");
  var heroSeam = document.querySelector(".hero .seam");
  if (hero && heroSeam) makeSeam(hero, heroSeam, "--split", 10, 90, ["1715", "today"]);
  document.querySelectorAll("[data-compare]").forEach(function (box) {
    makeSeam(box, box.querySelector(".compare__seam"), "--pos", 0, 100, ["1715", "today"]);
  });

  /* ---- Status from data.js ---- */
  var st = site.status || {};
  var fill = function (id, items) {
    var ul = document.getElementById(id);
    if (!ul) return;
    (items || []).forEach(function (t) { ul.appendChild(el("li", null, t)); });
    if (!items || !items.length) ul.parentNode.querySelectorAll("#" + id).forEach(function (n) { n.hidden = true; });
  };
  fill("status-done", st.done);
  fill("status-now", st.inProgress);
  fill("status-next", st.next);
  if (!st.next || !st.next.length) { var ln = document.querySelector(".label--next"); if (ln) ln.hidden = true; }
  var upd = document.getElementById("status-updated");
  if (upd && st.updated) { upd.textContent = longDate(st.updated); upd.dateTime = st.updated; }

  /* ---- Devlog from data.js (newest first, older ones behind a button) ---- */
  var list = document.getElementById("devlog-list");
  var more = document.getElementById("devlog-more");
  var SHOW = 5;
  if (list) {
    var entries = (site.devlog || []).slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; });
    var now = Date.now();
    entries.forEach(function (e, i) {
      var d = parseDate(e.date);
      var li = el("li", "entry");
      var date = el("p", "entry__date");
      var t = el("time", null, String(d.d).padStart(2, "0") + "." + String(d.m).padStart(2, "0") + ".");
      t.dateTime = e.date;
      date.appendChild(t);
      var age = (now - new Date(e.date + "T12:00:00").getTime()) / 864e5;
      if (i === 0 && age < 10) date.appendChild(el("em", "entry__new", "New"));
      date.appendChild(el("small", null, (MONTHS[d.m - 1] || "") + " " + d.y));
      li.appendChild(date);
      li.appendChild(el("h3", "entry__title", e.title));
      li.appendChild(el("p", "entry__text", e.text));
      if (i >= SHOW) li.hidden = true;
      list.appendChild(li);
    });
    if (more && entries.length > SHOW) {
      more.hidden = false;
      more.addEventListener("click", function () {
        list.querySelectorAll(".entry[hidden]").forEach(function (n) { n.hidden = false; });
        more.hidden = true;
      });
    }
  }

  /* ---- Sketch pictures: tap to see the game version ---- */
  document.querySelectorAll("[data-flip] .sk__btn").forEach(function (btn) {
    var hint = el("span", "sk__hint", "In game");
    btn.appendChild(hint);
    btn.addEventListener("click", function () {
      var on = btn.getAttribute("aria-pressed") !== "true";
      btn.setAttribute("aria-pressed", on ? "true" : "false");
      hint.textContent = on ? "Sketch" : "In game";
    });
  });
})();
