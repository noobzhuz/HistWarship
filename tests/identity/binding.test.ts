import assert from "node:assert/strict";
import test from "node:test";
import type { PrismaClient } from "@prisma/client";
import { profileFormRevision, staleForm } from "../../lib/profile-form";
import { saveIdentity } from "../../lib/profile-data";
import { saveSettings } from "../../lib/profile-settings";

for (const section of ["claim", "edit", "profile", "privacy"]) {
  test(section + " binds the original owner, rejects logout, stale data and concurrent changes", async () => {
    const original = {
      id: "a", username: section === "claim" ? null : "member", displayName: "Member",
      bio: "private", coverShipId: null, coverPositionY: 50, updatedAt: new Date(50),
      bioPublic: false, joinDatePublic: false, postListPublic: false, commentListPublic: false,
    };
    let current = { ...original };
    let writes = 0;
    let race = false;
    const db = { userProfile: {
      findUnique: async ({ where }: { where: { id: string } }) => ({ ...current, id: where.id }),
      updateMany: async ({ where, data }: { where: typeof original; data: Partial<typeof original> }) => {
        assert.equal(where.id, "a");
        assert.equal(where.updatedAt, current.updatedAt);
        if (race) return { count: 0 };
        if (section === "claim") {
          assert.equal(where.username, null);
          assert.equal(data.username, "marina");
        }
        if (section === "privacy") assert.equal(data.bioPublic, true);
        writes++;
        current = { ...current, ...data };
        return { count: 1 };
      },
    } } as unknown as PrismaClient;
    const form = new FormData();
    for (const [key, value] of Object.entries({
      section, mode: section, displayName: "New name", bio: "Draft", cover: "", position: "50",
      bioPublic: "public", joinDatePublic: "private", postListPublic: "private", commentListPublic: "private",
    })) form.set(key, value);
    if (section === "claim") form.set("username", "Marina");
    const submit = async (id: string | null) => {
      const auth = async () => id ? { id } : null;
      if (section === "profile" || section === "privacy") return saveSettings(db, auth, form);
      return (await saveIdentity(db, auth, form)).error ?? null;
    };
    assert.equal(await submit("a"), staleForm);
    form.set("profileRevision", profileFormRevision(original));
    form.set("id", "a");
    assert.equal(await submit(null), staleForm);
    assert.equal(await submit("b"), staleForm);
    current.bio = "changed after opening form";
    assert.equal(await submit("a"), staleForm);
    current = { ...original, updatedAt: new Date(100) };
    race = true;
    assert.equal(await submit("a"), staleForm);
    assert.equal(writes, 0);
    race = false;
    assert.equal(await submit("a"), null);
    assert.equal(await submit("a"), staleForm);
    assert.equal(writes, 1);
  });
}
