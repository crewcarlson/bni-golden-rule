/* Shared renderer for the BNI Golden Rule Chapter sheet.
   index.html renders read-only; edit.html renders the same markup with inline editing. */
(function () {
  "use strict";

  var EDIT = document.body.classList.contains("edit-mode");

  var DEFAULT_HEADINGS = {
    agenda: "AGENDA",
    upcoming: "UPCOMING PRESENTATIONS",
    leadership: "LEADERSHIP",
    notable: "NOTABLE MENTIONS",
    totals: "LAST WEEK’S TOTALS",
    mostWanted: "MOST WANTED",
    visitors: "VISITORS"
  };
  var DEFAULT_ROSTER_HEADERS = ["NAME", "BUSINESS", "PHONE", "CATEGORY", "EMAIL"];
  var ROSTER_KEYS = ["name", "business", "phone", "category", "email"];

  function h(tag, cls, text) {
    var el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text !== undefined && text !== null) el.textContent = String(text);
    return el;
  }

  function normalize(d) {
    d = d && typeof d === "object" ? d : {};
    ["chapter", "date", "rosterTitle", "rosterSubtitle", "footer"].forEach(function (k) {
      if (typeof d[k] !== "string") d[k] = d[k] == null ? "" : String(d[k]);
    });
    d.headings = Object.assign({}, DEFAULT_HEADINGS, d.headings || {});
    ["agenda", "upcomingPresentations", "leadershipTop", "leadershipBottom", "notableHighlights",
     "notableRows", "lastWeekTotals", "mostWanted", "roster", "visitors"].forEach(function (k) {
      if (!Array.isArray(d[k])) d[k] = [];
    });
    if (!Array.isArray(d.rosterHeaders) || d.rosterHeaders.length !== 5) d.rosterHeaders = DEFAULT_ROSTER_HEADERS.slice();
    d.visitors = d.visitors.map(function (v) {
      if (v && typeof v === "object") return ROSTER_KEYS.map(function (k) { return v[k]; }).filter(Boolean).join("  ·  ");
      return v == null ? "" : String(v);
    });
    return d;
  }

  /* Editable (or plain) text holder bound to obj[key]. */
  function field(obj, key, cls, opts) {
    opts = opts || {};
    var val = obj[key] == null ? "" : String(obj[key]);
    var span = h("span", "f" + (cls ? " " + cls : ""));
    span.dataset.obj = "";
    if (EDIT) {
      span.classList.add("editable");
      span.setAttribute("contenteditable", "plaintext-only");
      if (!span.isContentEditable) span.setAttribute("contenteditable", "true");
      span.setAttribute("spellcheck", "false");
      span.textContent = val;
      span.__bind = { obj: obj, key: key };
    } else if (!EDIT && opts.link && val.trim()) {
      var a = h("a", "plain", val);
      if (opts.link === "tel") a.href = "tel:" + val.replace(/[^+\d]/g, "");
      if (opts.link === "mailto") a.href = "mailto:" + val.trim();
      span.appendChild(a);
    } else {
      span.textContent = val;
    }
    return span;
  }

  function removeBtn(list, idx, label) {
    var b = h("button", "mini-btn danger", "×");
    b.type = "button";
    b.title = "Remove " + (label || "item");
    b.setAttribute("aria-label", b.title);
    b.addEventListener("click", function (e) {
      e.preventDefault();
      list.splice(idx, 1);
      changed(true);
    });
    return b;
  }

  function actions() {
    var w = h("span", "row-actions");
    w.setAttribute("contenteditable", "false");
    return w;
  }

  // Small "+ Add" buttons live inside the section bars (absolute, so layout is unchanged).
  var pendingAdds = [];
  function addBtn(label, fn) {
    var b = h("button", "add-row", "+ Add " + label);
    b.type = "button";
    b.title = "Add " + label;
    b.addEventListener("click", function (e) { e.preventDefault(); e.stopPropagation(); fn(); changed(true); });
    pendingAdds.push(b);
    return b;
  }
  function placeAdds(host) {
    if (!pendingAdds.length) return;
    host.classList.add("add-host");
    var group = h("span", "add-group");
    group.setAttribute("contenteditable", "false");
    pendingAdds.forEach(function (b) { group.appendChild(b); });
    pendingAdds = [];
    host.appendChild(group);
  }

  function secBar(d, key, spaced) {
    var bar = h("div", "sec-bar" + (spaced ? " sec-spaced" : ""));
    bar.appendChild(field(d.headings, key));
    return bar;
  }

  function logo() {
    var img = h("img", "logo");
    img.src = "bni-logo.png";
    img.alt = "BNI";
    return img;
  }

  function footer(d) {
    var f = h("footer", "sheet-footer");
    f.appendChild(field(d, "footer"));
    return f;
  }

  function twoColTable(list, cls, k1, k2, c1, c2, label) {
    var t = h("table", "lines " + cls);
    var tb = h("tbody");
    list.forEach(function (row, i) {
      var tr = h("tr");
      var td1 = h("td", c1), td2 = h("td", c2);
      td1.appendChild(field(row, k1));
      td2.appendChild(field(row, k2));
      if (EDIT) {
        td2.classList.add("has-actions");
        var a = actions();
        a.appendChild(removeBtn(list, i, label));
        td2.appendChild(a);
      }
      tr.appendChild(td1); tr.appendChild(td2);
      tb.appendChild(tr);
    });
    t.appendChild(tb);
    return t;
  }

  function renderSheet1(d) {
    var sheet = h("article", "sheet sheet-portrait");
    sheet.id = "sheet1";

    var hd = h("header", "sheet-header");
    hd.appendChild(logo());
    var ht = h("div", "header-text");
    var c = h("div", "chapter-title"); c.appendChild(field(d, "chapter"));
    var dt = h("div", "chapter-date"); dt.appendChild(field(d, "date"));
    ht.appendChild(c); ht.appendChild(dt);
    hd.appendChild(ht);
    sheet.appendChild(hd);
    sheet.appendChild(h("div", "rule"));

    var cols = h("div", "p1-cols");
    var left = h("div", "col col-left");
    var right = h("div", "col col-right");
    cols.appendChild(left);
    cols.appendChild(h("div", "col-gap"));
    cols.appendChild(right);
    sheet.appendChild(cols);

    // Agenda
    var agendaBar = secBar(d, "agenda");
    left.appendChild(agendaBar);
    var ol = h("ol", "agenda");
    d.agenda.forEach(function (item, i) {
      var li = h("li");
      var holder = { v: item };
      var f = field(holder, "v");
      if (EDIT) {
        // agenda items are plain strings: sync back on input
        f.__bind = null;
        f.__sync = function () { d.agenda[i] = f.textContent; };
        li.classList.add("has-actions");
      }
      li.appendChild(f);
      if (EDIT) { var a = actions(); a.appendChild(removeBtn(d.agenda, i, "agenda item")); li.appendChild(a); }
      ol.appendChild(li);
    });
    left.appendChild(ol);
    if (EDIT) { addBtn("agenda item", function () { d.agenda.push(""); }); placeAdds(agendaBar); }

    // Upcoming presentations
    var upBar = secBar(d, "upcoming", true);
    left.appendChild(upBar);
    left.appendChild(twoColTable(d.upcomingPresentations, "upcoming", "date", "speaker", "up-date", "up-speaker", "presentation"));
    if (EDIT) { addBtn("presentation", function () { d.upcomingPresentations.push({ date: "", speaker: "" }); }); placeAdds(upBar); }

    // Leadership
    var leadBar = secBar(d, "leadership");
    right.appendChild(leadBar);
    right.appendChild(twoColTable(d.leadershipTop, "lead lead-top", "role", "name", "l-role", "l-name", "leadership row"));
    var lb = twoColTable(d.leadershipBottom, "lead lead-bottom", "role", "name", "l-role", "l-name", "leadership row");
    right.appendChild(lb);
    if (EDIT) {
      addBtn("leader (top)", function () { d.leadershipTop.push({ role: "", name: "" }); });
      addBtn("committee (bottom)", function () { d.leadershipBottom.push({ role: "", name: "" }); });
      placeAdds(leadBar);
    }

    // Notable mentions
    var notBar = secBar(d, "notable", true);
    right.appendChild(notBar);
    var cards = h("div", "cards cards-2");
    d.notableHighlights.forEach(function (hl) {
      var card = h("div", "card");
      var v = h("div", "hl-value"); v.appendChild(field(hl, "value"));
      var l = h("div", "hl-label"); l.appendChild(field(hl, "label"));
      card.appendChild(v); card.appendChild(l);
      cards.appendChild(card);
    });
    right.appendChild(cards);
    right.appendChild(twoColTable(d.notableRows, "notable-rows", "label", "value", "n-label", "n-value", "row"));
    if (EDIT) { addBtn("notable row", function () { d.notableRows.push({ label: "", value: "" }); }); placeAdds(notBar); }

    // Last week's totals
    right.appendChild(secBar(d, "totals", true));
    var tot = h("div", "cards cards-3");
    d.lastWeekTotals.forEach(function (t) {
      var card = h("div", "card");
      var v = h("div", "tot-value"); v.appendChild(field(t, "value"));
      var l = h("div", "tot-label"); l.appendChild(field(t, "label"));
      card.appendChild(v); card.appendChild(l);
      tot.appendChild(card);
    });
    right.appendChild(tot);

    // Most wanted
    var mwBar = secBar(d, "mostWanted", true);
    right.appendChild(mwBar);
    var ul = h("ul", "wanted");
    d.mostWanted.forEach(function (item, i) {
      var li = h("li");
      var holder = { v: item };
      var f = field(holder, "v");
      if (EDIT) {
        f.__bind = null;
        f.__sync = function () { d.mostWanted[i] = f.textContent; };
        li.classList.add("has-actions");
      }
      li.appendChild(f);
      if (EDIT) { var a = actions(); a.appendChild(removeBtn(d.mostWanted, i, "item")); li.appendChild(a); }
      ul.appendChild(li);
    });
    right.appendChild(ul);
    if (EDIT) { addBtn("item", function () { d.mostWanted.push(""); }); placeAdds(mwBar); }

    sheet.appendChild(footer(d));
    var frame = h("div", "sheet-frame frame-portrait");
    frame.appendChild(sheet);
    return frame;
  }

  function renderSheet2(d) {
    var sheet = h("article", "sheet sheet-landscape");
    sheet.id = "sheet2";

    var hd = h("header", "sheet-header");
    hd.appendChild(logo());
    var ht = h("div", "header-text");
    var c = h("div", "roster-title"); c.appendChild(field(d, "rosterTitle"));
    var dt = h("div", "roster-subtitle"); dt.appendChild(field(d, "rosterSubtitle"));
    ht.appendChild(c); ht.appendChild(dt);
    hd.appendChild(ht);
    sheet.appendChild(hd);
    sheet.appendChild(h("div", "rule"));

    var scroll = h("div", "roster-scroll");
    var t = h("table", "roster");
    var cg = h("colgroup");
    ["c-name", "c-business", "c-phone", "c-category", "c-email"].forEach(function (cn) { cg.appendChild(h("col", cn)); });
    t.appendChild(cg);
    var thead = h("thead"), htr = h("tr");
    var headerHolder = {};
    d.rosterHeaders.forEach(function (x, i) { headerHolder["h" + i] = x; });
    for (var i = 0; i < 5; i++) {
      var th = h("th");
      th.scope = "col";
      var f = field(headerHolder, "h" + i);
      (function (idx, fld) { if (EDIT) fld.__sync = function () { d.rosterHeaders[idx] = fld.textContent; }; })(i, f);
      if (EDIT) f.__bind = null;
      th.appendChild(f);
      htr.appendChild(th);
    }
    thead.appendChild(htr);
    t.appendChild(thead);
    var tb = h("tbody");
    d.roster.forEach(function (m, ri) {
      var tr = h("tr");
      ROSTER_KEYS.forEach(function (k, ci) {
        var td = h("td", "r-" + k);
        var opts = {};
        if (k === "phone") opts.link = "tel";
        if (k === "email") opts.link = "mailto";
        td.appendChild(field(m, k, null, opts));
        if (EDIT && ci === 4) {
          td.classList.add("actions-cell");
          var a = actions();
          a.appendChild(removeBtn(d.roster, ri, "member"));
          td.appendChild(a);
        }
        tr.appendChild(td);
      });
      tb.appendChild(tr);
    });
    t.appendChild(tb);
    scroll.appendChild(t);
    sheet.appendChild(scroll);
    if (EDIT) { addBtn("member", function () { d.roster.push({ name: "", business: "", phone: "", category: "", email: "" }); }); placeAdds(htr); }

    var vl = h("div", "visitors-label");
    vl.appendChild(field(d.headings, "visitors"));
    sheet.appendChild(vl);
    var vul = h("ul", "visitor-lines");
    d.visitors.forEach(function (v, vi) {
      var li = h("li");
      var f = field({ v: v }, "v");
      if (EDIT) {
        f.__bind = null;
        f.__sync = function () { d.visitors[vi] = f.textContent; };
        li.classList.add("has-actions");
      }
      li.appendChild(f);
      if (EDIT) { var a = actions(); a.appendChild(removeBtn(d.visitors, vi, "visitor line")); li.appendChild(a); }
      vul.appendChild(li);
    });
    sheet.appendChild(vul);
    if (EDIT) { addBtn("visitor line", function () { d.visitors.push(""); }); placeAdds(vl); }

    sheet.appendChild(footer(d));
    var frame = h("div", "sheet-frame frame-landscape");
    frame.appendChild(sheet);
    return frame;
  }

  var state = { data: null, onChange: null };

  function render(container, data) {
    state.data = normalize(data);
    container.innerHTML = "";
    container.appendChild(renderSheet1(state.data));
    container.appendChild(renderSheet2(state.data));
    document.title = (state.data.chapter || "BNI") + (EDIT ? " — Edit" : " — Weekly Meeting Sheet");
  }

  function changed(rerender) {
    if (rerender && state.data) render(document.getElementById("sheets"), state.data);
    if (state.onChange) state.onChange();
  }

  if (EDIT) {
    document.addEventListener("input", function (e) {
      var t = e.target.closest && e.target.closest(".editable");
      if (!t) return;
      if (t.__bind) t.__bind.obj[t.__bind.key] = t.textContent;
      if (t.__sync) t.__sync();
      changed(false);
    });
    document.addEventListener("keydown", function (e) {
      var t = e.target.closest && e.target.closest(".editable");
      if (t && e.key === "Enter") { e.preventDefault(); t.blur(); }
    });
    // strip formatting on paste
    document.addEventListener("paste", function (e) {
      var t = e.target.closest && e.target.closest(".editable");
      if (!t) return;
      e.preventDefault();
      var text = (e.clipboardData || window.clipboardData).getData("text/plain").replace(/\s*\n\s*/g, " ");
      document.execCommand("insertText", false, text);
    });
  }

  window.BNISheet = {
    render: render,
    normalize: normalize,
    getData: function () { return state.data; },
    setOnChange: function (fn) { state.onChange = fn; },
    load: function () {
      return fetch("./data.json", { cache: "no-store" }).then(function (r) {
        if (!r.ok) throw new Error("HTTP " + r.status);
        return r.json();
      });
    },
    showError: function (err) {
      var main = document.getElementById("sheets");
      main.innerHTML = "";
      var box = h("div", "load-error");
      box.innerHTML = "<strong>Couldn’t load the chapter sheet data (data.json).</strong><br>" +
        (location.protocol === "file:"
          ? "This page was opened directly from a file. Browsers block loading data.json that way — please open it from the website: <a href=\"https://crewcarlson.github.io/bni-golden-rule/\">https://crewcarlson.github.io/bni-golden-rule/</a>, or serve the folder with a local web server."
          : "Please refresh the page in a moment. (" + String(err && err.message || err) + ")");
      main.appendChild(box);
    }
  };
})();
