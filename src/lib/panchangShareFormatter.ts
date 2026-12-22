import { plainPanchangDay, plainShareLines } from './plainReading';
import { PanchangData, formatTimeShortHi } from './vedicPanchang';
import { AppLanguageMode } from './i18n';
import { calculateVedicGhatiClock } from './vedicGhatiClock';

/**
 * Builds a beautifully formatted plain-text bulletin of the daily Panchang,
 * optimized for sharing via WhatsApp, Telegram, SMS, email, or saving to notes.
 */
export function buildDailyPanchangShareText(
  panchang: PanchangData,
  nowMinutes: number,
  languageMode: AppLanguageMode = 'hi'
): string {
  const isEn = languageMode === 'en';
  const ghati = calculateVedicGhatiClock(panchang, nowMinutes);

  const tithiLimb = panchang.limbs.find((l) => l.key === 'tithi');
  const varaLimb = panchang.limbs.find((l) => l.key === 'vara');
  const nakLimb = panchang.limbs.find((l) => l.key === 'nakshatra');
  const yogaLimb = panchang.limbs.find((l) => l.key === 'yoga');
  const karanaLimb = panchang.limbs.find((l) => l.key === 'karana');

  const lines: string[] = [];

  if (isEn) {
    lines.push(`☀️ *SURYA VEDIC PANCHANG* ☀️`);
    lines.push(`📅 *Date:* ${panchang.date.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}`);
    lines.push(`📍 *Location:* ${panchang.city.nameEn} (Lat: ${panchang.city.lat.toFixed(2)}°, Lon: ${panchang.city.lon.toFixed(2)}°)`);
    lines.push(`🔱 *Samvat:* Vikram ${panchang.vikramSamvat} · Shaka ${panchang.shakaSamvat} · ${panchang.ayanaHi}`);
    lines.push(`🌿 *Month & Paksha:* ${panchang.purnimantaMonthHi} · ${panchang.pakshaHi}`);
    lines.push(``);
    lines.push(`✨ *PANCHANG PANCHA-ANGAS:*`);
    lines.push(`• *Tithi:* ${tithiLimb?.nameHi ?? ''} (${tithiLimb?.qualityLabelHi ?? ''})`);
    lines.push(`• *Vara (Day):* ${panchang.weekdayHi} (${varaLimb?.lordHi ?? ''})`);
    lines.push(`• *Nakshatra:* ${nakLimb?.nameHi ?? ''} (${nakLimb?.lordHi ?? ''})`);
    lines.push(`• *Yoga:* ${yogaLimb?.nameHi ?? ''} (${yogaLimb?.qualityLabelHi ?? ''})`);
    lines.push(`• *Karana:* ${karanaLimb?.nameHi ?? ''}`);
    lines.push(``);
    lines.push(`🌅 *SOLAR & LUNAR TIMINGS:*`);
    lines.push(`• Sunrise: ${formatTimeShortHi(panchang.sunriseMinutes)} | Sunset: ${formatTimeShortHi(panchang.sunsetMinutes)}`);
    lines.push(`• Solar Noon: ${formatTimeShortHi(panchang.solarNoonMinutes)}`);
    lines.push(`• Moon Sign: ${panchang.chandraRashiHi} | Sun Sign: ${panchang.suryaRashiHi}`);
    lines.push(`• Ishta Kaal: ${ghati.formattedIshtaEn}`);
    lines.push(`• Active Muhurat: #${ghati.activeMuhurat.index} ${ghati.activeMuhurat.nameEn} (${ghati.activeMuhurat.qualityLabelEn})`);
    lines.push(``);
    lines.push(`🌟 *SHUBH MUHURATS:*`);
    if (panchang.shubhMuhurats.length > 0) {
      panchang.shubhMuhurats.forEach((m) => {
        lines.push(`• ${m.nameHi}: ${formatTimeShortHi(m.startMinutes)} – ${formatTimeShortHi(m.endMinutes)}`);
      });
    } else {
      lines.push(`• Abhijit: Check midday window`);
    }
    lines.push(``);
    lines.push(`⚠️ *ASHUBH KAAL (TO DEFER):*`);
    if (panchang.ashubhKaals.length > 0) {
      panchang.ashubhKaals.forEach((k) => {
        lines.push(`• ${k.nameHi}: ${formatTimeShortHi(k.startMinutes)} – ${formatTimeShortHi(k.endMinutes)}`);
      });
    }
    lines.push(`• Disha Shool: ${panchang.dishaShoolHi} (Remedy: ${panchang.dishaShoolRemedyHi})`);
    lines.push(``);
    lines.push(...plainShareLines(plainPanchangDay(panchang), true), ``);
    lines.push(`🕉️ *Mantra:* ॐ सूर्याय नमः · Have a blessed and auspicious day!`);
    lines.push(`— Shared from AstroPI Surya Panchang`);
  } else {
    lines.push(`☀️ *सूर्य वैदिक पंचांग — दैनिक विवरण* ☀️`);
    lines.push(`📅 *दिनांक:* ${panchang.dateStrHi} (${panchang.weekdayHi})`);
    lines.push(`📍 *स्थान:* ${panchang.city.nameHi} (अक्षांश: ${panchang.city.lat.toFixed(2)}°, देशांतर: ${panchang.city.lon.toFixed(2)}°)`);
    lines.push(`🔱 *संवत:* विक्रम संवत ${panchang.vikramSamvat} · शक संवत ${panchang.shakaSamvat}`);
    lines.push(`🌿 *मास व पक्ष:* ${panchang.purnimantaMonthHi} मास · ${panchang.pakshaHi} · ${panchang.rituHi} ऋतु · ${panchang.ayanaHi}`);
    lines.push(``);
    lines.push(`✨ *पंचांग के पांच अंग:*`);
    lines.push(`• *तिथि:* ${tithiLimb?.nameHi ?? ''} (${tithiLimb?.qualityLabelHi ?? ''})`);
    lines.push(`• *वार:* ${panchang.weekdayHi} (स्वामी: ${varaLimb?.lordHi ?? ''})`);
    lines.push(`• *नक्षत्र:* ${nakLimb?.nameHi ?? ''} (स्वामी: ${nakLimb?.lordHi ?? ''})`);
    lines.push(`• *योग:* ${yogaLimb?.nameHi ?? ''} (${yogaLimb?.qualityLabelHi ?? ''})`);
    lines.push(`• *करण:* ${karanaLimb?.nameHi ?? ''}`);
    lines.push(``);
    lines.push(`🌅 *सूर्य व चंद्र संचरण:*`);
    lines.push(`• सूर्योदय: ${formatTimeShortHi(panchang.sunriseMinutes)} | सूर्यास्त: ${formatTimeShortHi(panchang.sunsetMinutes)}`);
    lines.push(`• मध्याह्न: ${formatTimeShortHi(panchang.solarNoonMinutes)}`);
    lines.push(`• चंद्र राशि: ${panchang.chandraRashiHi} | सूर्य राशि: ${panchang.suryaRashiHi}`);
    lines.push(`• इष्ट काल: ${ghati.formattedIshtaHi}`);
    lines.push(`• वर्तमान मुहूर्त: #${ghati.activeMuhurat.index} ${ghati.activeMuhurat.nameHi} (${ghati.activeMuhurat.qualityLabelHi})`);
    lines.push(``);
    lines.push(`🌟 *प्रमुख शुभ मुहूर्त:*`);
    if (panchang.shubhMuhurats.length > 0) {
      panchang.shubhMuhurats.forEach((m) => {
        lines.push(`• ${m.nameHi}: ${formatTimeShortHi(m.startMinutes)} – ${formatTimeShortHi(m.endMinutes)}`);
      });
    }
    lines.push(``);
    lines.push(`⚠️ *अशुभ काल (वर्जित समय):*`);
    if (panchang.ashubhKaals.length > 0) {
      panchang.ashubhKaals.forEach((k) => {
        lines.push(`• ${k.nameHi}: ${formatTimeShortHi(k.startMinutes)} – ${formatTimeShortHi(k.endMinutes)}`);
      });
    }
    lines.push(`• दिशा शूल: ${panchang.dishaShoolHi} दिशा (उपाय: ${panchang.dishaShoolRemedyHi})`);
    lines.push(``);
    lines.push(...plainShareLines(plainPanchangDay(panchang)), ``);
    lines.push(`🕉️ *दैनिक बीज मंत्र:* ॐ सूर्याय नमः · आपका दिन मंगलमय हो!`);
    lines.push(`— प्रेषित: AstroPI — सूर्य पंचांग`);
  }

  return lines.join('\n');
}
