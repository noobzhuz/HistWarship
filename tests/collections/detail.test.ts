import assert from "node:assert/strict";
import test from "node:test";
import { detailReturn } from "../../lib/detail-return";

test("sign-in destinations are limited to a single local ship or museum slug", () => {
  for (const path of ["/sites/battleship-cove", "/ships/uss-massachusetts"]) {
    assert.equal(detailReturn(path), path);
  }
  for (const path of ["/", "/auth/login", "//example.com", "https://example.com", "/sites/..",
    "/ships/x/../../", "/sites/%2fexample", "/ships/a?next=evil", "/ships/a#x", null, ["/ships/x"]]) {
    assert.equal(detailReturn(path), "");
  }
});
