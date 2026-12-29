(function () {
  "use strict";

  var IC = window.InvoiceChase;
  var state = null;
  var currentTab = "overview";
  var selectedId = "";
  var editing = false;
  var stageFilter = "all";

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  function money(cents) { return IC.formatMoney(cents); }

  function announce(text) {
    var live = $("#ic-live");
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

  function queueItems() {
    return state.items.filter(function (item) { return item.queueStatus !== "held"; });
  }

  function visibleQueue() {
    return queueItems().filter(function (item) {
      if (stageFilter === "all") return true;
      if (stageFilter === "pending") return item.queueStatus === "pending";
      return item.stage === stageFilter;
    });
  }

  function setTab(name, focusTab) {
    currentTab = name;
    $all("[data-ic-tab]").forEach(function (btn) {
      var on = btn.getAttribute("data-ic-tab") === name;
      btn.setAttribute("aria-selected", on ? "true" : "false");
      btn.tabIndex = on ? 0 : -1;
      if (on && focusTab) btn.focus();
    });
    $all("[data-ic-panel]").forEach(function (panel) {
      panel.hidden = panel.getAttribute("data-ic-panel") !== name;
    });
  }

  function renderTotals() {
    var t = state.totals;
    $("#tot-invoices").textContent = String(t.invoiceCount);
    $("#tot-open").textContent = money(t.remainingCents);
    $("#tot-person").textContent = String(t.person);
    $("#tot-pending").textContent = String(t.pending);
    $("#tot-friendly").textContent = String(t.friendly);
    $("#tot-firm").textContent = String(t.firm);
    $("#tot-final").textContent = String(t.finalNotice);
    $("#tot-approved").textContent = String(t.approved);
    $("#tot-skipped").textContent = String(t.skipped);
    $("#as-of-label").textContent = IC.formatDay(state.asOf);
    var queueTab = $("#tab-queue");
    if (queueTab) queueTab.textContent = t.pending ? "Queue (" + t.pending + ")" : "Queue";
  }

  function stageClass(stage) {
    return "ic-stage ic-stage-" + stage;
  }

  function renderOverview() {
    var host = $("#overview-list");
    host.replaceChildren();
    state.items.forEach(function (item) {
      var article = document.createElement("article");
      article.className = "ic-item";
      var h3 = document.createElement("h3");
      h3.textContent = item.customer + " · " + money(item.remainingCents);
      var meta = document.createElement("p");
      meta.className = "ic-meta";
      meta.textContent = item.invoiceId + " · due " + IC.formatDay(item.dueDate) +
        " · " + (item.daysOverdue > 0 ? item.daysOverdue + " days overdue" : item.stageLabel);
      var stage = document.createElement("p");
      stage.className = stageClass(item.stage);
      stage.textContent = item.stageLabel;
      var reason = document.createElement("p");
      reason.className = "ic-reason";
      reason.textContent = item.reason;
      article.appendChild(h3);
      article.appendChild(meta);
      article.appendChild(stage);
      article.appendChild(reason);
      if (item.queueStatus !== "held") {
        var open = document.createElement("button");
        open.type = "button";
        open.className = "btn btn-ghost";
        open.textContent = "Open draft";
        open.addEventListener("click", function () {
          selectedId = item.invoiceId;
          editing = false;
          setTab("queue", true);
          renderQueue();
          var heading = $("#queue-detail-title");
          if (heading) {
            heading.focus();
            heading.scrollIntoView({ block: "nearest" });
          }
        });
        article.appendChild(open);
      }
      host.appendChild(article);
    });
  }

  function renderQueueList() {
    var host = $("#queue-list");
    host.replaceChildren();
    var items = visibleQueue();
    if (!items.length) {
      var empty = document.createElement("p");
      empty.className = "ic-empty";
      empty.textContent = "No invoices match this filter.";
      host.appendChild(empty);
      return;
    }
    items.forEach(function (item) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "ic-queue-btn";
      btn.setAttribute("aria-pressed", item.invoiceId === selectedId ? "true" : "false");
      btn.setAttribute("data-invoice-id", item.invoiceId);
      var title = document.createElement("span");
      title.className = "ic-queue-title";
      title.textContent = item.customer + " · " + money(item.remainingCents);
      var meta = document.createElement("span");
      meta.className = "ic-queue-meta";
      meta.textContent = item.invoiceId + " · " + item.stageLabel + " · " + statusLabel(item.queueStatus);
      btn.appendChild(title);
      btn.appendChild(meta);
      btn.addEventListener("click", function () {
        selectedId = item.invoiceId;
        editing = false;
        renderQueue();
        var heading = $("#queue-detail-title");
        if (heading) {
          heading.focus();
          heading.scrollIntoView({ block: "nearest" });
        }
      });
      host.appendChild(btn);
    });
  }

  function statusLabel(status) {
    if (status === "approved") return "Approved, not sent";
    if (status === "skipped") return "Skipped";
    return "Waiting for review";
  }

  function selectedItem() {
    var items = visibleQueue();
    if (!items.length) return null;
    var found = items.filter(function (item) { return item.invoiceId === selectedId; })[0];
    if (found) return found;
    selectedId = items[0].invoiceId;
    return items[0];
  }

  function renderDetail() {
    var host = $("#queue-detail");
    host.replaceChildren();
    var item = selectedItem();
    if (!item) {
      var empty = document.createElement("p");
      empty.className = "ic-empty";
      empty.textContent = "Choose an invoice to review its draft.";
      host.appendChild(empty);
      return;
    }

    var h3 = document.createElement("h3");
    h3.id = "queue-detail-title";
    h3.tabIndex = -1;
    h3.textContent = item.customer + " · " + item.invoiceId;
    host.appendChild(h3);

    var meta = document.createElement("p");
    meta.className = "ic-meta";
    meta.textContent = money(item.remainingCents) + " remaining · due " + IC.formatDay(item.dueDate) +
      " · " + item.daysOverdue + " days overdue · " + statusLabel(item.queueStatus);
    host.appendChild(meta);

    var stage = document.createElement("p");
    stage.className = stageClass(item.stage);
    stage.textContent = item.stageLabel + (item.needsPerson ? " · needs a person" : "");
    host.appendChild(stage);

    var reason = document.createElement("p");
    reason.className = "ic-reason";
    reason.textContent = item.reason;
    host.appendChild(reason);

    if (item.contactEmail) {
      var email = document.createElement("p");
      email.className = "ic-meta";
      email.textContent = "Draft addressed to " + (item.contactName || item.customer) + " at " + item.contactEmail + ".";
      host.appendChild(email);
    }

    if (editing) {
      var form = document.createElement("form");
      form.className = "ic-edit";
      form.addEventListener("submit", function (event) {
        event.preventDefault();
        saveEdit(item.invoiceId);
      });
      var subLabel = document.createElement("label");
      subLabel.setAttribute("for", "edit-subject");
      subLabel.textContent = "Subject";
      var sub = document.createElement("input");
      sub.id = "edit-subject";
      sub.type = "text";
      sub.value = item.subject;
      var bodyLabel = document.createElement("label");
      bodyLabel.setAttribute("for", "edit-body");
      bodyLabel.textContent = "Message";
      var body = document.createElement("textarea");
      body.id = "edit-body";
      body.rows = 12;
      body.value = item.body;
      var actions = document.createElement("div");
      actions.className = "ic-row-actions";
      var save = document.createElement("button");
      save.type = "submit";
      save.className = "btn btn-primary";
      save.textContent = "Save draft";
      var cancel = document.createElement("button");
      cancel.type = "button";
      cancel.className = "btn btn-ghost";
      cancel.textContent = "Cancel edit";
      cancel.addEventListener("click", function () {
        editing = false;
        renderQueue();
        var editBtn = $("#edit-draft");
        if (editBtn) editBtn.focus();
      });
      actions.appendChild(save);
      actions.appendChild(cancel);
      form.appendChild(subLabel);
      form.appendChild(sub);
      form.appendChild(bodyLabel);
      form.appendChild(body);
      form.appendChild(actions);
      host.appendChild(form);
      return;
    }

    var subject = document.createElement("p");
    subject.className = "ic-subject";
    subject.textContent = "Subject: " + item.subject;
    host.appendChild(subject);

    var draft = document.createElement("pre");
    draft.className = "ic-draft";
    draft.textContent = item.body;
    host.appendChild(draft);

    var actions = document.createElement("div");
    actions.className = "ic-row-actions";
    var approve = document.createElement("button");
    approve.type = "button";
    approve.className = "btn btn-primary";
    approve.id = "approve-draft";
    approve.textContent = "Approve draft";
    approve.addEventListener("click", function () {
      try {
        IC.approveItem(state, item.invoiceId);
      } catch (err) {
        showQueueError(err.userMessage || err.message);
        return;
      }
      renderAll();
      announce("Approved the draft for " + item.invoiceId + ". Nothing was sent.");
      setTab("queue");
      var heading = $("#queue-detail-title");
      if (heading) heading.focus();
    });
    var edit = document.createElement("button");
    edit.type = "button";
    edit.className = "btn btn-ghost";
    edit.id = "edit-draft";
    edit.textContent = "Edit draft";
    edit.addEventListener("click", function () {
      editing = true;
      renderQueue();
      var field = $("#edit-subject");
      if (field) field.focus();
    });
    var skip = document.createElement("button");
    skip.type = "button";
    skip.className = "btn btn-ghost";
    skip.id = "skip-draft";
    skip.textContent = "Skip";
    skip.addEventListener("click", function () {
      try {
        IC.skipItem(state, item.invoiceId);
      } catch (err) {
        showQueueError(err.userMessage || err.message);
        return;
      }
      renderAll();
      announce("Skipped " + item.invoiceId + ".");
      setTab("queue");
      var heading = $("#queue-detail-title");
      if (heading) heading.focus();
    });
    actions.appendChild(approve);
    actions.appendChild(edit);
    actions.appendChild(skip);
    host.appendChild(actions);
  }

  function saveEdit(invoiceId) {
    showQueueError("");
    try {
      IC.editItem(state, invoiceId, $("#edit-subject").value, $("#edit-body").value);
    } catch (err) {
      showQueueError(err.userMessage || err.message);
      announce(err.userMessage || err.message);
      return;
    }
    editing = false;
    renderAll();
    announce("Saved the draft for " + invoiceId + ".");
    var heading = $("#queue-detail-title");
    if (heading) heading.focus();
  }

  function renderLog() {
    var host = $("#activity-log");
    host.replaceChildren();
    if (!state.log.length) {
      var empty = document.createElement("li");
      empty.textContent = "No activity yet.";
      host.appendChild(empty);
      return;
    }
    state.log.forEach(function (entry) {
      var li = document.createElement("li");
      li.textContent = entry.text;
      host.appendChild(li);
    });
  }

  function renderQueue() {
    showQueueError("");
    renderQueueList();
    renderDetail();
    renderLog();
  }

  function renderAll() {
    renderTotals();
    renderOverview();
    renderQueue();
  }

  function showQueueError(message) {
    var box = $("#queue-error");
    if (!box) return;
    box.hidden = !message;
    box.textContent = message || "";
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

  function loadText(text, sourceLabel) {
    var asOf = $("#as-of-date").value || IC.DEFAULT_AS_OF;
    state = IC.runChase({
      invoiceText: text,
      asOf: asOf,
      sourceLabel: sourceLabel
    });
    selectedId = "";
    editing = false;
    stageFilter = "all";
    $("#stage-filter").value = "all";
    renderAll();
  }

  function loadSample() {
    showFileError("");
    showFileOk("");
    return fetch("sample/ar_invoices.csv").then(function (r) {
      if (!r.ok) throw new Error("The sample invoice list is missing.");
      return r.text();
    }).then(function (text) {
      loadText(text, "the sample accounts-receivable list");
      announce("Sample invoice list loaded. Nothing has been sent.");
    }).catch(function (err) {
      showFileError(err.userMessage || err.message);
    });
  }

  function bind() {
    $all("[data-ic-tab]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        setTab(btn.getAttribute("data-ic-tab"));
      });
    });
    $(".ic-tabs").addEventListener("keydown", function (event) {
      if (event.key !== "ArrowRight" && event.key !== "ArrowLeft" && event.key !== "Home" && event.key !== "End") return;
      var tabs = $all("[data-ic-tab]");
      var i = tabs.indexOf(document.activeElement);
      if (i < 0) return;
      event.preventDefault();
      var next = i;
      if (event.key === "ArrowRight") next = (i + 1) % tabs.length;
      if (event.key === "ArrowLeft") next = (i - 1 + tabs.length) % tabs.length;
      if (event.key === "Home") next = 0;
      if (event.key === "End") next = tabs.length - 1;
      setTab(tabs[next].getAttribute("data-ic-tab"), true);
    });

    $("#goto-queue").addEventListener("click", function () {
      setTab("queue", true);
    });
    $("#stage-filter").addEventListener("change", function () {
      stageFilter = $("#stage-filter").value;
      selectedId = "";
      editing = false;
      renderQueue();
      announce("Queue filter updated.");
    });
    $("#download-queue").addEventListener("click", function () {
      downloadText("lucidpath-invoice-queue.csv", IC.queueCsv(state));
      announce("Queue downloaded.");
    });
    $("#as-of-date").addEventListener("change", function () {
      if (!state) return;
      var source = state.sourceLabel;
      var currentText = state._sourceText;
      if (!currentText) return;
      try {
        loadText(currentText, source);
        announce("Rules rerun as of " + IC.formatDay(state.asOf) + ".");
      } catch (err) {
        showFileError(err.userMessage || err.message);
      }
    });
    $("#reload-sample").addEventListener("click", function () {
      $("#file-invoices").value = "";
      $("#as-of-date").value = IC.DEFAULT_AS_OF;
      loadSample().then(function () { setTab("files"); });
    });
    $("#load-file").addEventListener("click", function () {
      showFileError("");
      showFileOk("");
      var file = $("#file-invoices").files && $("#file-invoices").files[0];
      if (!file) {
        showFileError("Choose an accounts-receivable CSV first.");
        announce("Choose an accounts-receivable CSV first.");
        $("#file-invoices").focus();
        return;
      }
      readFile($("#file-invoices")).then(function (text) {
        if (!text.trim()) throw new Error("The file is empty.");
        loadText(text, file.name);
        state._sourceText = text;
        setTab("files");
        showFileOk("File read in this browser. Nothing was uploaded, and nothing was sent.");
        announce("Uploaded invoice list loaded.");
      }).catch(function (err) {
        showFileError(err.userMessage || err.message);
      });
    });
  }

  var originalLoadText = loadText;
  loadText = function (text, sourceLabel) {
    originalLoadText(text, sourceLabel);
    if (state) state._sourceText = text;
  };

  document.addEventListener("DOMContentLoaded", function () {
    $("#as-of-date").value = IC.DEFAULT_AS_OF;
    bind();
    loadSample();
  });
})();
