/* Shared helpers for Lucid Path interactive offer demos. */
(function (window) {
  "use strict";

  var RANK = { starter: 1, standard: 2, plus: 3, pro: 3 };

  function normalizeTier(name) {
    return name === "plus" ? "pro" : name;
  }

  function $(sel, root) {
    return (root || document).querySelector(sel);
  }
  function $all(sel, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(sel));
  }

  function tierRank(name) {
    return RANK[name] || 1;
  }

  function initTiers(options) {
    var buttons = $all("[data-tier]");
    var unlock = $("#unlock-copy");
    var current = options.defaultTier || "starter";
    var hash = normalizeTier((location.hash || "").replace(/^#/, "").toLowerCase());
    if (buttons.some(function (b) { return b.getAttribute("data-tier") === hash; })) {
      current = hash;
    }

    function apply(tier, writeHash) {
      current = normalizeTier(tier);
      buttons.forEach(function (btn) {
        var on = btn.getAttribute("data-tier") === current;
        btn.setAttribute("aria-selected", on ? "true" : "false");
        btn.tabIndex = on ? 0 : -1;
      });
      $all("[data-min-tier]").forEach(function (el) {
        var need = normalizeTier(el.getAttribute("data-min-tier"));
        el.hidden = tierRank(current) < tierRank(need);
      });
      $all("[data-max-tier]").forEach(function (el) {
        var max = normalizeTier(el.getAttribute("data-max-tier"));
        el.hidden = tierRank(current) > tierRank(max);
      });
      $all("[data-only-tier]").forEach(function (el) {
        el.hidden = normalizeTier(el.getAttribute("data-only-tier")) !== current;
      });
      if (unlock && options.unlock) {
        unlock.innerHTML = options.unlock[current] || options.unlock[tier] || "";
      }
      var timeEl = $("#package-time");
      var listEl = $("#package-list");
      var pack = options.packages && (options.packages[current] || options.packages[tier]);
      if (pack) {
        if (timeEl) timeEl.textContent = pack.timeline || "";
        if (listEl) {
          listEl.replaceChildren();
          (pack.items || []).forEach(function (item) {
            var li = document.createElement("li");
            li.textContent = item;
            listEl.appendChild(li);
          });
        }
      }
      if (writeHash && location.hash !== "#" + current) {
        history.replaceState(null, "", "#" + current);
      }
      if (typeof options.onChange === "function") options.onChange(current);
    }

    buttons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        apply(btn.getAttribute("data-tier"), true);
      });
    });
    var list = $(".tier-switch");
    if (list) {
      list.addEventListener("keydown", function (event) {
        if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
        var i = buttons.indexOf(document.activeElement);
        if (i < 0) return;
        event.preventDefault();
        var dir = event.key === "ArrowRight" ? 1 : buttons.length - 1;
        var next = buttons[(i + dir) % buttons.length];
        apply(next.getAttribute("data-tier"), true);
        next.focus();
      });
    }
    apply(current, false);
    return {
      get: function () { return current; },
      set: function (tier) { apply(tier, true); }
    };
  }

  function lineChart(svg, series, opts) {
    opts = opts || {};
    var w = 640, h = 220, pad = 28;
    var all = [];
    function take(v) { if (v != null && isFinite(v)) all.push(v); }
    series.forEach(function (s) { s.values.forEach(take); });
    if (opts.bandHigh) opts.bandHigh.forEach(take);
    if (opts.bandLow) opts.bandLow.forEach(take);
    var min = Math.min.apply(null, all);
    var max = Math.max.apply(null, all);
    if (min === max) { min -= 1; max += 1; }
    var n = series[0].values.length;
    function x(i) { return pad + (i * (w - pad * 2)) / Math.max(1, n - 1); }
    function y(v) { return h - pad - ((v - min) / (max - min)) * (h - pad * 2); }
    function path(values) {
      var d = "";
      var drawing = false;
      values.forEach(function (v, i) {
        if (v == null || !isFinite(v)) { drawing = false; return; }
        d += (drawing ? "L" : "M") + x(i).toFixed(1) + " " + y(v).toFixed(1) + " ";
        drawing = true;
      });
      return d.trim();
    }
    var html = '<rect width="' + w + '" height="' + h + '" fill="#f8fffe"/>';
    html += '<line x1="' + pad + '" y1="' + (h - pad) + '" x2="' + (w - pad) + '" y2="' + (h - pad) + '" stroke="#cbd5e1"/>';
    if (opts.bandHigh && opts.bandLow) {
      var hi = [], lo = [];
      opts.bandHigh.forEach(function (v, i) {
        if (v == null || opts.bandLow[i] == null) return;
        hi.push(x(i).toFixed(1) + "," + y(v).toFixed(1));
        lo.push(x(i).toFixed(1) + "," + y(opts.bandLow[i]).toFixed(1));
      });
      if (hi.length) html += '<polygon points="' + hi.concat(lo.reverse()).join(" ") + '" fill="rgba(15,118,110,.14)"/>';
    }
    series.forEach(function (s) {
      html += '<path d="' + path(s.values) + '" fill="none" stroke="' + s.color + '" stroke-width="2.4" stroke-linejoin="round"/>';
    });
    svg.setAttribute("viewBox", "0 0 " + w + " " + h);
    svg.setAttribute("role", "img");
    svg.innerHTML = html;
    if (opts.label) svg.setAttribute("aria-label", opts.label);
  }

  function barChart(svg, labels, values, color) {
    var w = 640, h = 220, pad = 28;
    var max = Math.max.apply(null, values.concat([1]));
    var gap = 10;
    var bw = (w - pad * 2 - gap * (values.length - 1)) / values.length;
    var html = '<rect width="' + w + '" height="' + h + '" fill="#f8fffe"/>';
    values.forEach(function (v, i) {
      var bh = ((h - pad * 2) * v) / max;
      var x = pad + i * (bw + gap);
      var y = h - pad - bh;
      html += '<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + bh.toFixed(1) + '" rx="6" fill="' + (color || "#0f766e") + '"/>';
      html += '<text x="' + (x + bw / 2).toFixed(1) + '" y="' + (h - 8) + '" text-anchor="middle" font-size="11" fill="#475569">' + labels[i] + "</text>";
    });
    svg.setAttribute("viewBox", "0 0 " + w + " " + h);
    svg.setAttribute("role", "img");
    svg.innerHTML = html;
  }

  function chartTable(host, caption, headers, rows) {
    if (!host) return;
    var wrap = host.parentElement && host.parentElement.querySelector(".chart-data");
    if (!wrap) {
      wrap = document.createElement("details");
      wrap.className = "chart-data";
      host.insertAdjacentElement("afterend", wrap);
    }
    var html = "<summary>Show chart data as a table</summary><div class=\"table-wrap\" tabindex=\"0\" role=\"region\" aria-label=\"" + caption + "\"><table class=\"demo-table\"><caption>" + caption + "</caption><thead><tr>";
    headers.forEach(function (h) { html += "<th scope=\"col\">" + h + "</th>"; });
    html += "</tr></thead><tbody>";
    rows.forEach(function (row) {
      html += "<tr>";
      row.forEach(function (cell, i) {
        html += (i === 0 ? "<th scope=\"row\">" : "<td>") + cell + (i === 0 ? "</th>" : "</td>");
      });
      html += "</tr>";
    });
    html += "</tbody></table></div>";
    wrap.innerHTML = html;
  }

  function copyText(text, btn) {
    function done() {
      if (!btn) return;
      var prev = btn.textContent;
      btn.textContent = "Copied";
      window.setTimeout(function () { btn.textContent = prev; }, 1400);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(function () {
        fallback();
      });
    } else {
      fallback();
    }
    function fallback() {
      var ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand("copy"); } catch (e) {}
      ta.remove();
      done();
    }
  }

  window.LPDemo = {
    $: $,
    $all: $all,
    initTiers: initTiers,
    lineChart: lineChart,
    barChart: barChart,
    copyText: copyText,
    chartTable: chartTable,
    tierRank: tierRank
  };
})(window);
