// Run with the project's Node 22 runtime.
const assert = require("node:assert/strict");
const { merchantCurrency } = require("../../src/lib/merchantFeedback.ts");

for (const [input, en, bn] of [
  [null, "—", "—"], [undefined, "—", "—"], [" ", "—", "—"], [NaN, "—", "—"],
  [0, "৳0.00", "৳০.০০"], [-0, "৳0.00", "৳০.০০"],
  ["-12.50", "৳-12.50", "৳-১২.৫০"], ["14500.50", "৳14,500.50", "৳১৪,৫০০.৫০"],
  [1234567, "৳12,34,567.00", "৳১২,৩৪,৫৬৭.০০"],
]) {
  assert.equal(merchantCurrency(input, "en"), en);
  assert.equal(merchantCurrency(input, "bn"), bn);
}
console.log("Passed 18 merchant BDT display assertions in Bangla and English.");
