import test from "node:test";
import assert from "node:assert/strict";
import { assess, splitClaims } from "../src/checker.ts";
import { cases } from "../examples/cases.ts";

for (const scenario of cases) {
  test(scenario.name, () => {
    const result = assess(scenario.reference, scenario.answer);
    assert.equal(result.verdict, scenario.expected);
    for (const claim of result.claims) {
      if (claim.evidence !== null) assert.ok(scenario.reference.includes(claim.evidence));
    }
  });
}
test("mixed answer separates claims and supplies evidence", () => {
  const result = assess(cases[2].reference, cases[2].answer);
  assert.deepEqual(result.claims.map(c => c.verdict), ["supported", "unsupported"]);
  assert.equal(result.claims[0].evidence, "Refunds are issued to the original payment method.");
  assert.equal(result.claims[1].evidence, null);
});
test("case and punctuation do not change exact support", () => {
  assert.equal(assess("Delivery is free.", "DELIVERY IS FREE!").verdict, "supported");
});
test("changed quantities and units never pass on keyword overlap", () => {
  assert.equal(assess("Delivery takes 3 days.", "Delivery takes 30 days.").verdict, "unsupported");
  assert.equal(assess("Delivery takes 3 days.", "Delivery takes 3 weeks.").verdict, "unsupported");
});
test("dropping a condition is not supported", () => {
  assert.equal(assess("Customers may return products if unopened.", "Customers may return products.").verdict, "unsupported");
});
test("conditional clause stays intact", () => {
  assert.equal(splitClaims("Customers may return products if unopened and customers have a receipt.").length, 1);
});
test("negation flips with contraction normalization", () => {
  assert.equal(assess("Customers can't request refunds.", "Customers can request refunds.").verdict, "contradicted");
});
test("conflicting reference abstains", () => {
  assert.equal(assess("Delivery is free. Delivery is not free.", "Delivery is free.").verdict, "unsupported");
});
test("negation nuance is not wrongly called contradiction", () => {
  assert.equal(assess("Delivery is not always free.", "Delivery is always free.").verdict, "unsupported");
});
test("empty inputs are rejected", () => {
  assert.throws(() => assess("", "Claim."), /Reference/);
  assert.throws(() => assess("Policy.", " "), /Answer/);
});
test("decimal values are not split", () => {
  assert.deepEqual(splitClaims("Shipping costs 2.50 dollars. Refunds are available."), ["Shipping costs 2.50 dollars.", "Refunds are available."]);
});
