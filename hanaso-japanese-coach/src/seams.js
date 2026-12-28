// Swappable seams. Browser fallbacks today; native bridges on Android.
// SpeechInput  -> Vosk ES/JA offline (Apache-2.0)
// SpeechOutput -> Kokoro-82M via sherpa-onnx (Apache-2.0)
// CoachModel   -> Qwen3 via llama.cpp, curriculum-constrained JSON
// Avatar       -> TalkingHead (MIT) WebView + CC0 avatar + kana visemes
export function webSpeechInput(lang="es-ES") {
  const R = globalThis.SpeechRecognition || globalThis.webkitSpeechRecognition;
  if (!R) return null;
  return { listen: () => new Promise((res, rej) => {
    const r = new R(); r.lang = lang; r.interimResults = false;
    r.onresult = e => res(e.results[0][0].transcript);
    r.onerror = rej; r.start();
  })};
}
export function webSpeechOutput() {
  return { speak: (text, lang="ja-JP") => {
    const u = new SpeechSynthesisUtterance(text); u.lang = lang;
    speechSynthesis.speak(u);
  }};
}
export const NATIVE_SEAMS = {
  stt: "vosk", tts: "kokoro-sherpa-onnx", llm: "qwen3-llama.cpp",
  avatar: "talkinghead-webview",
};
