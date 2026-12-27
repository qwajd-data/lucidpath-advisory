/* Clearwater Tax & Advisory — estimate calculator and consult booking */
(function () {
  "use strict";

  function band(low) {
    if (low < 400) return "Standard planning band";
    if (low < 700) return "Expanded planning band";
    return "Complex planning band";
  }

  var state = {
    kind: "individual",
    complexity: 2,
    extras: 1,
    month: startMonth(),
    date: "",
    time: ""
  };

  function startMonth() {
    var now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  }

  function $(sel) { return document.querySelector(sel); }
  function $all(sel) { return Array.prototype.slice.call(document.querySelectorAll(sel)); }

  function estimate() {
    var kind = state.kind;
    var c = state.complexity;
    var x = state.extras;
    var low;
    var high;
    var note;

    if (kind === "individual") {
      low = 275 + (c - 1) * 70 + x * 45;
      high = low + 140 + x * 30;
      note = "Includes a federal return, e-file, and a review call. Extra schedules cover items such as a rental, brokerage activity, or freelance income. This range is a planning figure, not a final quote.";
    } else if (kind === "business") {
      low = 680 + (c - 1) * 160 + x * 90;
      high = low + 280 + x * 70;
      note = "Includes the entity return, owner K-1 or Schedule C tie-out, and estimated-payment notes for the coming year. This range is a planning figure, not a final quote.";
    } else if (kind === "books") {
      low = 340 + (c - 1) * 80 + x * 55;
      high = low + 160 + x * 40;
      note = "Monthly fee for reconciliations, a profit-and-loss statement, and a short close memo. Volume is based on accounts and monthly transactions. This range is a planning figure, not a final quote.";
    } else {
      low = 390 + (c - 1) * 85 + x * 40;
      high = low + 150;
      note = "A planning session covers withholding, estimates, and entity questions. Notice support is scoped after we read the letter. This range is a planning figure, not a final quote.";
    }

    var extraName = {
      individual: x === 1 ? "extra schedule" : "extra schedules",
      business: x === 1 ? "owner filing" : "owner filings",
      books: x === 1 ? "account" : "accounts",
      planning: x === 1 ? "follow-up item" : "follow-up items"
    }[kind] || (x === 1 ? "add-on" : "add-ons");
    $("#estimate-range").textContent = band(low) + " · level " + c + " · " + x + " " + extraName;
    $("#estimate-note").textContent = note + " Current controls: complexity " + c + " of 5 and " + x + " " + extraName + ".";
    $("#complexity-val").textContent = String(c);
    $("#extras-val").textContent = String(x);
    updateComplexityLabel();
  }

  function updateComplexityLabel() {
    var labels = {
      individual: "Return complexity",
      business: "Entity complexity",
      books: "Monthly volume",
      planning: "Planning depth"
    };
    $("#complexity-label").textContent = labels[state.kind] || "Complexity";
    var extraLabels = {
      individual: "Extra schedules",
      business: "Owner filings",
      books: "Bank and card accounts",
      planning: "Follow-up items"
    };
    $("#extras-label").textContent = extraLabels[state.kind] || "Add-ons";
  }

  function weekdayName(date) {
    return date.toLocaleDateString("en-US", { weekday: "long" });
  }

  function iso(date) {
    var m = String(date.getMonth() + 1).padStart(2, "0");
    var d = String(date.getDate()).padStart(2, "0");
    return date.getFullYear() + "-" + m + "-" + d;
  }

  function parseISO(value) {
    var parts = value.split("-").map(Number);
    return new Date(parts[0], parts[1] - 1, parts[2]);
  }

  function isOpenDay(date) {
    var day = date.getDay();
    if (day === 0 || day === 6) return false;
    var today = new Date();
    today.setHours(0, 0, 0, 0);
    if (date < today) return false;
    if (iso(date) === iso(new Date()) && slotsFor(date).length === 0) return false;
    return true;
  }

  function slotHour(label) {
    var parts = label.split(/[: ]/);
    var hour = Number(parts[0]);
    var minute = Number(parts[1]);
    if (/PM/i.test(label) && hour !== 12) hour += 12;
    if (/AM/i.test(label) && hour === 12) hour = 0;
    return hour + minute / 60;
  }

  function slotsFor(date) {
    if (!date) return [];
    var day = date.getDay();
    if (day === 0 || day === 6) return [];
    var slots = date.getDay() === 5
      ? ["9:00 AM", "10:00 AM", "11:00 AM", "1:00 PM", "2:00 PM"]
      : ["9:00 AM", "10:00 AM", "11:00 AM", "1:00 PM", "2:00 PM", "3:00 PM", "4:00 PM"];
    var now = new Date();
    if (iso(date) === iso(now)) {
      var current = now.getHours() + now.getMinutes() / 60;
      slots = slots.filter(function (slot) { return slotHour(slot) > current + 0.25; });
    }
    return slots;
  }

  function renderCalendar() {
    var label = $("#cal-label");
    var grid = $("#cal-grid");
    var year = state.month.getFullYear();
    var month = state.month.getMonth();
    label.textContent = state.month.toLocaleDateString("en-US", { month: "long", year: "numeric" });
    grid.replaceChildren();

    var first = new Date(year, month, 1);
    var startPad = first.getDay();
    var days = new Date(year, month + 1, 0).getDate();
    var i;
    for (i = 0; i < startPad; i += 1) {
      var empty = document.createElement("span");
      grid.appendChild(empty);
    }
    for (i = 1; i <= days; i += 1) {
      var date = new Date(year, month, i);
      var btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = String(i);
      btn.setAttribute("aria-label", date.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" }) + (isOpenDay(date) ? "" : ", unavailable"));
      if (!isOpenDay(date)) {
        btn.disabled = true;
      } else {
        btn.classList.add("is-open");
        btn.setAttribute("data-date", iso(date));
        btn.setAttribute("aria-pressed", state.date === iso(date) ? "true" : "false");
      }
      grid.appendChild(btn);
    }
    renderSlots();
  }

  function renderSlots() {
    var wrap = $("#slot-list");
    var hint = $("#slot-hint");
    wrap.replaceChildren();
    if (!state.date) {
      hint.textContent = "Select a weekday to see consult times.";
      return;
    }
    var date = parseISO(state.date);
    var slots = slotsFor(date);
    hint.textContent = weekdayName(date) + " times, Central Time.";
    slots.forEach(function (slot) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = slot;
      btn.setAttribute("aria-pressed", state.time === slot ? "true" : "false");
      btn.setAttribute("data-time", slot);
      wrap.appendChild(btn);
    });
  }

  function setError(id, message) {
    var el = document.getElementById(id);
    if (el) el.textContent = message || "";
    var fieldId = { "name-error": "book-name", "email-error": "book-email", "phone-error": "book-phone" }[id];
    var field = fieldId ? document.getElementById(fieldId) : null;
    if (field) field.setAttribute("aria-invalid", message ? "true" : "false");
  }

  function validEmail(value) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
  }

  function validPhone(value) {
    return value.replace(/\D/g, "").length >= 10;
  }

  function initCalculator() {
    $all("[data-kind]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.kind = btn.getAttribute("data-kind");
        $all("[data-kind]").forEach(function (other) {
          other.setAttribute("aria-pressed", other === btn ? "true" : "false");
        });
        estimate();
      });
    });
    $("#complexity").addEventListener("input", function () {
      state.complexity = Number(this.value);
      estimate();
    });
    $("#extras").addEventListener("input", function () {
      state.extras = Number(this.value);
      estimate();
    });
    estimate();
  }

  function initBooking() {
    $("#cal-prev").addEventListener("click", function () {
      state.month = new Date(state.month.getFullYear(), state.month.getMonth() - 1, 1);
      renderCalendar();
    });
    $("#cal-next").addEventListener("click", function () {
      state.month = new Date(state.month.getFullYear(), state.month.getMonth() + 1, 1);
      renderCalendar();
    });
    $("#cal-grid").addEventListener("click", function (event) {
      var btn = event.target.closest("[data-date]");
      if (!btn) return;
      state.date = btn.getAttribute("data-date");
      state.time = "";
      setError("date-error", "");
      renderCalendar();
    });
    $("#slot-list").addEventListener("click", function (event) {
      var btn = event.target.closest("[data-time]");
      if (!btn) return;
      state.time = btn.getAttribute("data-time");
      setError("time-error", "");
      renderSlots();
    });

    $("#book-form").addEventListener("submit", function (event) {
      event.preventDefault();
      var name = $("#book-name").value.trim();
      var email = $("#book-email").value.trim();
      var phone = $("#book-phone").value.trim();
      var service = $("#book-service").value;
      var ok = true;

      setError("name-error", "");
      setError("email-error", "");
      setError("phone-error", "");
      setError("date-error", "");
      setError("time-error", "");

      if (name.length < 2) { setError("name-error", "Enter your name."); ok = false; }
      if (!validEmail(email)) { setError("email-error", "Enter a valid email."); ok = false; }
      if (!validPhone(phone)) { setError("phone-error", "Enter a 10-digit phone number."); ok = false; }
      if (!state.date) { setError("date-error", "Choose a weekday."); ok = false; }
      if (!state.time) { setError("time-error", "Choose a time."); ok = false; }
      if (!ok) {
        var firstInvalid = document.querySelector("#book-form [aria-invalid='true']");
        if (firstInvalid) firstInvalid.focus();
        else if (!state.date) {
          var dayBtn = document.querySelector("#cal-grid [data-date]");
          if (dayBtn) dayBtn.focus();
        } else {
          var slotBtn = document.querySelector("#slot-list [data-time]");
          if (slotBtn) slotBtn.focus();
        }
        return;
      }

      var when = parseISO(state.date).toLocaleDateString("en-US", {
        weekday: "long", month: "long", day: "numeric"
      }) + " at " + state.time + " CT";

      $("#book-form-view").hidden = true;
      $("#book-confirm").hidden = false;
      $("#confirm-when").textContent = when;
      $("#confirm-service").textContent = service;
      $("#confirm-name").textContent = name;
      $("#confirm-phone").textContent = phone;
      $("#book-confirm").querySelector("h3").focus();
    });

    $("#book-again").addEventListener("click", function () {
      $("#book-confirm").hidden = true;
      $("#book-form-view").hidden = false;
      $("#book-form").reset();
      state.date = "";
      state.time = "";
      renderCalendar();
    });

    renderCalendar();
  }

  initCalculator();
  initBooking();
})();
