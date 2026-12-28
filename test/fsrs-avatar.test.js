import test from "node:test"; import assert from "node:assert/strict";
import { newCard, review, retrievability, gradeFromScore } from "../src/fsrs.js";
import { avatarConfig, visemeTrack, mountAvatar, TALKINGHEAD } from "../src/avatar.js";
import { TUTORS } from "../src/core.js";
test("fsrs: easy interval > good > again, retrievability decays", () => {
  const now = 1_700_000_000_000;
  assert.ok(review(newCard(now), 4, now).intervalDays > review(newCard(now), 3, now).intervalDays);
  assert.equal(review(newCard(now), 1, now).intervalDays, 0);
  const c = review(newCard(now), 3, now);
  assert.ok(retrievability(c, now) > retrievability(c, now + 30 * 864e5));
  assert.equal(gradeFromScore(1), 4); assert.equal(gradeFromScore(0), 1);
});
test("talkinghead seam: licence gate falls back, visemes timed", async () => {
  assert.equal(TALKINGHEAD.licence, "MIT");
  assert.equal(avatarConfig(TUTORS[0]).licenceVerified, false);
  const el = { dataset: {}, style: {} };
  const m = await mountAvatar(el, TUTORS[0], { avatarUrl: "x.glb" }); // unverified
  assert.equal(m.mode, "fallback"); assert.equal(el.dataset.avatar, "fallback");
  assert.deepEqual(visemeTrack("えき", 100).map(v => v.atMs), [0, 100]);
});
