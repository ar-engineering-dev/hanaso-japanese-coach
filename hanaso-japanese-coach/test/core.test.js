import test from "node:test";
import assert from "node:assert";
import fs from "node:fs";
import {esToJa,shadowScore,jaCorrection,kanaVisemes,parseCoachJson,nextReviewDays,MODES} from "../src/core.js";
const phrases=JSON.parse(fs.readFileSync(new URL("../data/sample.json",import.meta.url)));
test("modes exist",()=>assert.deepEqual(MODES,["es-ja","shadowing","ja-correction"]));
test("ES speak -> JA subtitles",()=>{const r=esToJa(phrases,"gracias");assert.equal(r.ok,true);assert.match(r.kana,/ありがとう/);assert.equal(r.es,"Gracias");});
test("unknown phrase not invented",()=>assert.equal(esToJa(phrases,"quiero un cohete").ok,false));
test("shadowing exact and partial",()=>{assert.equal(shadowScore("こんにちは","こんにちは"),1);assert.ok(shadowScore("こんにちは","こんにち")>0.7);});
test("JA correction in ES",()=>{const r=jaCorrection(phrases,"ありがとうございま");assert.equal(r.ok,true);assert.match(r.correction_es,/Casi|Perfecto/);});
test("kana visemes",()=>assert.deepEqual(kanaVisemes("ありがとう"),["a","i","a","o","u"]));
test("coach JSON seam rejects garbage",()=>{assert.equal(parseCoachJson('{"ja":"x","es":"y"}').ok,true);assert.equal(parseCoachJson("hola").ok,false);});
test("every sample has source+level",()=>phrases.forEach(p=>{assert.ok(p.source&&p.level&&p.kana);}));
test("SRS",()=>{assert.equal(nextReviewDays(1),7);assert.equal(nextReviewDays(0.5),0);});
import {TUTORS,SCENARIOS,scenarioTurn} from "../src/core.js";
test("videocall-style tutors/scenarios correction",()=>{
 assert.equal(TUTORS.length,3); assert.ok(SCENARIOS.length>=4);
 const phrases=[{es:"Gracias",ja:"ありがとうございます",kana:"ありがとうございます"}];
 assert.equal(scenarioTurn(phrases,SCENARIOS[3],"gracias").ok,true);
 assert.match(scenarioTurn(phrases,SCENARIOS[3],"x").correction_es,/Di:/);
});
import {normalizePack,parseTatoebaTsv,parseOpenJlptCsv,crossWithJmdictEs,validatePhrase} from "../src/datasets.js";
import {visemeTrack,avatarConfig} from "../src/avatar.js";
import {lessonPlan,xpFor} from "../src/core.js";
test("dataset import requires provenance",()=>{
 const {pack,rejected,manifest}=normalizePack(parseTatoebaTsv("Hola\tこんにちは\nHola\tこんにちは"),{source:"tatoeba"});
 assert.equal(pack.length,1);assert.equal(rejected.length,1);
 assert.equal(manifest.licence,"CC BY 2.0 FR");assert.ok(validatePhrase(pack[0]).length===0);});
test("openjlpt crossed with jmdict-es only",()=>{
 const rows=parseOpenJlptCsv("word,kana,level\n駅,えき,N5\n水,みず,N5");
 assert.equal(crossWithJmdictEs(rows,[{kana:"えき",es:"estación"}]).length,1);});
test("talkinghead seam fallback without verified licence",()=>{
 assert.equal(avatarConfig(TUTORS[0]).licenceVerified,false);
 assert.deepEqual(visemeTrack("ありがとう",100).map(v=>v.viseme),["a","i","a","o","u"]);
 assert.equal(visemeTrack("ありがとう",100)[1].atMs,100);});
test("multi-step roleplay + xp",()=>{
 assert.equal(lessonPlan(SCENARIOS[0]).length,3);assert.ok(xpFor(1,3)>xpFor(.8));
 const r=scenarioTurn(phrases,SCENARIOS[0],"hola",0);assert.equal(r.done,false);});
