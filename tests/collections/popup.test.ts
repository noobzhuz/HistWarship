import assert from "node:assert/strict";
import test from "node:test";
import type { Prisma } from "@prisma/client";
import { popupState } from "../../lib/collections/popup";
import { version } from "../../lib/collections/rules";

test("one scoped popup query covers all contributors, repeats and the owner's revision", async () => {
  for (const count of [0, 1, 99]) {
    let calls = 0;
    const tx = {
      async $queryRaw(parts: TemplateStringsArray, ...params: string[]) {
        calls++;
        assert(params.every(value => value === "owner" || value === "site"));
        assert.doesNotMatch(parts.join(""), /notes|visitedOn|createdAt/);
        return [
          { revision: "v1", shipId: null, kind: null, visits: 2 },
          { revision: "v1", shipId: null, kind: "WANT_TO_VISIT", visits: 0 },
          ...Array.from({ length: count }, (_, i) => [
            { revision: "v1", shipId: String(i), kind: "FAVORITE", visits: 0 },
            { revision: "v1", shipId: String(i), kind: null, visits: 3 },
          ]).flat(),
        ];
      },
    } as unknown as Prisma.TransactionClient;
    const result = await popupState(tx, "owner", "site");
    assert.equal(calls, 1);
    assert.equal(result.version, version("owner", "v1"));
    assert.deepEqual(result.museum, { favorite: !!count, want: true, visits: 2 });
    assert.equal(Object.keys(result.ships).length, count);
    for (const ship of Object.values(result.ships)) {
      assert.deepEqual(ship, { favorite: true, want: false, visits: 3 });
    }
  }
});
