(function () {
  "use strict";

  var PM = window.PayoutMatch;
  var state = null;
  var currentTab = "payouts";
  var openPayout = "";

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  function money(cents) { return PM.formatMoney(cents); }

  function announce(text) {
    var live = $("#pm-live");
    if (live) live.textContent = text;
  }

  function downloadText(filename, text) {
    var blob = new Blob([text], { type: "text/csv;charset=utf-8" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  function sourceLabel(source) {
    if (source === "stripe") return "Stripe charge";
    if (source === "wire") return "Wire";
    if (source === "check") return "Check";
    if (source === "refund") return "Refund";
    if (source === "other") return "Bank deposit";
    return source;
  }

  function invoiceLabel(ids) {
    return ids && ids.length ? ids.join(", ") : "None";
  }

  function formatDay(iso) {
    var parts = String(iso || "").split("-");
    if (parts.length !== 3) return iso || "";
    var months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    var month = months[parseInt(parts[1], 10) - 1] || parts[1];
    return month + " " + parseInt(parts[2], 10) + ", " + parts[0];
  }

  function paymentTitle(item) {
    var who = item.customer || item.description || sourceLabel(item.source);
    return who + " · " + money(item.amountCents);
  }

  function appendId(parent, id) {
    var line = document.createElement("p");
    line.className = "pm-id";
    line.textContent = id;
    parent.appendChild(line);
  }

  function setTab(name, focusTab) {
    currentTab = name;
    $all("[data-pm-tab]").forEach(function (btn) {
      var on = btn.getAttribute("data-pm-tab") === name;
      btn.setAttribute("aria-selected", on ? "true" : "false");
      btn.tabIndex = on ? 0 : -1;
      if (on && focusTab) btn.focus();
    });
    $all("[data-pm-panel]").forEach(function (panel) {
      panel.hidden = panel.getAttribute("data-pm-panel") !== name;
    });
  }

  function renderTotals() {
    var t = state.totals;
    $("#tot-bank").textContent = money(t.bankCents);
    $("#tot-payouts").textContent = money(t.payoutNetCents);
    $("#tot-other").textContent = money(t.otherDepositCents);
    $("#tot-fees").textContent = money(t.feeCents);
    $("#tot-refunds").textContent = money(t.refundCents);
    $("#tot-matched").textContent = money(t.matchedCents);
    $("#tot-review").textContent = t.reviewCount + " · " + money(t.reviewCents);
    $("#tot-unmatched").textContent = t.unmatchedCount + " · " + money(t.unmatchedCents);
    $("#tot-open").textContent = money(t.invoiceOpenCents);
    var reviewTab = $("#tab-review");
    if (reviewTab) reviewTab.textContent = t.reviewCount ? "Review (" + t.reviewCount + ")" : "Review";
  }

  function txnRows(payout) {
    var rows = [];
    payout.charges.forEach(function (row) {
      rows.push({
        type: "Charge",
        id: row.txnId,
        date: row.txnDate,
        who: row.customer || row.description || "Charge",
        detail: row.description || row.customer || "—",
        amount: row.amountCents,
        fee: row.feeCents,
        net: row.amountCents - row.feeCents
      });
    });
    payout.refunds.forEach(function (row) {
      rows.push({
        type: "Refund",
        id: row.txnId,
        date: row.txnDate,
        who: row.customer || row.description || "Refund",
        detail: row.description || "—",
        amount: row.amountCents,
        fee: row.feeCents,
        net: row.amountCents
      });
    });
    return rows;
  }

  function renderPayouts() {
    var host = $("#payout-list");
    host.replaceChildren();
    state.payouts.forEach(function (payout) {
      var article = document.createElement("article");
      article.className = "pm-payout";
      var expanded = openPayout === payout.payoutId;
      var head = document.createElement("div");
      head.className = "pm-payout-head";
      var title = document.createElement("div");
      var h3 = document.createElement("h3");
      h3.textContent = formatDay(payout.arrivalDate) + " payout · " + money(payout.computedNetCents);
      var meta = document.createElement("p");
      meta.className = "pm-payout-meta";
      meta.textContent = "Charges " + money(payout.chargeTotalCents) +
        " · fees " + money(payout.feeTotalCents) +
        " · refunds " + money(payout.refundTotalCents);
      title.appendChild(h3);
      title.appendChild(meta);
      appendId(title, payout.payoutId);
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "pm-expand";
      btn.setAttribute("aria-expanded", expanded ? "true" : "false");
      btn.setAttribute("aria-controls", "break-" + payout.payoutId);
      btn.textContent = expanded ? "Hide breakdown" : "Show breakdown";
      btn.addEventListener("click", function () {
        openPayout = expanded ? "" : payout.payoutId;
        renderPayouts();
        var next = document.querySelector('[aria-controls="break-' + payout.payoutId + '"]');
        if (next) next.focus();
      });
      head.appendChild(title);
      head.appendChild(btn);
      article.appendChild(head);

      var detail = document.createElement("div");
      detail.className = "pm-break";
      detail.id = "break-" + payout.payoutId;
      detail.hidden = !expanded;
      if (expanded) {
        var wrap = document.createElement("div");
        wrap.className = "pm-table-wrap";
        wrap.tabIndex = 0;
        wrap.setAttribute("role", "region");
        wrap.setAttribute("aria-label", "Breakdown for " + payout.payoutId);
        var table = document.createElement("table");
        table.className = "pm-table";
        table.innerHTML = "<caption>Charges, fees, and refunds</caption><thead><tr><th scope=\"col\">Customer</th><th scope=\"col\">Date</th><th scope=\"col\">Detail</th><th scope=\"col\">Type</th><th scope=\"col\" class=\"num\">Amount</th><th scope=\"col\" class=\"num\">Fee</th><th scope=\"col\" class=\"num\">Net</th></tr></thead>";
        var tbody = document.createElement("tbody");
        txnRows(payout).forEach(function (row) {
          var tr = document.createElement("tr");
          var who = document.createElement("td");
          who.setAttribute("data-label", "Customer");
          who.textContent = row.who;
          var idLine = document.createElement("div");
          idLine.className = "pm-id";
          idLine.textContent = row.id;
          who.appendChild(idLine);
          tr.appendChild(who);
          [["Date", formatDay(row.date)], ["Detail", row.detail], ["Type", row.type]].forEach(function (pair) {
            var td = document.createElement("td");
            td.setAttribute("data-label", pair[0]);
            td.textContent = pair[1];
            tr.appendChild(td);
          });
          [["Amount", row.amount], ["Fee", row.fee], ["Net", row.net]].forEach(function (pair) {
            var td = document.createElement("td");
            td.className = "num";
            td.setAttribute("data-label", pair[0]);
            td.textContent = money(pair[1]);
            tr.appendChild(td);
          });
          tbody.appendChild(tr);
        });
        table.appendChild(tbody);
        wrap.appendChild(table);
        detail.appendChild(wrap);
        var eq = document.createElement("p");
        eq.className = "pm-eq";
        var bank = payout.bankDeposit
          ? "Bank deposit on " + formatDay(payout.bankDeposit.date) + " is " + money(payout.bankDeposit.amountCents) + " (" + payout.bankDeposit.depositId + ")."
          : "No bank deposit matched this payout.";
        eq.textContent = "Net " + money(payout.computedNetCents) + " = charges " +
          money(payout.chargeTotalCents) + " − fees " + money(payout.feeTotalCents) +
          " − refunds " + money(payout.refundTotalCents) + ". " + bank +
          (payout.bankDifferenceCents === 0 ? " Difference $0.00." : "");
        detail.appendChild(eq);
        if (payout.bankReason) {
          var why = document.createElement("p");
          why.className = "pm-reason";
          why.textContent = payout.bankReason;
          detail.appendChild(why);
        }
      }
      article.appendChild(detail);
      host.appendChild(article);
    });
    renderOtherDeposits();
  }

  function renderOtherDeposits() {
    var host = $("#other-deposits");
    if (!host) return;
    host.replaceChildren();
    var others = state.deposits.filter(function (dep) { return dep.method !== "stripe"; });
    if (!others.length) {
      var empty = document.createElement("p");
      empty.className = "pm-empty";
      empty.textContent = "No wires, checks, or other deposits in this file.";
      host.appendChild(empty);
      return;
    }
    others.forEach(function (dep) {
      var row = document.createElement("p");
      row.className = "pm-reason";
      var linked = state.matches.concat(state.review).filter(function (item) { return item.paymentId === dep.depositId; })[0];
      var status = !linked ? "Not matched yet."
        : linked.status === "matched" || linked.status === "approved" || linked.status === "manual"
          ? "Matched to " + invoiceLabel(linked.invoiceIds) + "."
          : linked.status === "unmatched"
            ? "Left unmatched."
            : "Waiting in Review.";
      row.textContent = dep.description + " · " + formatDay(dep.date) + " · " + money(dep.amountCents) + ". " + status + " " + dep.depositId;
      host.appendChild(row);
    });
  }

  function renderMatches() {
    var host = $("#match-list");
    host.replaceChildren();
    if (!state.matches.length) {
      var empty = document.createElement("p");
      empty.className = "pm-empty";
      empty.textContent = "No payments are matched yet.";
      host.appendChild(empty);
      return;
    }
    state.matches.forEach(function (item) {
      var article = document.createElement("article");
      article.className = "pm-match";
      var h3 = document.createElement("h3");
      h3.textContent = paymentTitle(item);
      var meta = document.createElement("p");
      meta.className = "pm-meta";
      meta.textContent = formatDay(item.date) + " · " + sourceLabel(item.source) +
        " · " + invoiceLabel(item.invoiceIds);
      var reason = document.createElement("p");
      reason.className = "pm-reason";
      reason.textContent = item.reason;
      article.appendChild(h3);
      article.appendChild(meta);
      if (item.description && item.description !== item.customer) {
        var desc = document.createElement("p");
        desc.className = "pm-meta";
        desc.textContent = item.description;
        article.appendChild(desc);
      }
      appendId(article, item.paymentId);
      article.appendChild(reason);
      host.appendChild(article);
    });
  }

  function invoiceOptions(selectedIds) {
    var frag = document.createDocumentFragment();
    var blank = document.createElement("option");
    blank.value = "";
    blank.textContent = "Choose an invoice";
    frag.appendChild(blank);
    state.invoices.forEach(function (inv) {
      var opt = document.createElement("option");
      opt.value = inv.invoiceId;
      var remain = state.remaining[inv.invoiceId] || 0;
      opt.textContent = inv.customer + " · " + money(inv.amountCents) + " · " + inv.invoiceId;
      if (remain <= 0) opt.disabled = true;
      if (selectedIds && selectedIds[0] === inv.invoiceId) opt.selected = true;
      frag.appendChild(opt);
    });
    return frag;
  }

  function renderReview() {
    var host = $("#review-list");
    host.replaceChildren();
    showReviewError("");
    var pending = state.review.filter(function (item) { return item.status === "review"; });
    var held = state.review.filter(function (item) { return item.status === "unmatched"; });
    if (!pending.length && !held.length) {
      var empty = document.createElement("p");
      empty.className = "pm-empty";
      empty.textContent = "Nothing is waiting for review.";
      host.appendChild(empty);
      return;
    }
    pending.concat(held).forEach(function (item) {
      var article = document.createElement("article");
      article.className = "pm-review-item";
      article.setAttribute("data-review-id", item.paymentId);
      var h3 = document.createElement("h3");
      h3.textContent = paymentTitle(item);
      var meta = document.createElement("p");
      meta.className = "pm-meta";
      meta.textContent = formatDay(item.date) + " · " + sourceLabel(item.source) +
        (item.status === "unmatched" ? " · left unmatched" : "");
      var reason = document.createElement("p");
      reason.className = "pm-reason";
      reason.textContent = item.reason;
      article.appendChild(h3);
      article.appendChild(meta);
      if (item.description && item.description !== item.customer) {
        var desc = document.createElement("p");
        desc.className = "pm-meta";
        desc.textContent = item.description;
        article.appendChild(desc);
      }
      appendId(article, item.paymentId);
      article.appendChild(reason);
      if (item.suggestedInvoiceIds.length) {
        var sug = document.createElement("p");
        sug.className = "pm-meta";
        sug.textContent = "Suggested: " + invoiceLabel(item.suggestedInvoiceIds);
        article.appendChild(sug);
      }

      if (item.status === "review") {
        var actions = document.createElement("div");
        actions.className = "pm-row-actions";
        if (item.suggestedInvoiceIds.length) {
          var approve = document.createElement("button");
          approve.type = "button";
          approve.className = "btn btn-primary";
          approve.textContent = "Approve suggested match";
          approve.addEventListener("click", function () {
          try {
            PM.approveSuggested(state, item.paymentId);
          } catch (err) {
            showReviewError(err.userMessage || err.message);
            return;
          }
          renderAll();
          announce("Approved match for " + item.paymentId + ".");
          setTab("review");
          focusReview();
          });
          actions.appendChild(approve);
        }
        var leave = document.createElement("button");
        leave.type = "button";
        leave.className = "btn btn-ghost";
        leave.textContent = "Leave unmatched";
        leave.addEventListener("click", function () {
          PM.leaveUnmatched(state, item.paymentId);
          renderAll();
          announce(item.paymentId + " left unmatched.");
          setTab("review");
          focusReview();
        });
        actions.appendChild(leave);
        article.appendChild(actions);

        var pick = document.createElement("div");
        pick.className = "pm-pick";
        var label = document.createElement("label");
        var selectId = "pick-" + item.paymentId;
        label.setAttribute("for", selectId);
        label.textContent = "Match to a different invoice";
        var select = document.createElement("select");
        select.id = selectId;
        select.appendChild(invoiceOptions(item.suggestedInvoiceIds));
        var current = document.createElement("p");
        current.className = "pm-pick-current";
        current.id = selectId + "-current";
        function syncPick() {
          var chosen = state.invoices.filter(function (inv) { return inv.invoiceId === select.value; })[0];
          current.textContent = chosen
            ? "Selected: " + chosen.customer + ", " + chosen.invoiceId + ", " + money(chosen.amountCents) +
              ", open " + money(state.remaining[chosen.invoiceId] || 0)
            : "No invoice selected.";
        }
        select.addEventListener("change", syncPick);
        syncPick();
        var apply = document.createElement("button");
        apply.type = "button";
        apply.className = "btn btn-ghost";
        apply.textContent = "Use selected invoice";
        apply.addEventListener("click", function () {
          if (!select.value) {
            showReviewError("Choose an invoice first.");
            announce("Choose an invoice first.");
            select.focus();
            return;
          }
          try {
            PM.assignInvoices(state, item.paymentId, [select.value]);
          } catch (err) {
            showReviewError(err.userMessage || err.message);
            return;
          }
          renderAll();
          announce("Matched " + item.paymentId + " to " + select.value + ".");
          setTab("review");
          focusReview();
        });
        pick.appendChild(label);
        pick.appendChild(select);
        pick.appendChild(current);
        pick.appendChild(apply);
        article.appendChild(pick);
      }
      host.appendChild(article);
    });
  }

  function renderAll() {
    renderTotals();
    renderPayouts();
    renderMatches();
    renderReview();
  }

  function showReviewError(message) {
    var box = $("#review-error");
    if (!box) return;
    box.hidden = !message;
    box.textContent = message || "";
  }

  function focusReview() {
    var heading = $("#panel-review h2");
    if (heading) {
      heading.setAttribute("tabindex", "-1");
      heading.focus();
    }
  }

  function showFileError(message) {
    var box = $("#file-error");
    box.hidden = !message;
    box.textContent = message || "";
  }

  function showFileOk(message) {
    var box = $("#file-ok");
    box.hidden = !message;
    box.textContent = message || "";
  }

  function readFile(input) {
    return new Promise(function (resolve, reject) {
      var file = input.files && input.files[0];
      if (!file) {
        resolve("");
        return;
      }
      var reader = new FileReader();
      reader.onload = function () { resolve(String(reader.result || "")); };
      reader.onerror = function () { reject(new Error("The file could not be read.")); };
      reader.readAsText(file);
    });
  }

  function loadTexts(stripeText, invoiceText, bankText) {
    state = PM.runMatch({
      stripeText: stripeText,
      invoiceText: invoiceText,
      bankText: bankText
    });
    openPayout = state.payouts[0] ? state.payouts[0].payoutId : "";
    renderAll();
  }

  function loadSample() {
    showFileError("");
    showFileOk("");
    return Promise.all([
      fetch("sample/stripe_activity.csv").then(function (r) { if (!r.ok) throw new Error("Sample Stripe file is missing."); return r.text(); }),
      fetch("sample/quickbooks_invoices.csv").then(function (r) { if (!r.ok) throw new Error("Sample invoice file is missing."); return r.text(); }),
      fetch("sample/bank_deposits.csv").then(function (r) { if (!r.ok) throw new Error("Sample bank file is missing."); return r.text(); })
    ]).then(function (texts) {
      loadTexts(texts[0], texts[1], texts[2]);
      if (!state) return;
      announce("Sample November books loaded.");
    }).catch(function (err) {
      showFileError(err.userMessage || err.message);
    });
  }

  function bind() {
    $all("[data-pm-tab]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        setTab(btn.getAttribute("data-pm-tab"));
      });
    });
    $(".pm-tabs").addEventListener("keydown", function (event) {
      if (event.key !== "ArrowRight" && event.key !== "ArrowLeft" && event.key !== "Home" && event.key !== "End") return;
      var tabs = $all("[data-pm-tab]");
      var i = tabs.indexOf(document.activeElement);
      if (i < 0) return;
      event.preventDefault();
      var next = i;
      if (event.key === "ArrowRight") next = (i + 1) % tabs.length;
      if (event.key === "ArrowLeft") next = (i - 1 + tabs.length) % tabs.length;
      if (event.key === "Home") next = 0;
      if (event.key === "End") next = tabs.length - 1;
      setTab(tabs[next].getAttribute("data-pm-tab"), true);
    });

    $("#goto-matches").addEventListener("click", function () {
      setTab("matches", true);
    });
    $("#download-matches").addEventListener("click", function () {
      downloadText("lucidpath-matched-payments.csv", PM.matchedCsv(state));
      announce("Matched results downloaded.");
    });
    $("#download-review").addEventListener("click", function () {
      downloadText("lucidpath-review-list.csv", PM.reviewCsv(state));
      announce("Review list downloaded.");
    });
    $("#reload-sample").addEventListener("click", function () {
      $("#file-stripe").value = "";
      $("#file-invoices").value = "";
      $("#file-bank").value = "";
      loadSample().then(function () { setTab("files"); });
    });
    $("#match-files").addEventListener("click", function () {
      showFileError("");
      showFileOk("");
      Promise.all([
        readFile($("#file-stripe")),
        readFile($("#file-invoices")),
        readFile($("#file-bank"))
      ]).then(function (texts) {
        var chosen = [
          $("#file-stripe").files && $("#file-stripe").files[0],
          $("#file-invoices").files && $("#file-invoices").files[0],
          $("#file-bank").files && $("#file-bank").files[0]
        ];
        if (!chosen[0] || !chosen[1] || !chosen[2]) {
          throw new Error("Choose all three CSV files: Stripe payout activity, QuickBooks invoices, and bank deposits.");
        }
        if (!texts[0].trim() || !texts[1].trim() || !texts[2].trim()) {
          throw new Error("One of the files is empty.");
        }
        loadTexts(texts[0], texts[1], texts[2]);
        setTab("files");
        showFileOk("Files matched in this browser. Nothing was uploaded.");
        announce("Uploaded files matched.");
      }).catch(function (err) {
        showFileError(err.userMessage || err.message);
      });
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    bind();
    loadSample();
  });
})();
