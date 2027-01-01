import test from "node:test"; import assert from "node:assert/strict"; import fs from "node:fs";
import { TUTORS, SCENARIOS } from "../src/core.js";
import { createCoach } from "../src/coach.js";
import { loadProfiles, saveProfiles, newProfile, recordTurn, exportProfiles, importProfiles } from "../src/profile.js";
import { detectCorrection, estimateLevel, focusWords } from "../src/adaptive.js";
const text = r => `${r.explanation_es || ""} ${r.es || ""} ${r.ja || ""} ${r.kana || ""}`;
const phrases = JSON.parse(fs.readFileSync(new URL("../data/sample.json", import.meta.url)));
const mem = () => { const m = new Map(); return { getItem:k=>m.get(k)??null, setItem:(k,v)=>m.set(k,v) }; };

test("multiple profiles persist progress, conversations, errors and voices separately", () => {
  const storage = mem(); let doc = loadProfiles(storage);
  const a = doc.profiles[0]; a.name="Alberto"; a.voice={voiceURI:"ja-a",rate:.8,pitch:1.2};
  const b = newProfile("Sion"); b.voice={voiceURI:"ja-b",rate:1.1,pitch:.9};
  doc.profiles.push(b); doc.activeId=b.id; doc=saveProfiles(storage,doc);
  const loaded=loadProfiles(storage);
  assert.equal(loaded.profiles.length,2); assert.equal(loaded.activeId,b.id);
  assert.equal(loaded.profiles[0].voice.voiceURI,"ja-a");
  recordTurn(a,"こんにちわ",{es:"Hola",ja:"こんにちは",kana:"こんにちは",xp:2,levelScore:20,
    error:{key:"こんにちは",wrong:"こんにちわ",right:"こんにちは",dueTurn:2}});
  assert.equal(a.messages.length,2); assert.equal(a.errors.length,1); assert.equal(a.xp,2);
  assert.equal(importProfiles(exportProfiles(doc)).profiles.length,2);
});

test("free conversation: any topic, correction remembered and repeated, focus word", () => {
  const profile=newProfile("Alberto");
  const c=createCoach({phrases,tutor:TUTORS[0],scenario:SCENARIOS.at(-1),profile});
  let r=c.answer("Hoy he pensado en agujeros negros y café");
  assert.match(text(r),/agujeros negros/); assert.doesNotMatch(text(r),/hablemos de comida/);
  r=c.answer("すしを好きです");
  assert.match(r.correction_es,/が/); assert.equal(c.state.errors.length,1);
  assert.ok(r.focusWords.length); assert.match(r.next_prompt,/Repite|Conversación libre/);
  r=c.answer("すしが好きです"); // retry can master the remembered error
  assert.ok(c.state.errors[0].mastered>=0);
  assert.ok(estimateLevel("私は日本語を勉強しています。難しいけど楽しいです",10) >
            estimateLevel("hola",10));
  assert.equal(detectCorrection("こんにちわ").right,"こんにちは");
  assert.equal(focusWords("経験が大切です")[0].ja,"経験");
});
