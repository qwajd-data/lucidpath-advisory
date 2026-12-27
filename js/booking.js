/* Calendar & consultation booking modal for the static Lucid Path site. */
(function () {
  "use strict";

  var TZ = "America/Chicago";
  var TZ_LABEL = "CT (America/Chicago)";
  var SLOT_MINUTES = 20;
  var DAY_START_MIN = 9 * 60;
  var DAY_END_MIN = 17 * 60;
  var FORM_ENDPOINT = "https://formsubmit.co/ajax/qaseem@lucidpathadvisory.com";
  var CONTACT_EMAIL = "qaseem@lucidpathadvisory.com";
  var WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  var MONTHS = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];

  var TOPICS = {
    consultation: "Free 20-minute consultation",
    demo: "Product demo",
    "offer-01": "AI Report & Insight Automation",
    "offer-02": "Internal AI Assistant",
    "offer-03": "Dashboard + Forecasting Setup",
    "offer-04": "Website to App",
    "offer-05": "Business Websites",
    "security-audit": "Security Audit & Roadmap",
    "security-founders": "AI App Security Audit",
    "security-webpage": "Webpage & Web App Security Audit",
    "security-lockdown": "Small Business · Security Audit & Roadmap",
    "security-opsec": "Personal OpSec Audit & Action Plan",
    "security-monthly": "Monthly security check-up",
    retainer: "Monthly retainer"
  };

  var modal = document.getElementById("booking-modal");
  if (!modal) return;

  var dialog = modal.querySelector(".booking-dialog");
  var form = document.getElementById("booking-form");
  var formView = document.getElementById("booking-form-view");
  var successView = document.getElementById("booking-success-view");
  var errorView = document.getElementById("booking-error-view");
  var calGrid = document.getElementById("booking-cal-grid");
  var calLabel = document.getElementById("booking-cal-label");
  var prevBtn = document.getElementById("booking-cal-prev");
  var nextBtn = document.getElementById("booking-cal-next");
  var slotsEl = document.getElementById("booking-slots");
  var slotsHint = document.getElementById("booking-slots-hint");
  var dateInput = document.getElementById("booking-date");
  var timeInput = document.getElementById("booking-time");
  var topicSelect = document.getElementById("booking-topic");
  var phoneInput = document.getElementById("booking-phone");
  var submitBtn = document.getElementById("booking-submit");
  var live = document.getElementById("booking-live");
  var fallbackLink = document.getElementById("booking-fallback-mailto");
  var gcalLink = document.getElementById("booking-gcal");
  var icsBtn = document.getElementById("booking-ics");

  var lastFocus = null;
  var scrollLockY = 0;
  var viewYear = 0;
  var viewMonth = 0;
  var selectedDate = "";
  var selectedTime = "";
  var lastPayload = null;
  var submitting = false;
  var openedAt = 0;
  var MIN_FILL_MS = 2500;
  var MIN_RESUBMIT_MS = 20000;

  function pad(n) {
    return n < 10 ? "0" + n : String(n);
  }

  function chicagoParts(date) {
    var fmt = new Intl.DateTimeFormat("en-US", {
      timeZone: TZ,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
      weekday: "short"
    });
    var map = {};
    fmt.formatToParts(date || new Date()).forEach(function (p) {
      if (p.type !== "literal") map[p.type] = p.value;
    });
    return {
      year: Number(map.year),
      month: Number(map.month),
      day: Number(map.day),
      hour: Number(map.hour),
      minute: Number(map.minute),
      weekday: map.weekday
    };
  }

  function ymd(year, month, day) {
    return year + "-" + pad(month) + "-" + pad(day);
  }

  function parseYmd(value) {
    var bits = String(value || "").split("-");
    return { year: Number(bits[0]), month: Number(bits[1]), day: Number(bits[2]) };
  }

  function utcNoon(year, month, day) {
    return new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
  }

  function weekdayIndex(year, month, day) {
    return utcNoon(year, month, day).getUTCDay();
  }

  function addDays(year, month, day, delta) {
    var d = utcNoon(year, month, day);
    d.setUTCDate(d.getUTCDate() + delta);
    return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate() };
  }

  function compareYmd(a, b) {
    if (a === b) return 0;
    return a < b ? -1 : 1;
  }

  function todayYmd() {
    var p = chicagoParts();
    return ymd(p.year, p.month, p.day);
  }

  function isWeekend(year, month, day) {
    var w = weekdayIndex(year, month, day);
    return w === 0 || w === 6;
  }

  function minutesNowChicago() {
    var p = chicagoParts();
    return p.hour * 60 + p.minute;
  }

  function slotStarts() {
    var slots = [];
    for (var m = DAY_START_MIN; m + SLOT_MINUTES <= DAY_END_MIN; m += SLOT_MINUTES) {
      slots.push(m);
    }
    return slots;
  }

  function formatMinutes(mins) {
    var h = Math.floor(mins / 60);
    var m = mins % 60;
    var suffix = h >= 12 ? "PM" : "AM";
    var h12 = h % 12;
    if (h12 === 0) h12 = 12;
    return h12 + ":" + pad(m) + " " + suffix;
  }

  function availableSlots(dateStr) {
    var today = todayYmd();
    var nowMins = minutesNowChicago();
    return slotStarts().filter(function (mins) {
      if (dateStr !== today) return true;
      return mins > nowMins;
    });
  }

  function isBookableDate(year, month, day) {
    var value = ymd(year, month, day);
    if (compareYmd(value, todayYmd()) < 0) return false;
    if (isWeekend(year, month, day)) return false;
    return availableSlots(value).length > 0;
  }

  function nextAvailableDate() {
    var p = chicagoParts();
    var cursor = { year: p.year, month: p.month, day: p.day };
    for (var i = 0; i < 60; i += 1) {
      if (isBookableDate(cursor.year, cursor.month, cursor.day)) {
        return ymd(cursor.year, cursor.month, cursor.day);
      }
      cursor = addDays(cursor.year, cursor.month, cursor.day, 1);
    }
    return todayYmd();
  }

  function formatLongDate(dateStr) {
    var p = parseYmd(dateStr);
    var d = utcNoon(p.year, p.month, p.day);
    return new Intl.DateTimeFormat("en-US", {
      weekday: "long",
      month: "long",
      day: "numeric",
      year: "numeric",
      timeZone: "UTC"
    }).format(d);
  }

  function digitsOnly(value) {
    return String(value || "").replace(/\D/g, "");
  }

  function formatUsPhone(value) {
    var d = digitsOnly(value);
    if (d.length === 11 && d.charAt(0) === "1") d = d.slice(1);
    d = d.slice(0, 10);
    if (d.length === 0) return "";
    if (d.length < 4) return "(" + d;
    if (d.length < 7) return "(" + d.slice(0, 3) + ") " + d.slice(3);
    return "(" + d.slice(0, 3) + ") " + d.slice(3, 6) + "-" + d.slice(6);
  }

  function isValidUsPhone(value) {
    var d = digitsOnly(value);
    if (d.length === 11 && d.charAt(0) === "1") d = d.slice(1);
    return d.length === 10 && d.charAt(0) !== "0" && d.charAt(0) !== "1";
  }

  function isValidEmail(value) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value || "").trim());
  }

  function topicLabel(value) {
    return TOPICS[value] || TOPICS.consultation;
  }

  function announce(msg) {
    if (live) live.textContent = msg;
  }

  function setFieldError(id, message) {
    var field = document.getElementById(id);
    var err = document.getElementById(id + "-error");
    if (field) {
      field.setAttribute("aria-invalid", message ? "true" : "false");
      if (err && err.id) field.setAttribute("aria-describedby", err.id);
    }
    if (err) err.textContent = message || "";
  }

  function clearErrors() {
    ["booking-name", "booking-email", "booking-phone", "booking-date", "booking-time", "booking-topic"].forEach(function (id) {
      setFieldError(id, "");
    });
  }

  function lockScroll() {
    scrollLockY = window.scrollY || window.pageYOffset || 0;
    var scrollbar = window.innerWidth - document.documentElement.clientWidth;
    document.body.classList.add("modal-open");
    document.body.style.top = "-" + scrollLockY + "px";
    if (scrollbar > 0) document.body.style.paddingRight = scrollbar + "px";
  }

  function unlockScroll() {
    document.body.classList.remove("modal-open");
    document.body.style.top = "";
    document.body.style.paddingRight = "";
    window.scrollTo(0, scrollLockY);
  }

  function focusable() {
    return Array.prototype.slice.call(
      dialog.querySelectorAll('a[href], button:not([disabled]), textarea, input:not([type="hidden"]):not([tabindex="-1"]), select, [tabindex]:not([tabindex="-1"])')
    ).filter(function (el) {
      return !el.hasAttribute("disabled") && el.offsetParent !== null && el.getAttribute("aria-hidden") !== "true";
    });
  }

  function trapFocus(e) {
    if (e.key !== "Tab" || modal.hidden) return;
    var nodes = focusable();
    if (!nodes.length) return;
    var first = nodes[0];
    var last = nodes[nodes.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }

  function showView(name) {
    formView.hidden = name !== "form";
    successView.hidden = name !== "success";
    errorView.hidden = name !== "error";
  }

  function renderCalendar() {
    calLabel.textContent = MONTHS[viewMonth] + " " + viewYear;
    var today = todayYmd();
    var firstWeekday = weekdayIndex(viewYear, viewMonth + 1, 1);
    var daysInMonth = utcNoon(viewYear, viewMonth + 2, 0).getUTCDate();
    var html = "";
    var i;
    for (i = 0; i < firstWeekday; i += 1) {
      html += '<span class="booking-cal-empty" aria-hidden="true"></span>';
    }
    for (var day = 1; day <= daysInMonth; day += 1) {
      var value = ymd(viewYear, viewMonth + 1, day);
      var bookable = isBookableDate(viewYear, viewMonth + 1, day);
      var classes = ["booking-cal-day"];
      if (value === today) classes.push("is-today");
      if (value === selectedDate) classes.push("is-selected");
      if (!bookable) classes.push("is-disabled");
      html +=
        '<button type="button" class="' + classes.join(" ") + '" data-date="' + value + '"' +
        (bookable ? "" : " disabled") +
        ' aria-pressed="' + (value === selectedDate ? "true" : "false") + '"' +
        ' aria-label="' + formatLongDate(value) + (bookable ? "" : ", unavailable") + '"' +
        (value === selectedDate ? ' tabindex="0"' : ' tabindex="-1"') +
        ">" + day + "</button>";
    }
    calGrid.innerHTML = html;
    var selectedBtn = calGrid.querySelector(".booking-cal-day.is-selected");
    if (!selectedBtn) {
      var firstOpen = calGrid.querySelector(".booking-cal-day:not([disabled])");
      if (firstOpen) firstOpen.setAttribute("tabindex", "0");
    }
    var minMonth = chicagoParts();
    prevBtn.disabled = viewYear < minMonth.year || (viewYear === minMonth.year && viewMonth <= minMonth.month - 1);
  }

  function renderSlots() {
    slotsEl.innerHTML = "";
    selectedTime = "";
    timeInput.value = "";
    if (!selectedDate) {
      slotsHint.textContent = "Select a weekday to see 20-minute times.";
      return;
    }
    var slots = availableSlots(selectedDate);
    slotsHint.textContent = slots.length
      ? "20-minute slots on " + formatLongDate(selectedDate) + " · " + TZ_LABEL
      : "No remaining times on this date. Pick another weekday.";
    slots.forEach(function (mins) {
      var label = formatMinutes(mins);
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "booking-slot";
      btn.setAttribute("data-time", label);
      btn.setAttribute("aria-pressed", "false");
      btn.setAttribute("aria-label", label + " Central Time");
      btn.textContent = label;
      slotsEl.appendChild(btn);
    });
  }

  function selectDate(dateStr, focusDay) {
    var p = parseYmd(dateStr);
    if (!isBookableDate(p.year, p.month, p.day)) return;
    selectedDate = dateStr;
    dateInput.value = dateStr;
    viewYear = p.year;
    viewMonth = p.month - 1;
    renderCalendar();
    renderSlots();
    setFieldError("booking-date", "");
    announce("Selected " + formatLongDate(dateStr) + ". Choose a time.");
    if (focusDay) {
      var btn = calGrid.querySelector('[data-date="' + dateStr + '"]');
      if (btn) btn.focus();
    }
  }

  function selectTime(label) {
    selectedTime = label;
    timeInput.value = label;
    Array.prototype.forEach.call(slotsEl.querySelectorAll(".booking-slot"), function (btn) {
      var on = btn.getAttribute("data-time") === label;
      btn.classList.toggle("is-selected", on);
      btn.setAttribute("aria-pressed", on ? "true" : "false");
      btn.setAttribute("aria-label", label + " Central Time");
    });
    setFieldError("booking-time", "");
    announce("Selected " + label + " " + TZ_LABEL);
  }

  function moveCalendarFocus(current, deltaDays) {
    var p = parseYmd(current);
    var next = addDays(p.year, p.month, p.day, deltaDays);
    var guard = 0;
    while (guard < 45) {
      if (isBookableDate(next.year, next.month, next.day) || compareYmd(ymd(next.year, next.month, next.day), todayYmd()) >= 0) {
        viewYear = next.year;
        viewMonth = next.month - 1;
        renderCalendar();
        var btn = calGrid.querySelector('[data-date="' + ymd(next.year, next.month, next.day) + '"]');
        if (btn && !btn.disabled) {
          btn.focus();
          return;
        }
        if (btn) {
          next = addDays(next.year, next.month, next.day, deltaDays > 0 ? 1 : -1);
          guard += 1;
          continue;
        }
      }
      next = addDays(next.year, next.month, next.day, deltaDays > 0 ? 1 : -1);
      guard += 1;
    }
  }

  function resetFormState(topic) {
    form.reset();
    clearErrors();
    selectedDate = nextAvailableDate();
    var p = parseYmd(selectedDate);
    viewYear = p.year;
    viewMonth = p.month - 1;
    dateInput.value = selectedDate;
    topicSelect.value = TOPICS[topic] ? topic : "consultation";
    phoneInput.value = "";
    showView("form");
    renderCalendar();
    renderSlots();
    lastPayload = null;
    submitting = false;
    submitBtn.disabled = false;
    submitBtn.textContent = "Request this time";
  }

  function openModal(topic) {
    lastFocus = document.activeElement;
    resetFormState(topic);
    modal.hidden = false;
    modal.setAttribute("aria-hidden", "false");
    openedAt = Date.now();
    lockScroll();
    var closeBtn = modal.querySelector("[data-booking-close]");
    if (closeBtn) closeBtn.focus();
    announce("Booking calendar opened. " + formatLongDate(selectedDate) + " is selected.");
  }

  function closeModal() {
    if (modal.hidden) return;
    modal.hidden = true;
    modal.setAttribute("aria-hidden", "true");
    unlockScroll();
    if (lastFocus && typeof lastFocus.focus === "function") lastFocus.focus();
  }

  function collectPayload() {
    return {
      name: document.getElementById("booking-name").value.trim(),
      email: document.getElementById("booking-email").value.trim(),
      phone: formatUsPhone(phoneInput.value),
      company: document.getElementById("booking-company").value.trim(),
      topic: topicSelect.value,
      topicLabel: topicLabel(topicSelect.value),
      date: selectedDate,
      dateLabel: formatLongDate(selectedDate),
      time: selectedTime,
      notes: document.getElementById("booking-notes").value.trim(),
      honey: document.getElementById("booking-honey").value
    };
  }

  function validate(payload) {
    var ok = true;
    clearErrors();
    if (!payload.date) {
      setFieldError("booking-date", "Choose a weekday for the call.");
      ok = false;
    }
    if (!payload.time) {
      setFieldError("booking-time", "Choose a 20-minute time slot.");
      ok = false;
    }
    if (!payload.name) {
      setFieldError("booking-name", "Enter your full name.");
      ok = false;
    }
    if (!isValidEmail(payload.email)) {
      setFieldError("booking-email", "Enter a valid work email.");
      ok = false;
    }
    if (!isValidUsPhone(payload.phone)) {
      setFieldError("booking-phone", "Enter a 10-digit US phone number.");
      ok = false;
    }
    if (!payload.topic) {
      setFieldError("booking-topic", "Choose a topic.");
      ok = false;
    }
    return ok;
  }

  function chicagoStamp(dateStr, timeLabel, addMinutes) {
    var p = parseYmd(dateStr);
    var match = String(timeLabel).match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
    var hour = Number(match[1]) % 12;
    if (/pm/i.test(match[3])) hour += 12;
    var minute = Number(match[2]) + (addMinutes || 0);
    hour += Math.floor(minute / 60);
    minute = minute % 60;
    return String(p.year) + pad(p.month) + pad(p.day) + "T" + pad(hour) + pad(minute) + "00";
  }

  function googleCalUrl(payload) {
    var start = chicagoStamp(payload.date, payload.time, 0);
    var end = chicagoStamp(payload.date, payload.time, SLOT_MINUTES);
    var text = "Lucid Path Advisory · " + payload.topicLabel;
    var details = [
      "20-minute consultation / demo request",
      "Name: " + payload.name,
      "Phone: " + payload.phone,
      "Email: " + payload.email,
      payload.company ? "Company: " + payload.company : "",
      "Topic: " + payload.topicLabel,
      payload.notes ? "Note: " + payload.notes : "",
      "Times are " + TZ_LABEL + "."
    ].filter(Boolean).join("\n");
    return "https://calendar.google.com/calendar/render?action=TEMPLATE" +
      "&text=" + encodeURIComponent(text) +
      "&dates=" + start + "/" + end +
      "&ctz=" + encodeURIComponent(TZ) +
      "&details=" + encodeURIComponent(details) +
      "&location=" + encodeURIComponent("Phone call");
  }

  function icsContent(payload) {
    var start = chicagoStamp(payload.date, payload.time, 0);
    var end = chicagoStamp(payload.date, payload.time, SLOT_MINUTES);
    var stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
    var desc = [
      "20-minute consultation / demo with Lucid Path Advisory.",
      "Phone: " + payload.phone,
      "Topic: " + payload.topicLabel,
      payload.notes ? "Note: " + payload.notes : ""
    ].filter(Boolean).join("\\n");
    return [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Lucid Path Advisory//Booking//EN",
      "CALSCALE:GREGORIAN",
      "METHOD:PUBLISH",
      "BEGIN:VEVENT",
      "UID:" + start + "-" + digitsOnly(payload.phone) + "@lucidpathadvisory.com",
      "DTSTAMP:" + stamp,
      "DTSTART;TZID=America/Chicago:" + start,
      "DTEND;TZID=America/Chicago:" + end,
      "SUMMARY:Lucid Path Advisory · " + payload.topicLabel,
      "DESCRIPTION:" + desc,
      "LOCATION:Phone call",
      "END:VEVENT",
      "END:VCALENDAR"
    ].join("\r\n");
  }

  function mailtoUrl(payload) {
    var subject = "Demo request: " + payload.name + " — " + payload.dateLabel + " " + payload.time + " CT";
    var body = [
      "Please book this consultation / demo:",
      "",
      "Name: " + payload.name,
      "Email: " + payload.email,
      "Phone: " + payload.phone,
      "Company: " + (payload.company || "—"),
      "Topic: " + payload.topicLabel,
      "Date: " + payload.dateLabel,
      "Time: " + payload.time + " " + TZ_LABEL,
      "Note: " + (payload.notes || "—")
    ].join("\n");
    return "mailto:" + CONTACT_EMAIL + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
  }

  function fillSuccess(payload) {
    document.getElementById("booking-success-when").textContent = payload.dateLabel + " · " + payload.time + " " + TZ_LABEL;
    document.getElementById("booking-success-phone").textContent = payload.phone;
    document.getElementById("booking-success-topic").textContent = payload.topicLabel;
    gcalLink.href = googleCalUrl(payload);
  }

  function fillError(payload) {
    fallbackLink.href = mailtoUrl(payload);
  }

  function downloadIcs(payload) {
    var blob = new Blob([icsContent(payload)], { type: "text/calendar;charset=utf-8" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = "lucid-path-consultation.ics";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  function submitBooking(payload) {
    submitting = true;
    submitBtn.disabled = true;
    submitBtn.textContent = "Sending request…";
    var body = {
      name: payload.name,
      email: payload.email,
      phone: payload.phone,
      company: payload.company || "—",
      topic: payload.topicLabel,
      date: payload.dateLabel,
      time: payload.time + " CT",
      timezone: TZ_LABEL,
      notes: payload.notes || "—",
      _subject: "New Demo Request: " + payload.name + " — " + payload.dateLabel + " " + payload.time + " CT",
      _template: "table",
      _captcha: "false",
      _replyto: payload.email,
      _honey: payload.honey
    };
    return fetch(FORM_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(body)
    }).then(function (res) {
      if (!res.ok) throw new Error("FormSubmit " + res.status);
      return res.json().catch(function () { return {}; });
    }).then(function (data) {
      if (data && (data.success === "false" || data.success === false)) {
        throw new Error(data.message || "FormSubmit rejected the request");
      }
      lastPayload = payload;
      try { sessionStorage.setItem("lp-booking-sent", String(Date.now())); } catch (err) {}
      fillSuccess(payload);
      showView("success");
      announce("Request sent for " + payload.dateLabel + " at " + payload.time + " Central Time.");
      successView.querySelector("h2").focus();
    }).catch(function () {
      lastPayload = payload;
      fillError(payload);
      showView("error");
      announce("The online request could not be sent. Use the email fallback so the booking is not lost.");
      fallbackLink.focus();
    }).then(function () {
      submitting = false;
      submitBtn.disabled = false;
      submitBtn.textContent = "Request this time";
    });
  }

  document.addEventListener("click", function (e) {
    var trigger = e.target.closest("[data-booking-open]");
    if (trigger) {
      e.preventDefault();
      openModal(trigger.getAttribute("data-booking-topic") || "consultation");
      return;
    }
    if (e.target.closest("[data-booking-close]")) {
      closeModal();
    }
  });

  modal.addEventListener("click", function (e) {
    if (e.target === modal || e.target.classList.contains("booking-backdrop")) closeModal();
  });

  document.addEventListener("keydown", function (e) {
    if (modal.hidden) return;
    if (e.key === "Escape") {
      e.preventDefault();
      closeModal();
      return;
    }
    trapFocus(e);
  });

  prevBtn.addEventListener("click", function () {
    viewMonth -= 1;
    if (viewMonth < 0) {
      viewMonth = 11;
      viewYear -= 1;
    }
    renderCalendar();
  });

  nextBtn.addEventListener("click", function () {
    viewMonth += 1;
    if (viewMonth > 11) {
      viewMonth = 0;
      viewYear += 1;
    }
    renderCalendar();
  });

  calGrid.addEventListener("click", function (e) {
    var btn = e.target.closest(".booking-cal-day");
    if (!btn || btn.disabled) return;
    selectDate(btn.getAttribute("data-date"), true);
  });

  calGrid.addEventListener("keydown", function (e) {
    var btn = e.target.closest(".booking-cal-day");
    if (!btn) return;
    var dateStr = btn.getAttribute("data-date");
    var handled = true;
    if (e.key === "ArrowRight") moveCalendarFocus(dateStr, 1);
    else if (e.key === "ArrowLeft") moveCalendarFocus(dateStr, -1);
    else if (e.key === "ArrowDown") moveCalendarFocus(dateStr, 7);
    else if (e.key === "ArrowUp") moveCalendarFocus(dateStr, -7);
    else if (e.key === "Home") moveCalendarFocus(dateStr, -weekdayIndex(parseYmd(dateStr).year, parseYmd(dateStr).month, parseYmd(dateStr).day));
    else if (e.key === "End") moveCalendarFocus(dateStr, 6 - weekdayIndex(parseYmd(dateStr).year, parseYmd(dateStr).month, parseYmd(dateStr).day));
    else if (e.key === "PageUp") {
      viewMonth -= 1;
      if (viewMonth < 0) { viewMonth = 11; viewYear -= 1; }
      renderCalendar();
    } else if (e.key === "PageDown") {
      viewMonth += 1;
      if (viewMonth > 11) { viewMonth = 0; viewYear += 1; }
      renderCalendar();
    } else if (e.key === "Enter" || e.key === " ") {
      if (!btn.disabled) selectDate(dateStr, true);
    } else {
      handled = false;
    }
    if (handled) e.preventDefault();
  });

  slotsEl.addEventListener("click", function (e) {
    var btn = e.target.closest(".booking-slot");
    if (!btn) return;
    selectTime(btn.getAttribute("data-time"));
  });

  phoneInput.addEventListener("input", function () {
    var start = phoneInput.selectionStart;
    var before = phoneInput.value;
    phoneInput.value = formatUsPhone(phoneInput.value);
    if (document.activeElement === phoneInput && start === before.length) {
      phoneInput.setSelectionRange(phoneInput.value.length, phoneInput.value.length);
    }
    setFieldError("booking-phone", "");
  });

  ["booking-name", "booking-email", "booking-topic"].forEach(function (id) {
    var field = document.getElementById(id);
    if (!field) return;
    field.addEventListener("input", function () { setFieldError(id, ""); });
    field.addEventListener("change", function () { setFieldError(id, ""); });
  });

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (submitting) return;
    var payload = collectPayload();
    if (payload.honey) return;
    if (openedAt && Date.now() - openedAt < MIN_FILL_MS) {
      announce("Please take a moment to review the booking details, then send again.");
      return;
    }
    try {
      var lastSent = Number(sessionStorage.getItem("lp-booking-sent") || "0");
      if (lastSent && Date.now() - lastSent < MIN_RESUBMIT_MS) {
        announce("A booking request was just sent. Wait a few seconds before sending another.");
        return;
      }
    } catch (err) {}
    if (!validate(payload)) {
      announce("Please complete the required booking fields.");
      if (!payload.date) {
        var dayBtn = calGrid.querySelector(".booking-cal-day.is-selected, .booking-cal-day:not([disabled])");
        if (dayBtn) dayBtn.focus();
      } else if (!payload.time) {
        var slotBtn = slotsEl.querySelector(".booking-slot");
        if (slotBtn) slotBtn.focus();
      } else {
        var firstInvalid = form.querySelector('input[aria-invalid="true"], select[aria-invalid="true"]');
        if (firstInvalid) firstInvalid.focus();
      }
      return;
    }
    submitBooking(payload);
  });

  icsBtn.addEventListener("click", function () {
    if (lastPayload) downloadIcs(lastPayload);
  });

  document.getElementById("booking-retry").addEventListener("click", function () {
    showView("form");
    submitBtn.focus();
  });

  document.getElementById("booking-success-close").addEventListener("click", closeModal);

  if (window.location.hash === "#book") {
    openModal("consultation");
  }
})();
