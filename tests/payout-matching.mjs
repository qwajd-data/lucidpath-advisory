/**
 * Verify payout matching against the sample November books.
 * Run: node tests/payout-matching.mjs
 */
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SAMPLE = path.join(ROOT, "demos/payout-matching/sample");

vm.runInThisContext(fs.readFileSync(path.join(ROOT, "demos/payout-matching/match.js"), "utf8"));

function assert(cond, message) {
  if (!cond) throw new Error(message);
}

function read(name) {
  return fs.readFileSync(path.join(SAMPLE, name), "utf8");
}

const stripeText = read("stripe_activity.csv");
const invoiceText = read("quickbooks_invoices.csv");
const bankText = read("bank_deposits.csv");
const state = PayoutMatch.runMatch({ stripeText, invoiceText, bankText });

assert(state.payouts.length === 3, "expected three Stripe payouts");
for (const payout of state.payouts) {
  assert(payout.netMatches, payout.payoutId + " stated net does not equal computed net");
  assert(payout.bankDeposit, payout.payoutId + " has no bank deposit");
  assert(payout.bankDifferenceCents === 0, payout.payoutId + " bank difference is not zero");
  assert(
    payout.computedNetCents === payout.chargeTotalCents - payout.feeTotalCents - payout.refundTotalCents,
    payout.payoutId + " net formula failed"
  );
}

assert(state.payouts[0].computedNetCents === 678609, "payout 1 net");
assert(state.payouts[1].computedNetCents === 453791, "payout 2 net");
assert(state.payouts[2].computedNetCents === 66645, "payout 3 net");
assert(state.totals.feeCents === 42455, "fee total");
assert(state.totals.refundCents === 210000, "refund total");
assert(state.totals.bankCents === 1599545, "bank total");
assert(state.totals.payoutNetCents === 1199045, "payout net total");
assert(state.totals.otherDepositCents === 400500, "wires checks and other deposits");
assert(state.totals.payoutNetCents + state.totals.otherDepositCents === state.totals.bankCents, "bank equals payouts plus other deposits");

const byId = Object.fromEntries(state.matches.map((m) => [m.paymentId, m]));
assert(byId.ch_1041.invoiceIds.join() === "INV-1041", "exact match INV-1041");
assert(byId.ch_1044.invoiceIds.join() === "INV-1044", "same-amount invoice number match");
assert(/same amount/i.test(byId.ch_1044.reason), "same-amount reason missing on INV-1044");
assert(byId.ch_1045.invoiceIds.join() === "INV-1045", "same-amount customer match");
assert(/Brooks Design/.test(byId.ch_1045.reason), "same-amount customer reason");
assert(byId.ch_1048.invoiceIds.join() === "INV-1048,INV-1049", "one payment two invoices");
assert(byId.dep_1119.invoiceIds.join() === "INV-1050", "wire match");
assert(byId.dep_1120.invoiceIds.join() === "INV-1051", "check match");

const reviewIds = state.review.map((r) => r.paymentId).sort();
assert(reviewIds.join() === "ch_1046,ch_scrap,dep_1125,re_1053", "review ids: " + reviewIds.join());
const partial = state.review.find((r) => r.paymentId === "ch_1046");
assert(partial.suggestedInvoiceIds.join() === "INV-1046", "partial suggestion");
assert(/Partial payment/.test(partial.reason), "partial reason");
const refund = state.review.find((r) => r.paymentId === "re_1053");
assert(/Refund/.test(refund.reason), "refund reason");
const orphan = state.review.find((r) => r.paymentId === "dep_1125");
assert(/no matching invoice/i.test(orphan.reason), "unmatched deposit reason");

const before = state.totals.matchedCents;
PayoutMatch.approveSuggested(state, "ch_1046");
assert(state.totals.matchedCents === before + 60000, "partial approval should add $600.00");
assert(state.remaining["INV-1046"] === 60000, "INV-1046 should still have $600.00 open");
PayoutMatch.leaveUnmatched(state, "dep_1125");
assert(state.review.find((r) => r.paymentId === "dep_1125").status === "unmatched", "leave unmatched");
assert(state.totals.unmatchedCents === 32500, "unmatched total");
PayoutMatch.approveSuggested(state, "re_1053");
assert(state.totals.refundsLinkedCents === 210000, "refund approval updates linked refunds");
assert(state.remaining["INV-1053"] === 210000, "refund reopens INV-1053");
expectError(() => PayoutMatch.assignInvoices(state, "ch_scrap", ["INV-1041"]), "no open amount");
PayoutMatch.assignInvoices(state, "ch_scrap", ["INV-1055"]);
assert(state.matches.some((m) => m.paymentId === "ch_scrap" && m.invoiceIds[0] === "INV-1055"), "manual assign");

const matchedCsv = PayoutMatch.matchedCsv(state);
const reviewCsv = PayoutMatch.reviewCsv(state);
assert(matchedCsv.includes("ch_1041"), "matched csv");
assert(reviewCsv.includes("re_1053") || state.matches.some((m) => m.paymentId === "re_1053"), "review csv still lists remaining items");

function expectError(fn, snippet) {
  let threw = false;
  try { fn(); } catch (err) {
    threw = true;
    assert(String(err.userMessage || err.message).includes(snippet), "error text: " + (err.userMessage || err.message));
  }
  assert(threw, "expected error containing " + snippet);
}

expectError(() => PayoutMatch.parseStripe(""), "empty");
expectError(() => PayoutMatch.parseStripe("foo,bar\n1,2\n"), "missing required column");
expectError(
  () => PayoutMatch.parseBank("deposit_id,date,amount,description,method\ndep_1,2026-11-01,abc,Test,wire\n"),
  "not a valid dollar value"
);

console.log("payout-matching tests passed");
