import { test } from "node:test";
import assert from "node:assert/strict";
import { topUserVerdict } from "./v2.ts";

// The share of the top user is measured on the actions a seed really drew, and the cap comes from the nominal total. A seed
// that draws fewer actions can lift the share a little above the generator's parameter with no user above the cap.
test("top user: at most the cap, and at most v1's share of all actions", () => {
  const limits = { cap: 2165, shareLimit: 0.05 };
  assert.equal(topUserVerdict({ actions: 2165, share: 0.02124 }, limits), true, "at the cap, 2.1% of all actions (seed 20270103)");
  assert.equal(topUserVerdict({ actions: 2166, share: 0.02 }, limits), false, "one action above the cap");
  assert.equal(topUserVerdict({ actions: 900, share: 0.051 }, limits), false, "above the share limit of v1");
  assert.equal(topUserVerdict({ actions: 0, share: null }, limits), false, "no action at all");
  assert.equal(topUserVerdict({ actions: 10, share: 0.01 }, { cap: undefined, shareLimit: 0.05 }), false, "a manifest with no cap");
});
