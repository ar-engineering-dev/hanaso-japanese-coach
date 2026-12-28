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
 {id:"yuki",name:"Yuki",style:"warm",rate:.92,level:"N5",intro_es:"Soy Yuki. Practicamos despacio."},
 {id:"ren",name:"Ren",style:"direct",rate:1.02,level:"N5",intro_es:"Soy Ren. Corrección inmediata."},
 {id:"aoi",name:"Aoi",style:"playful",rate:.98,level:"N4",intro_es:"Soy Aoi. Roleplays cortos."}];
export const SCENARIOS=[
 {id:"station",title_es:"En la estación",goal_es:"Pregunta dónde está la estación",target_es:"¿Dónde está la estación?"},
 {id:"cafe",title_es:"En un café",goal_es:"Pide agua",target_es:"Quiero agua, por favor"},
 {id:"meet",title_es:"Primer encuentro",goal_es:"Preséntate",target_es:"Encantado de conocerte"},
 {id:"thanks",title_es:"Agradecer",goal_es:"Da las gracias",target_es:"Gracias"}];
export function scenarioTurn(phrases,scenario,input){
 const target=findPhrase(phrases,scenario.target_es);
 if(!target)return{ok:false,score:0,correction_es:"Escenario sin frase."};
 const heard=(input||"").trim();
 const jaScore=shadowScore(target.kana,heard);
 const esHit=!!findPhrase([target],heard);
 const score=esHit?1:jaScore;
 return{ok:score>=.7,score,ja:target.ja,kana:target.kana,es:target.es,
  correction_es:score>=.95?"Perfecto. Siguiente escenario.":score>=.7?`Casi: «${target.kana}».`:`Di: «${target.kana}» (${target.es}).`,
  nextReviewDays:nextReviewDays(score)};
}
