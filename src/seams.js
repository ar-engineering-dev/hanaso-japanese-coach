// Swappable seams. Browser fallbacks today; native bridges on Android.
// SpeechInput  -> Vosk ES/JA offline (Apache-2.0) natively; in browser
//                 Web Speech (auto ja/es + n-best) or an optional local
//                 Whisper endpoint. See src/speech.js + docs/speech.md.
// SpeechOutput -> Kokoro-82M via sherpa-onnx (Apache-2.0)
// CoachModel   -> Qwen3 via llama.cpp, curriculum-constrained JSON
// Avatar       -> TalkingHead (MIT) WebView + CC0 avatar + kana visemes
export { webSpeechInput, transcribeAudio, recordAudio, translateText,
  loadSpeechConfig, saveSpeechConfig, rankJapaneseVoices,
  pickJapaneseVoice, naturalJapaneseSpeech, speechChunks } from "./speech.js?v=20270101-live14";
export function webSpeechOutput() {
  return { speak: (text, lang = "ja-JP") => {
    const u = new SpeechSynthesisUtterance(text); u.lang = lang;
    speechSynthesis.speak(u);
  }};
}
export const NATIVE_SEAMS = {
  stt: "vosk", tts: "kokoro-sherpa-onnx", llm: "qwen3-llama.cpp",
  avatar: "talkinghead-webview",
};
