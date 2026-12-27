/** फ़ोन की अपनी आवाज़ से पढ़ना; इंटरनेट पर कुछ नहीं जाता */
export const canSpeak = typeof window !== 'undefined' && 'speechSynthesis' in window;
export function hush(): void { if (canSpeak) window.speechSynthesis.cancel(); }
/** हिन्दी आवाज़ न हो तो false */
export function speak(text: string, isEn: boolean): boolean {
  if (!canSpeak) return false;
  hush();
  const voices = window.speechSynthesis.getVoices();
  const lang = isEn ? 'en' : 'hi';
  const voice = voices.find((v) => v.lang.toLowerCase().replace('_', '-').startsWith(`${lang}-in`)) ?? voices.find((v) => v.lang.toLowerCase().startsWith(lang));
  if (voices.length && !voice) return false;
  const u = new SpeechSynthesisUtterance(text);
  if (voice) u.voice = voice;
  u.lang = isEn ? 'en-IN' : 'hi-IN';
  window.speechSynthesis.speak(u);
  return true;
}
