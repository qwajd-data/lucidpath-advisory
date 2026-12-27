/**
 * Pairwise distinct-output checks for every interactive demo.
 * Run: node tests/demo-distinct-outputs.mjs
 * Requires Playwright and Chrome/Chromium.
 */
import { spawn } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

async function loadChromium() {
  try {
    return (await import("playwright")).chromium;
  } catch {
    return (await import("/tmp/pw/node_modules/playwright/index.mjs")).chromium;
  }
}

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PORT = 8877;
const BASE = "http://127.0.0.1:" + PORT;
const VIEWPORTS = [
  { name: "desktop", width: 1440, height: 900 },
  { name: "mobile", width: 390, height: 844 }
];

function assert(cond, message) {
  if (!cond) throw new Error(message);
}

function assertDistinct(map, label) {
  const keys = Object.keys(map);
  assert(keys.length >= 2, label + " needs at least two outputs");
  for (let i = 0; i < keys.length; i++) {
    assert(String(map[keys[i]] || "").trim().length > 0, label + " empty output for " + keys[i]);
    for (let j = i + 1; j < keys.length; j++) {
      assert(
        map[keys[i]] !== map[keys[j]],
        label + " recycled output for " + keys[i] + " vs " + keys[j] + ":\n" + map[keys[i]]
      );
    }
  }
}

function subsets(items) {
  const out = [];
  const n = items.length;
  for (let mask = 1; mask < 1 << n; mask++) {
    out.push(items.filter((_, i) => mask & (1 << i)));
  }
  return out;
}

async function waitForServer() {
  for (let i = 0; i < 40; i++) {
    try {
      const res = await fetch(BASE + "/demos/report-automation.html");
      if (res.ok) return;
    } catch {}
    await delay(100);
  }
  throw new Error("Static server did not start");
}

async function openPage(browser, viewport, urlPath) {
  const page = await browser.newPage({ viewport });
  const errors = [];
  page.on("pageerror", (err) => errors.push(String(err)));
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text());
  });
  await page.goto(BASE + urlPath, { waitUntil: "networkidle" });
  return { page, errors };
}

async function assertClean(page, errors, label) {
  assert(errors.length === 0, label + " console/page errors: " + errors.join(" | "));
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
  assert(!overflow, label + " has horizontal overflow");
  const dollars = await page.evaluate(() => document.body.innerText.includes("$"));
  assert(!dollars, label + " rendered a dollar amount");
}

async function generateReport(page) {
  await page.click("#generate-btn");
  await page.waitForSelector("#report-output:not([hidden])", { timeout: 4000 });
  return page.locator("[data-report-body]").innerText();
}

async function setChecks(page, allIds, selected) {
  for (const id of allIds) {
    const box = page.locator(`[data-source="${id}"]`);
    if (!(await box.count())) continue;
    const checked = await box.isChecked();
    if (selected.includes(id) && !checked) await box.check({ force: true });
    if (!selected.includes(id) && checked) await box.uncheck({ force: true });
  }
}

async function testReport(browser, viewport) {
  const { page, errors } = await openPage(browser, viewport, "/demos/report-automation.html");
  const unlock = await page.locator("#unlock-copy").innerText();
  const panel = await page.locator("#sources-title + [data-max-tier='starter'] .panel-lead").innerText();
  assert(unlock !== panel, "Starter helper copy is still duplicated");
  assert(!/This sample uses one text source and one executive brief/.test(unlock + panel), "Old duplicated helper copy remains");

  const starter = {};
  for (const source of ["ops", "call"]) {
    await page.click('[data-tier="starter"]');
    await page.check(`input[name="starter-source"][value="${source}"]`);
    starter[source] = await generateReport(page);
  }
  assertDistinct(starter, viewport.name + " report starter sources");
  assert(/42 visits|east side|supply drops/i.test(starter.ops), "Weekly ops notes brief is not source-specific");
  assert(/weekend coverage|wound care|discharge packet/i.test(starter.call), "Call transcript brief is not source-specific");
  assert(!/weekend coverage includes wound care/i.test(starter.ops), "Ops brief recycled call-transcript content");
  assert(!/42 visits completed/i.test(starter.call), "Call brief recycled ops-notes content");

  const standard = {};
  const standardIds = ["crm", "tickets", "finance"];
  for (const combo of subsets(standardIds)) {
    for (const template of ["brief", "ops", "client"]) {
      await page.click('[data-tier="standard"]');
      await setChecks(page, standardIds, combo);
      await page.check(`input[name="template"][value="${template}"]`);
      standard[combo.join("+") + "|" + template] = await generateReport(page);
    }
  }
  assertDistinct(standard, viewport.name + " report standard combinations/templates");

  const pro = {};
  const proIds = ["crm", "tickets", "finance", "survey", "field"];
  const proCombos = viewport.name === "mobile" ? proIds.map((id) => [id]).concat([["crm", "survey"], ["tickets", "field", "finance"]]) : subsets(proIds);
  for (const combo of proCombos) {
    for (const template of ["brief", "ops", "client"]) {
      await page.click('[data-tier="pro"]');
      await setChecks(page, proIds, combo);
      await page.check(`input[name="template"][value="${template}"]`);
      pro[combo.join("+") + "|" + template] = await generateReport(page);
    }
  }
  assertDistinct(pro, viewport.name + " report pro combinations/templates");

  const schedule = {};
  await page.click('[data-tier="standard"]');
  for (const cadence of ["daily", "weekly"]) {
    for (const delivery of ["email", "drive", "sharepoint"]) {
      await page.selectOption("#cadence", cadence);
      await page.selectOption("#delivery", delivery);
      schedule[cadence + "|" + delivery] = await page.locator("#schedule-preview").innerText();
    }
  }
  assertDistinct(schedule, viewport.name + " report schedule preview");

  await page.click('[data-tier="pro"]');
  const themes = {};
  const labels = await page.locator("#theme-list .theme-item strong").allInnerTexts();
  for (const label of labels) {
    await page.locator("#theme-list .theme-item", { hasText: label }).click();
    themes[label] = await page.locator("#theme-excerpt").innerText();
  }
  assertDistinct(themes, viewport.name + " report themes");

  await assertClean(page, errors, viewport.name + " report");
  await page.close();
}

async function ask(page, text) {
  await page.fill("#ask-input", text);
  await page.click("#ask-form button[type=submit]");
  await page.waitForTimeout(400);
  const texts = await page.locator(".msg-bot .bubble").allInnerTexts();
  return texts[texts.length - 1];
}

async function testAssistant(browser, viewport) {
  const { page, errors } = await openPage(browser, viewport, "/demos/private-assistant.html");
  await page.click('[data-tier="starter"]');
  const starter = {};
  for (const prompt of [
    "What is the shift swap rule in the handbook?",
    "How does dispatcher onboarding work?",
    "What is on the hazmat compliance checklist?"
  ]) {
    await page.click(`[data-prompt="${prompt}"]`);
    await page.waitForTimeout(400);
    const texts = await page.locator(".msg-bot .bubble").allInnerTexts();
    starter[prompt] = texts[texts.length - 1];
  }
  starter.invoice = await ask(page, "How does invoice handling work?");
  starter.safety = await ask(page, "What does the yard safety brief say?");
  starter.privacy = await ask(page, "What is the data handling note?");
  starter.credit = await ask(page, "What are the credit hold rules?");
  starter.overdue = await ask(page, "Which accounts are overdue?");
  assertDistinct(starter, viewport.name + " assistant starter prompts");
  assert(/Invoice Handling Guide/.test(starter.invoice), "Starter invoice question did not cite the invoice guide");
  assert(/Credit Hold Rules/.test(starter.credit), "Starter credit-hold question did not cite credit-hold rules");

  await page.click('[data-tier="standard"]');
  const standard = {
    overdue: await ask(page, "Which accounts are overdue and what does the escalation policy say?"),
    credit: await ask(page, "What are the credit hold rules?"),
    invoice: await ask(page, "How does invoice handling work?"),
    watch: await ask(page, "Which accounts are on watch?"),
    current: await ask(page, "Which accounts are current?"),
    redOak: await ask(page, "What is the status of Red Oak Foods?"),
    cedar: await ask(page, "What is the status of Cedar Wharf?")
  };
  assertDistinct(standard, viewport.name + " assistant standard questions");
  assert(/Credit Hold Rules/.test(standard.credit), "Credit-hold question recycled the overdue answer");
  assert(/Cedar Wharf/.test(standard.watch), "Watch question did not name Cedar Wharf");

  const filters = {};
  for (const filter of ["all", "overdue", "watch", "current"]) {
    await page.click(`[data-filter="${filter}"]`);
    filters[filter] = await page.locator("#crm-body").innerText();
  }
  assertDistinct(filters, viewport.name + " assistant account filters");

  await page.click('[data-tier="pro"]');
  const roles = {};
  for (const role of ["executive", "operations", "finance"]) {
    await page.click(`[data-role="${role}"]`);
    roles[role + "|note"] = await page.locator("#role-note").innerText();
    roles[role + "|overdue"] = await ask(page, "Which accounts are overdue?");
    roles[role + "|credit"] = await ask(page, "What are the credit hold rules?");
    roles[role + "|invoice"] = await ask(page, "How does invoice handling work?");
    roles[role + "|safety"] = await ask(page, "What does the yard safety brief say?");
  }
  assert(roles["executive|overdue"] !== roles["operations|overdue"], "Operations overdue answer matched Executive");
  assert(/Credit Hold Rules/.test(roles["finance|credit"]), "Finance credit-hold answer missed the credit document");
  assert(/Invoice Handling Guide/.test(roles["finance|invoice"]), "Finance invoice answer missed the invoice guide");
  assert(/Yard Safety Brief/.test(roles["operations|safety"]), "Operations safety answer missed the yard brief");
  assert(/Finance library|Finance or Executive/.test(roles["operations|invoice"]), "Operations invoice question was not restricted");
  assert(/Operations library|Operations or Executive/.test(roles["finance|safety"]), "Finance safety question was not restricted");

  const sources = {};
  await page.click('[data-role="executive"]');
  for (const tab of ["invoices", "dispatch", "inventory"]) {
    await page.click(`[data-source-tab="${tab}"]`);
    sources[tab] = await page.locator("#source-" + tab).innerText();
  }
  assertDistinct(sources, viewport.name + " assistant data sources");

  await assertClean(page, errors, viewport.name + " assistant");
  await page.close();
}

async function testPredictive(browser, viewport) {
  const { page, errors } = await openPage(browser, viewport, "/demos/predictive-ml.html");
  async function kpi() {
    return [
      await page.locator("#kpi-jobs").innerText(),
      await page.locator("#kpi-rev").innerText(),
      await page.locator("#kpi-util").innerText(),
      await page.locator("#kpi-pipe").innerText(),
      await page.locator("#kpi-chart").innerHTML()
    ].join("|");
  }

  await page.click('[data-tier="starter"]');
  const segs = {};
  for (const seg of ["all", "north", "gulf"]) {
    await page.selectOption("#segment", seg);
    segs[seg] = await kpi();
  }
  assertDistinct(segs, viewport.name + " predictive starter segments");

  const ranges = {};
  await page.selectOption("#segment", "all");
  for (const range of ["8w", "4w"]) {
    await page.selectOption("#range", range);
    ranges[range] = await kpi();
  }
  assertDistinct(ranges, viewport.name + " predictive date ranges");

  const tabs = {};
  await page.selectOption("#range", "8w");
  for (const tab of ["overview", "pipeline", "ops"]) {
    await page.click(`[data-dash-tab="${tab}"]`);
    tabs[tab] = await kpi();
  }
  assertDistinct(tabs, viewport.name + " predictive dashboard pages");

  await page.click('[data-tier="standard"]');
  await page.click('[data-view="forecast"]');
  const targets = {};
  for (const target of ["revenue", "demand", "churn"]) {
    await page.click(`[data-target="${target}"]`);
    targets[target] = (await page.locator("#backtest-body").innerText()) + "|" + (await page.locator("#backtest-mape").innerText());
  }
  assertDistinct(targets, viewport.name + " predictive forecast targets");

  await page.click('[data-tier="pro"]');
  await page.click('[data-view="kpi"]');
  const proSegs = {};
  for (const seg of ["all", "north", "gulf", "hvac", "plumbing", "core", "priority"]) {
    await page.selectOption("#segment", seg);
    proSegs[seg] = await kpi();
  }
  assertDistinct(proSegs, viewport.name + " predictive pro segments");

  await page.click('[data-view="segments"]');
  const plus = {};
  for (const seg of ["north", "gulf", "hvac", "plumbing", "core", "priority"]) {
    await page.click(`[data-plus-seg="${seg}"]`);
    plus[seg] = [
      await page.locator("#seg-jobs").innerText(),
      await page.locator("#seg-rev").innerText(),
      await page.locator("#seg-util").innerText(),
      await page.locator("#seg-pipe").innerText()
    ].join("|");
  }
  assertDistinct(plus, viewport.name + " predictive segment dashboard");

  await page.click('[data-view="forecast"]');
  const forecastSeg = {};
  for (const seg of ["all", "north", "gulf", "hvac"]) {
    await page.click(`[data-forecast-seg="${seg}"]`);
    forecastSeg[seg] = (await page.locator("#backtest-body").innerText()) + "|" + (await page.locator("#backtest-mape").innerText());
  }
  assertDistinct(forecastSeg, viewport.name + " predictive forecast segments");

  await page.click('[data-view="alerts"]');
  const alerts = {};
  await page.locator("#util-threshold").fill("70");
  await page.locator("#util-threshold").dispatchEvent("input");
  alerts.util70 = await page.locator("#alert-list").innerText();
  await page.locator("#util-threshold").fill("85");
  await page.locator("#util-threshold").dispatchEvent("input");
  alerts.util85 = await page.locator("#alert-list").innerText();
  await page.locator("#pipe-threshold").fill("10");
  await page.locator("#pipe-threshold").dispatchEvent("input");
  alerts.pipe10 = await page.locator("#alert-list").innerText();
  await page.locator("#pipe-threshold").fill("28");
  await page.locator("#pipe-threshold").dispatchEvent("input");
  alerts.pipe28 = await page.locator("#alert-list").innerText();
  assertDistinct(alerts, viewport.name + " predictive alert sliders");

  await assertClean(page, errors, viewport.name + " predictive");
  await page.close();
}

async function testApp(browser, viewport) {
  const { page, errors } = await openPage(browser, viewport, "/demos/website-to-app.html");
  await page.click('[data-tier="starter"]');
  const tabs = {};
  for (const tab of ["home", "services", "alerts"]) {
    await page.click(`[data-app-tab="${tab}"]`);
    tabs[tab] = await page.locator("#phone-body").innerText();
  }
  assertDistinct(tabs, viewport.name + " app starter tabs");

  await page.click('[data-app-tab="services"]');
  const services = {};
  const pushes = {};
  for (const svc of ["Glow facial", "Restorative massage", "Scalp ritual"]) {
    await page.click(`[data-pick="${svc}"]`);
    services[svc] = await page.locator("#phone-body").innerText();
    await page.click("#send-push");
    await page.waitForSelector("#phone-push:not([hidden])");
    pushes[svc] = await page.locator("#push-body").innerText();
  }
  assertDistinct(services, viewport.name + " app service details");
  assertDistinct(pushes, viewport.name + " app service-specific push");

  await page.click('[data-tier="standard"]');
  const asks = {};
  await page.click('[data-app-tab="ask"]');
  for (const q of ["hours", "parking", "cancel"]) {
    await page.click(`[data-ask="${q}"]`);
    asks[q] = await page.locator("#ask-answer").innerText();
  }
  assertDistinct(asks, viewport.name + " app concierge questions");

  const books = {};
  await page.click('[data-app-tab="book"]');
  for (const svc of ["Glow facial", "Restorative massage", "Scalp ritual"]) {
    await page.locator("#svc-slots button", { hasText: svc }).click();
    await page.locator("#day-slots button", { hasText: "Fri" }).click();
    await page.locator("#time-slots button", { hasText: "1:00 PM" }).click();
    await page.click("#confirm-book");
    books[svc] = await page.locator("#book-confirm").innerText();
  }
  assertDistinct(books, viewport.name + " app bookings");

  await assertClean(page, errors, viewport.name + " app");
  await page.close();
}

async function testWebsites(browser, viewport) {
  const { page, errors } = await openPage(browser, viewport, "/demos/business-websites.html");
  await page.click('[data-tier="starter"]');
  const starter = {};
  for (const name of ["home", "services", "about", "contact"]) {
    await page.click(`[data-site-page="${name}"]`);
    starter[name] = await page.locator("#site-page").innerText();
  }
  assertDistinct(starter, viewport.name + " website starter pages");

  await page.click('[data-tier="standard"]');
  const pages = {};
  const seo = {};
  for (const name of ["home", "services", "repair", "install", "about", "areas", "reviews", "faq", "book", "contact"]) {
    await page.click(`[data-site-page="${name}"]`);
    pages[name] = await page.locator("#site-page").innerText();
    seo[name] = (await page.locator("#seo-title").innerText()) + "|" + (await page.locator("#seo-desc").innerText());
  }
  assertDistinct(pages, viewport.name + " website standard pages");
  assertDistinct(seo, viewport.name + " website SEO titles");

  const books = {};
  for (const day of ["Thursday", "Friday", "Saturday"]) {
    for (const windowName of ["Morning", "Afternoon"]) {
      await page.click('[data-site-page="book"]');
      await page.selectOption("#b-day", day);
      await page.selectOption("#b-window", windowName);
      await page.click("#book-form button[type=submit]");
      books[day + "|" + windowName] = await page.locator("#book-done").innerText();
    }
  }
  assertDistinct(books, viewport.name + " website booking confirmations");

  const quotes = {};
  for (const need of ["AC repair", "Heating check", "New system consult"]) {
    await page.click('[data-site-page="contact"]');
    await page.fill("#q-name", "Alex Rivera");
    await page.selectOption("#q-need", need);
    await page.click("#quote-form button[type=submit]");
    quotes[need] = await page.locator("#quote-done").innerText();
  }
  assertDistinct(quotes, viewport.name + " website quote needs");

  await page.click('[data-tier="pro"]');
  const qa = {};
  for (const q of [
    "What are your hours?",
    "Do you serve Montrose?",
    "Can you repair a frozen coil?",
    "Do you install new systems?",
    "Can I book a Saturday visit?"
  ]) {
    await page.fill("#site-qa-input", q);
    await page.click("#site-qa-form button[type=submit]");
    qa[q] = await page.locator("#site-qa").innerText();
  }
  assertDistinct(qa, viewport.name + " website assistant answers");

  const calc = {};
  for (const calls of ["6", "18", "40"]) {
    await page.locator("#calc-calls").fill(calls);
    await page.locator("#calc-calls").dispatchEvent("input");
    calc["calls" + calls] = await page.locator("#calc-out").innerText();
  }
  assertDistinct(calc, viewport.name + " website calculator");

  await assertClean(page, errors, viewport.name + " websites");
  await page.close();
}

async function testBayou(browser, viewport) {
  const { page, errors } = await openPage(browser, viewport, "/demos/website-to-app/index.html");
  const robots = await page.locator('meta[name="robots"]').getAttribute("content");
  assert(robots === "noindex, nofollow", "Bayou Oak robots tag changed");

  await page.click('.tab[data-tab="ask"]');
  const chips = {};
  for (const label of await page.locator("#chips .chip").allInnerTexts()) {
    await page.locator("#chips .chip", { hasText: label }).click();
    await page.waitForTimeout(500);
    const bots = await page.locator("#thread .msg-bot .bubble p").allInnerTexts();
    chips[label] = bots[bots.length - 1];
  }
  assertDistinct(chips, viewport.name + " Bayou Oak chips");

  const services = {};
  const buttons = page.locator("#service-list .svc");
  for (let i = 0; i < await buttons.count(); i++) {
    await page.click('.tab[data-tab="home"]');
    const name = await buttons.nth(i).getAttribute("data-service");
    await buttons.nth(i).click();
    services[name] = await page.locator("#svc").inputValue();
  }
  assertDistinct(services, viewport.name + " Bayou Oak service picks");

  const pushes = {};
  for (const key of ["appt", "recall", "update"]) {
    await page.locator(`.triggers [data-push="${key}"]`).click();
    pushes[key] = (await page.locator("#push-title").innerText()) + "|" + (await page.locator("#push-body").innerText());
  }
  assertDistinct(pushes, viewport.name + " Bayou Oak pushes");

  await assertClean(page, errors, viewport.name + " Bayou Oak");
  await page.close();
}

async function testClearwater(browser, viewport) {
  const { page, errors } = await openPage(browser, viewport, "/demos/business-website/book.html");
  const robots = await page.locator('meta[name="robots"]').getAttribute("content");
  assert(robots === "noindex, nofollow", "Clearwater robots tag changed");

  const kinds = {};
  for (const kind of ["individual", "business", "books", "planning"]) {
    await page.click(`[data-kind="${kind}"]`);
    kinds[kind] = (await page.locator("#estimate-range").innerText()) + "|" + (await page.locator("#estimate-note").innerText());
  }
  assertDistinct(kinds, viewport.name + " Clearwater engagement kinds");

  await page.click('[data-kind="individual"]');
  const complexity = {};
  for (const c of ["1", "2", "3", "4", "5"]) {
    await page.locator("#complexity").fill(c);
    await page.locator("#complexity").dispatchEvent("input");
    complexity["c" + c] = (await page.locator("#estimate-range").innerText()) + "|" + (await page.locator("#estimate-note").innerText());
  }
  assertDistinct(complexity, viewport.name + " Clearwater complexity slider");
  const extras = {};
  await page.locator("#complexity").fill("2");
  await page.locator("#complexity").dispatchEvent("input");
  for (const x of ["0", "1", "2", "3", "4"]) {
    await page.locator("#extras").fill(x);
    await page.locator("#extras").dispatchEvent("input");
    extras["x" + x] = (await page.locator("#estimate-range").innerText()) + "|" + (await page.locator("#estimate-note").innerText());
  }
  assertDistinct(extras, viewport.name + " Clearwater extras slider");

  await page.click(".qa-launch");
  const qa = {};
  for (const q of ["What are your hours?", "What services do you offer?", "Which areas do you serve?", "How do I book a consult?"]) {
    await page.click(`.qa-suggest [data-q="${q}"]`);
    const bots = await page.locator(".qa-msg.bot").allInnerTexts();
    qa[q] = bots[bots.length - 1];
  }
  assertDistinct(qa, viewport.name + " Clearwater Q&A chips");

  const pages = {};
  for (const pathName of ["index.html", "services.html", "about.html", "book.html"]) {
    await page.goto(BASE + "/demos/business-website/" + pathName, { waitUntil: "networkidle" });
    pages[pathName] = await page.locator("main").innerText();
    const pageErrors = [];
    await assertClean(page, errors.concat(pageErrors), viewport.name + " Clearwater " + pathName);
  }
  assertDistinct(pages, viewport.name + " Clearwater pages");
  await page.close();
}

async function testHub(browser, viewport) {
  const { page, errors } = await openPage(browser, viewport, "/demos.html");
  const hrefs = await page.locator("a[href*='streamlit.app']").evaluateAll((nodes) => nodes.map((n) => n.getAttribute("href")));
  assert(hrefs.length === 3, "Expected three Streamlit sandbox links");
  assert(hrefs.includes("https://lucidpath-demos.streamlit.app/report-automation"), "Report Streamlit link changed");
  assert(hrefs.includes("https://lucidpath-demos.streamlit.app/private-assistant"), "Assistant Streamlit link changed");
  assert(hrefs.includes("https://lucidpath-demos.streamlit.app/predictive-ml"), "Predictive Streamlit link changed");
  await assertClean(page, errors, viewport.name + " demos hub");
  await page.close();
}

const server = spawn("python3", ["-m", "http.server", String(PORT), "--directory", ROOT], { stdio: "ignore" });
try {
  await waitForServer();
  const chromium = await loadChromium();
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || "/usr/bin/google-chrome",
    args: ["--no-sandbox"]
  });
  try {
    for (const viewport of VIEWPORTS) {
      console.log("Testing " + viewport.name + " " + viewport.width + "x" + viewport.height);
      await testReport(browser, viewport);
      await testAssistant(browser, viewport);
      await testPredictive(browser, viewport);
      await testApp(browser, viewport);
      await testWebsites(browser, viewport);
      await testBayou(browser, viewport);
      await testClearwater(browser, viewport);
      await testHub(browser, viewport);
    }
  } finally {
    await browser.close();
  }
  console.log("All distinct-output checks passed.");
} finally {
  server.kill("SIGTERM");
}
