// HANASO core: deterministic, testable, no network, no invented data.
export const MODES = ["es-ja", "shadowing", "ja-correction"];

const fold = s => (s||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[¿?¡!.,]/g,"").trim();

export function findPhrase(phrases, spanish) {
  const q = fold(spanish);
  return phrases.find(p => fold(p.es) === q) ||
         phrases.find(p => q && fold(p.es).includes(q)) || null;
}

export function esToJa(phrases, spanish) {
  const p = findPhrase(phrases, spanish);
  if (!p) return { ok:false, ja:"", kana:"", es:"No está en el currículo todavía.", correction_es:"Prueba con una frase de la lección." };
  return { ok:true, ja:p.ja, kana:p.kana, es:p.es, vocab:p.vocab||[], level:p.level, source:p.source };
}

// Shadowing score: kana-level similarity 0..1 (Levenshtein).
export function shadowScore(targetKana, heardKana) {
  const a=[...(targetKana||"")], b=[...(heardKana||"")];
  if (!a.length) return 0;
  const dp=Array.from({length:a.length+1},(_,i)=>[i,...Array(b.length).fill(0)]);
  for(let j=0;j<=b.length;j++) dp[0][j]=j;
  for(let i=1;i<=a.length;i++) for(let j=1;j<=b.length;j++)
    dp[i][j]=Math.min(dp[i-1][j]+1,dp[i][j-1]+1,dp[i-1][j-1]+(a[i-1]===b[j-1]?0:1));
  return Math.max(0, 1 - dp[a.length][b.length]/Math.max(a.length,b.length));
}

export function jaCorrection(phrases, heardKana) {
  let best=null, score=0;
  for (const p of phrases) { const s=shadowScore(p.kana, heardKana); if(s>score){score=s;best=p;} }
  if (!best || score < 0.4) return { ok:false, score, es:"No lo reconozco en la lección.", correction_es:"Repítelo despacio o vuelve al shadowing." };
  return { ok:true, score, ja:best.ja, kana:best.kana, es:best.es,
    correction_es: score>=0.95 ? "Perfecto." : `Casi: se dice «${best.kana}».` };
}

// JA visemes from kana vowels for TalkingHead lip-sync.
const VOWEL = {};
"あかさたなはまやらわがざだばぱ".split("").forEach(c=>VOWEL[c]="a");
"いきしちにひみりぎじぢびぴ".split("").forEach(c=>VOWEL[c]="i");
"うくすつぬふむゆるぐずづぶぷ".split("").forEach(c=>VOWEL[c]="u");
"えけせてねへめれげぜでべぺ".split("").forEach(c=>VOWEL[c]="e");
"おこそとのほもよろをごぞどぼぽ".split("").forEach(c=>VOWEL[c]="o");
export function kanaVisemes(kana){ return [...(kana||"")].map(c=>VOWEL[c]||null).filter(Boolean); }

// CoachModel seam: Qwen3 must emit this JSON; anything else -> fallback.
export function parseCoachJson(text) {
  try { const o=JSON.parse(text);
    if (typeof o.ja==="string" && typeof o.es==="string") return {ok:true,...o};
  } catch {}
  return { ok:false };
}

// SRS-lite: failed vocab returns sooner.
export function nextReviewDays(score){ return score>=0.95?7:score>=0.7?2:0; }

// Original tutor personas and guided roleplays (no third-party assets/text).
export const TUTORS=[
 {id:"yuki",name:"Yuki",style:"warm",rate:.92,pitch:1.05,strict:.7,level:"N5",
  intro_es:"Soy Yuki, de Kioto. Practicamos despacio, sin presión.",
  avatar:{body:"F",fallback:"👩🏻"}},
 {id:"ren",name:"Ren",style:"direct",rate:1.02,pitch:.9,strict:.9,level:"N5",
  intro_es:"Soy Ren. Corrección inmediata y precisa.",
  avatar:{body:"M",fallback:"👨🏻"}},
 {id:"aoi",name:"Aoi",style:"playful",rate:.98,pitch:1.1,strict:.6,level:"N4",
  intro_es:"Soy Aoi. Roleplays cortos y mucha práctica oral.",
  avatar:{body:"F",fallback:"🧑🏻"}}];
export const SCENARIOS=[
 {id:"station",title_es:"🚉 En la estación",goal_es:"Pregunta dónde está la estación",
  target_es:"¿Dónde está la estación?",steps:["Hola","¿Dónde está la estación?","Gracias"]},
 {id:"cafe",title_es:"☕ En un café",goal_es:"Pide agua",
  target_es:"Quiero agua, por favor",steps:["Hola","Quiero agua, por favor","Gracias"]},
 {id:"meet",title_es:"👋 Primer encuentro",goal_es:"Preséntate",
  target_es:"Encantado de conocerte",steps:["Hola","Encantado de conocerte","Gracias"]},
 {id:"thanks",title_es:"🙏 Agradecer",goal_es:"Da las gracias",
  target_es:"Gracias",steps:["Gracias"]},
 {id:"free",title_es:"💬 Conversación libre",goal_es:"Habla de la lección",
  target_es:"Hola",steps:["Hola","Gracias"]}];
export function lessonPlan(scenario){return (scenario.steps||[scenario.target_es])
  .map((target_es,i)=>({step:i+1,total:(scenario.steps||[]).length||1,target_es}));}
export function xpFor(score,streak=0){return score>=.95?15+Math.min(streak,5)*2
  :score>=.7?10:score>=.4?4:0;}
export function scenarioTurn(phrases,scenario,input,step=0){
 const targetEs=(scenario.steps||[])[step]||scenario.target_es;
 const target=findPhrase(phrases,targetEs);
 if(!target)return{ok:false,score:0,correction_es:"Escenario sin frase."};
 const heard=(input||"").trim();
 const jaScore=shadowScore(target.kana,heard);
 const esHit=!!findPhrase([target],heard);
 const score=esHit?1:jaScore;
 return{ok:score>=.7,score,ja:target.ja,kana:target.kana,es:target.es,
  correction_es:score>=.95?(step+1<(scenario.steps||[]).length?"Perfecto. Siguiente frase.":"Perfecto. Escenario completado."):score>=.7?`Casi: «${target.kana}».`:`Di: «${target.kana}» (${target.es}).`,
  nextReviewDays:nextReviewDays(score),step,total:(scenario.steps||[]).length||1,
  done:score>=.7&&step+1>=(scenario.steps||[]).length,xp:xpFor(score)};
}
