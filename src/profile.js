// Per-person local profiles. Storage suggestion: keep private learning data
// in the browser (localStorage) by default, with explicit JSON export/import
// for backup or moving devices. A future sync backend can store this same
// versioned document in the user's own Drive/account; no server is required.
export const PROFILE_KEY = "hanasoProfilesV1";
const clean = (v, n = 80) => String(v || "").trim().slice(0, n);
export function newProfile(name = "Alumno", now = Date.now()) {
  return { id: `p${now.toString(36)}${Math.random().toString(36).slice(2, 7)}`,
    name: clean(name) || "Alumno", xp: 0, turns: 0, levelScore: 10,
    facts: {}, errors: [], messages: [], tutorId: "yuki",
    voice: { voiceURI: "", rate: .92, pitch: 1.05 }, createdAt: now, updatedAt: now };
}
export function normalizeProfile(p = {}) {
  const base = newProfile(p.name || "Alumno", p.createdAt || Date.now());
  return { ...base, ...p, id: clean(p.id, 40) || base.id, name: clean(p.name) || base.name,
    xp: Math.max(0, +p.xp || 0), turns: Math.max(0, +p.turns || 0),
    levelScore: Math.min(100, Math.max(0, +p.levelScore || 10)),
    facts: p.facts && typeof p.facts === "object" ? p.facts : {},
    tutorId: clean(p.tutorId, 20) || "yuki",
    voice: { voiceURI: clean(p.voice?.voiceURI, 200),
      rate: Math.min(1.3, Math.max(.6, +p.voice?.rate || .92)),
      pitch: Math.min(1.5, Math.max(.6, +p.voice?.pitch || 1.05)) },
    errors: Array.isArray(p.errors) ? p.errors.slice(-100) : [],
    messages: Array.isArray(p.messages) ? p.messages.slice(-300) : [] };
}
export function loadProfiles(storage) {
  try {
    const raw = JSON.parse(storage?.getItem(PROFILE_KEY) || "null");
    if (raw?.profiles?.length) {
      const profiles = raw.profiles.map(normalizeProfile);
      return { version: 1, profiles,
        activeId: profiles.some(p => p.id === raw.activeId) ? raw.activeId : profiles[0].id };
    }
  } catch {}
  const legacyXp = Math.max(0, +storage?.getItem?.("hanasoXp") || 0);
  const p = newProfile("Alumno"); p.xp = legacyXp;
  return { version: 1, profiles: [p], activeId: p.id };
}
export function saveProfiles(storage, doc) {
  const profiles = (doc.profiles || []).map(normalizeProfile);
  const out = { version: 1, profiles,
    activeId: profiles.some(p => p.id === doc.activeId) ? doc.activeId : profiles[0]?.id };
  try { storage?.setItem(PROFILE_KEY, JSON.stringify(out)); } catch {}
  return out;
}
export const activeProfile = doc =>
  doc.profiles.find(p => p.id === doc.activeId) || doc.profiles[0];
export function recordTurn(profile, user, reply, now = Date.now()) {
  profile.turns++; profile.updatedAt = now;
  profile.xp += Math.max(0, +reply?.xp || 0);
  if (Number.isFinite(reply?.levelScore)) profile.levelScore = reply.levelScore;
  profile.messages.push({ at: now, role: "user", text: clean(user, 1000) },
    { at: now, role: "tutor",
      text: clean([reply?.es_exact || reply?.es, reply?.explanation_es]
        .filter(Boolean).join(" "), 1000),
      ja: clean(reply?.ja, 500), kana: clean(reply?.kana, 500),
      es_exact: clean(reply?.es_exact || reply?.es, 500),
      explanation_es: clean(reply?.explanation_es, 1000),
      spoken_ja: clean(reply?.spoken_ja || reply?.ja, 500),
      correction_es: clean(reply?.correction_es, 500) || null });
  profile.messages = profile.messages.slice(-300);
  if (reply?.error) {
    const e = profile.errors.find(x => x.key === reply.error.key);
    if (e) Object.assign(e, reply.error, { count: (e.count || 1) + 1, lastAt: now });
    else profile.errors.push({ ...reply.error, count: 1, lastAt: now, mastered: 0 });
  }
  if (reply?.masteredError) {
    const e = profile.errors.find(x => x.key === reply.masteredError);
    if (e) { e.mastered = (e.mastered || 0) + 1; e.dueTurn = profile.turns + 8; }
  }
  return profile;
}
export const exportProfiles = doc => JSON.stringify(saveProfiles(null, doc), null, 2);
export function importProfiles(text) {
  const raw = JSON.parse(text);
  if (!Array.isArray(raw.profiles) || !raw.profiles.length) throw new Error("invalid profiles");
  return saveProfiles(null, raw);
}
