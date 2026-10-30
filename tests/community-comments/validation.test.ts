import assert from "node:assert/strict";
import test from "node:test";

import {
  normalizeCommentForDuplicateCheck,
  validateCommentFormData,
} from "../../lib/community-comments/validation";

const formWithBody = (body: string) => {
  const formData = new FormData();
  formData.set("body", body);
  return formData;
};

test("comment validation rejects missing, empty, and whitespace-only bodies", () => {
  for (const formData of [new FormData(), formWithBody(""), formWithBody("  \r\n  ")]) {
    const result = validateCommentFormData(formData);
    assert.equal(result.success, false);
    if (!result.success) assert.ok(result.fieldErrors.body);
  }
});

test("comment validation accepts one character", () => {
  const result = validateCommentFormData(formWithBody("x"));
  assert.deepEqual(result, { success: true, data: { body: "x" } });
});

test("comment validation accepts exactly 2,000 characters", () => {
  const body = "x".repeat(2_000);
  const result = validateCommentFormData(formWithBody(body));
  assert.deepEqual(result, { success: true, data: { body } });
});

test("comment validation rejects 2,001 characters", () => {
  const result = validateCommentFormData(formWithBody("x".repeat(2_001)));
  assert.equal(result.success, false);
  if (!result.success) assert.match(result.fieldErrors.body ?? "", /2,000/);
});

test("comment validation rejects NUL characters", () => {
  const result = validateCommentFormData(formWithBody("hello\0world"));
  assert.equal(result.success, false);
  if (!result.success) assert.match(result.fieldErrors.body ?? "", /unsupported/);
});

test("comment validation rejects repeated body values", () => {
  const formData = formWithBody("first");
  formData.append("body", "second");
  const result = validateCommentFormData(formData);
  assert.equal(result.success, false);
  if (!result.success) assert.ok(result.fieldErrors.body);
});

test("comment validation rejects non-string body values", () => {
  const formData = new FormData();
  formData.set("body", new Blob(["binary"]));
  const result = validateCommentFormData(formData);
  assert.equal(result.success, false);
  if (!result.success) assert.ok(result.fieldErrors.body);
});

test("comment validation normalizes line endings and duplicate comparison", () => {
  const result = validateCommentFormData(formWithBody("  First line\r\nSecond line\rThird line  "));
  assert.deepEqual(result, {
    success: true,
    data: { body: "First line\nSecond line\nThird line" },
  });
  assert.equal(
    normalizeCommentForDuplicateCheck("  SAME\n\tComment  "),
    normalizeCommentForDuplicateCheck("same comment"),
  );
});
