import type { UpcomingVedicEvent } from './vedicFestivals';
import type { CustomVratReminder } from './customVrats';
import {
  VIMSHOTTARI_PLANETS,
  type VimshottariResult,
} from './vimshottariDasha';
import type { AstroTransitionAlert } from './astroAlerts';

function escapeIcsText(text: string): string {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,');
}

function formatIcsDateOnly(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}${m}${d}`;
}

function formatIcsUtcStamp(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  const h = String(date.getUTCHours()).padStart(2, '0');
  const min = String(date.getUTCMinutes()).padStart(2, '0');
  const s = String(date.getUTCSeconds()).padStart(2, '0');
  return `${y}${m}${d}T${h}${min}${s}Z`;
}

function foldIcsLine(line: string): string {
  if (line.length <= 72) return line;
  const parts: string[] = [];
  let remaining = line;
  while (remaining.length > 72) {
    parts.push(remaining.slice(0, 72));
    remaining = ' ' + remaining.slice(72);
  }
  parts.push(remaining);
  return parts.join('\r\n');
}

export function buildFestivalsIcsContent(
  events: UpcomingVedicEvent[],
  cityNameHi: string
): string {
  const dtstamp = formatIcsUtcStamp(new Date());
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Surya Panchang//Vedic Festival Calendar//HI',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${escapeIcsText(`सूर्य पंचांग — पर्व व व्रत (${cityNameHi})`)}`,
  ];

  for (const ev of events) {
    const startDateStr = formatIcsDateOnly(ev.date);
    const nextDay = new Date(
      ev.date.getFullYear(),
      ev.date.getMonth(),
      ev.date.getDate() + 1
    );
    const endDateStr = formatIcsDateOnly(nextDay);
    const safeId = ev.id.replace(/[^a-zA-Z0-9_-]/g, '');

    const descriptionParts = [
      `${ev.categoryLabelHi} · ${ev.tithiFullHi}`,
      ev.deityHi && `आराध्य देव: ${ev.deityHi}`,
      `सूर्योदय (${cityNameHi}): ${ev.sunriseHi}`,
      ev.tithiEndHi ? `तिथि समाप्ति: ${ev.tithiEndHi}` : '',
      '',
      ev.descriptionHi,
      ev.observanceNoteHi && `विधि संकेत: ${ev.observanceNoteHi}`,
    ].filter(Boolean);

    lines.push(
      'BEGIN:VEVENT',
      `UID:surya-panchang-${safeId}-${startDateStr}@suryapanchang.local`,
      `DTSTAMP:${dtstamp}`,
      `DTSTART;VALUE=DATE:${startDateStr}`,
      `DTEND;VALUE=DATE:${endDateStr}`,
      foldIcsLine(`SUMMARY:${escapeIcsText(ev.titleHi)}`),
      foldIcsLine(`DESCRIPTION:${escapeIcsText(descriptionParts.join('\n'))}`),
      foldIcsLine(`LOCATION:${escapeIcsText(cityNameHi)}`),
      `CATEGORIES:${escapeIcsText(ev.categoryLabelHi)}`,
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      'TRIGGER:-PT3H',
      foldIcsLine(`DESCRIPTION:${escapeIcsText(`आगामी पर्व/व्रत स्मरण: ${ev.titleHi}`)}`),
      'END:VALARM',
      'END:VEVENT'
    );
  }

  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

export function buildCustomVratsIcsContent(
  vrats: CustomVratReminder[],
  cityNameHi: string
): string {
  const dtstamp = formatIcsUtcStamp(new Date());
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Surya Panchang//Custom Vrat Reminders//HI',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${escapeIcsText(`सूर्य पंचांग — व्यक्तिगत व्रत स्मरण (${cityNameHi})`)}`,
  ];

  for (const vrat of vrats) {
    const parts = vrat.dateStr.split('-').map(Number);
    if (parts.length !== 3 || !parts[0] || !parts[1] || !parts[2]) continue;
    const startDate = new Date(parts[0], parts[1] - 1, parts[2]);
    const nextDay = new Date(parts[0], parts[1] - 1, parts[2] + 1);
    const startStr = formatIcsDateOnly(startDate);
    const endStr = formatIcsDateOnly(nextDay);
    const safeId = vrat.id.replace(/[^a-zA-Z0-9_-]/g, '');
    const hours = Math.max(1, Math.min(72, vrat.reminderHoursBefore || 6));

    const desc = [
      vrat.deityOrCategory ? `आराध्य / श्रेणी: ${vrat.deityOrCategory}` : '',
      vrat.notes ? `संकल्प व टिप्पणी: ${vrat.notes}` : '',
      `स्थान: ${cityNameHi}`,
    ]
      .filter(Boolean)
      .join('\n');

    lines.push(
      'BEGIN:VEVENT',
      `UID:surya-custom-vrat-${safeId}-${startStr}@suryapanchang.local`,
      `DTSTAMP:${dtstamp}`,
      `DTSTART;VALUE=DATE:${startStr}`,
      `DTEND;VALUE=DATE:${endStr}`,
      ...(vrat.recurrence === 'monthly'
        ? ['RRULE:FREQ=MONTHLY;COUNT=12']
        : vrat.recurrence === 'yearly'
        ? ['RRULE:FREQ=YEARLY;COUNT=5']
        : []),
      foldIcsLine(`SUMMARY:${escapeIcsText(`व्रत / स्मरण: ${vrat.title}`)}`),
      foldIcsLine(`DESCRIPTION:${escapeIcsText(desc || 'सूर्य पंचांग व्यक्तिगत व्रत स्मरण')}`),
      foldIcsLine(`LOCATION:${escapeIcsText(cityNameHi)}`),
      'CATEGORIES:व्यक्तिगत व्रत',
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      `TRIGGER:-PT${hours}H`,
      foldIcsLine(`DESCRIPTION:${escapeIcsText(`व्रत स्मरण: ${vrat.title}`)}`),
      'END:VALARM',
      'END:VEVENT'
    );
  }

  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

export function buildDashaTransitionsIcsContent(
  dasha: VimshottariResult,
  profileName?: string
): string {
  const dtstamp = formatIcsUtcStamp(new Date());
  const nowMs = Date.now();
  const titleSuffix = profileName ? ` (${profileName})` : '';
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Surya Panchang//Vimshottari Dasha Calendar//HI',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${escapeIcsText(`विंशोत्तरी दशा परिवर्तन${titleSuffix}`)}`,
  ];

  // Export upcoming Mahadasha starts, Antardasha transitions (active + next Mahadasha), and active Pratyantardashas
  const activeMahaIndex = dasha.mahadashas.findIndex((m) => m.isActive);
  for (let mIdx = 0; mIdx < dasha.mahadashas.length; mIdx++) {
    const maha = dasha.mahadashas[mIdx];
    if (maha.startDate.getTime() >= nowMs - 86400000) {
      const startStr = formatIcsDateOnly(maha.startDate);
      const nextDay = new Date(
        maha.startDate.getFullYear(),
        maha.startDate.getMonth(),
        maha.startDate.getDate() + 1
      );
      lines.push(
        'BEGIN:VEVENT',
        `UID:surya-maha-${maha.planet.key}-${startStr}@suryapanchang.local`,
        `DTSTAMP:${dtstamp}`,
        `DTSTART;VALUE=DATE:${startStr}`,
        `DTEND;VALUE=DATE:${formatIcsDateOnly(nextDay)}`,
        foldIcsLine(
          `SUMMARY:${escapeIcsText(`${maha.planet.nameHi} महादशा आरंभ${titleSuffix}`)}`
        ),
        foldIcsLine(
          `DESCRIPTION:${escapeIcsText(
            `${maha.planet.nameHi} महादशा अवधि: ${maha.startStrHi} — ${maha.endStrHi}\n${maha.planet.mahadashaImpactHi}\nशांति मंत्र: ${maha.planet.mantraHi}`
          )}`
        ),
        'CATEGORIES:विंशोत्तरी महादशा',
        'BEGIN:VALARM',
        'ACTION:DISPLAY',
        'TRIGGER:-P3D',
        foldIcsLine(
          `DESCRIPTION:${escapeIcsText(`आगामी महादशा परिवर्तन: ${maha.planet.nameHi} महादशा`)}`
        ),
        'END:VALARM',
        'END:VEVENT'
      );
    }

    // Export upcoming Antardashas for active Mahadasha and immediate next Mahadasha
    if (maha.isActive || (activeMahaIndex >= 0 && mIdx === activeMahaIndex + 1)) {
      for (const antar of maha.antardashas) {
        if (antar.startDate.getTime() >= nowMs - 86400000) {
          const startStr = formatIcsDateOnly(antar.startDate);
          const nextDay = new Date(
            antar.startDate.getFullYear(),
            antar.startDate.getMonth(),
            antar.startDate.getDate() + 1
          );
          lines.push(
            'BEGIN:VEVENT',
            `UID:surya-antar-${maha.planet.key}-${antar.planet.key}-${startStr}@suryapanchang.local`,
            `DTSTAMP:${dtstamp}`,
            `DTSTART;VALUE=DATE:${startStr}`,
            `DTEND;VALUE=DATE:${formatIcsDateOnly(nextDay)}`,
            foldIcsLine(
              `SUMMARY:${escapeIcsText(
                `${maha.planet.nameHi}–${antar.planet.nameHi} अन्तर्दशा आरंभ${titleSuffix}`
              )}`
            ),
            foldIcsLine(
              `DESCRIPTION:${escapeIcsText(
                `अवधि: ${antar.startStrHi} — ${antar.endStrHi}\n${antar.planet.antardashaNuanceHi}\nसाधना उपाय: ${antar.planet.sadhanaUpayaHi}\nमंत्र: ${antar.planet.mantraHi}`
              )}`
            ),
            'CATEGORIES:विंशोत्तरी अन्तर्दशा',
            'BEGIN:VALARM',
            'ACTION:DISPLAY',
            'TRIGGER:-P2D',
            foldIcsLine(
              `DESCRIPTION:${escapeIcsText(`आगामी अन्तर्दशा: ${maha.planet.nameHi} में ${antar.planet.nameHi}`)}`
            ),
            'END:VALARM',
            'END:VEVENT'
          );
        }

        // Export upcoming Pratyantardasha transitions within the currently active Antardasha
        if (maha.isActive && antar.isActive) {
          const aStart = antar.startDate.getTime();
          const aEnd = antar.endDate.getTime();
          const aSpan = Math.max(1, aEnd - aStart);
          const antarLordIdx = VIMSHOTTARI_PLANETS.findIndex(
            (p) => p.key === antar.planet.key
          );
          const baseIdx = antarLordIdx >= 0 ? antarLordIdx : 0;
          let cursor = aStart;
          for (let k = 0; k < 9; k++) {
            const pPlanet = VIMSHOTTARI_PLANETS[(baseIdx + k) % 9];
            const pDur = (aSpan * pPlanet.years) / 120;
            const pStart = cursor;
            cursor += pDur;
            if (pStart < nowMs - 86400000) continue;
            const pDate = new Date(pStart);
            const pNext = new Date(
              pDate.getFullYear(),
              pDate.getMonth(),
              pDate.getDate() + 1
            );
            const pStartStr = formatIcsDateOnly(pDate);
            lines.push(
              'BEGIN:VEVENT',
              `UID:surya-praty-${maha.planet.key}-${antar.planet.key}-${pPlanet.key}-${pStartStr}@suryapanchang.local`,
              `DTSTAMP:${dtstamp}`,
              `DTSTART;VALUE=DATE:${pStartStr}`,
              `DTEND;VALUE=DATE:${formatIcsDateOnly(pNext)}`,
              foldIcsLine(
                `SUMMARY:${escapeIcsText(
                  `${maha.planet.nameHi}/${antar.planet.nameHi}/${pPlanet.nameHi} प्रत्यन्तर्दशा${titleSuffix}`
                )}`
              ),
              foldIcsLine(
                `DESCRIPTION:${escapeIcsText(
                  `${maha.planet.nameHi} महादशा व ${antar.planet.nameHi} अन्तर्दशा में ${pPlanet.nameHi} प्रत्यन्तर्दशा आरंभ।\nसाधना उपाय: ${pPlanet.sadhanaUpayaHi}\nमंत्र: ${pPlanet.mantraHi}`
                )}`
              ),
              'CATEGORIES:विंशोत्तरी प्रत्यन्तर्दशा',
              'BEGIN:VALARM',
              'ACTION:DISPLAY',
              'TRIGGER:-P1D',
              foldIcsLine(
                `DESCRIPTION:${escapeIcsText(`आगामी प्रत्यन्तर्दशा: ${pPlanet.nameHi}`)}`
              ),
              'END:VALARM',
              'END:VEVENT'
            );
          }
        }
      }
    }
  }

  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

export interface GocharIcsShiftItem {
  planetKey: string;
  planetNameHi: string;
  fromRashiHi: string;
  toRashiHi: string;
  estimatedDate: Date;
  houseDomainHi: string;
  impactHi: string;
}

export function buildGocharTransitionsIcsContent(
  shifts: GocharIcsShiftItem[],
  profileName?: string
): string {
  const dtstamp = formatIcsUtcStamp(new Date());
  const titleSuffix = profileName ? ` (${profileName})` : '';
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Surya Panchang//Gochar Transit Calendar//HI',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${escapeIcsText(`ग्रह गोचर राशि परिवर्तन${titleSuffix}`)}`,
  ];

  for (const shift of shifts) {
    const startStr = formatIcsDateOnly(shift.estimatedDate);
    const nextDay = new Date(
      shift.estimatedDate.getFullYear(),
      shift.estimatedDate.getMonth(),
      shift.estimatedDate.getDate() + 1
    );
    lines.push(
      'BEGIN:VEVENT',
      `UID:surya-gochar-${shift.planetKey}-${startStr}@suryapanchang.local`,
      `DTSTAMP:${dtstamp}`,
      `DTSTART;VALUE=DATE:${startStr}`,
      `DTEND;VALUE=DATE:${formatIcsDateOnly(nextDay)}`,
      foldIcsLine(
        `SUMMARY:${escapeIcsText(
          `${shift.planetNameHi} गोचर: ${shift.toRashiHi} राशि प्रवेश${titleSuffix}`
        )}`
      ),
      foldIcsLine(
        `DESCRIPTION:${escapeIcsText(
          `${shift.planetNameHi} का ${shift.fromRashiHi} से ${shift.toRashiHi} राशि में संभावित प्रवेश।\nसक्रिय क्षेत्र: ${shift.houseDomainHi}\nप्रभाव संकेत: ${shift.impactHi}`
        )}`
      ),
      'CATEGORIES:ग्रह गोचर',
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      'TRIGGER:-P1D',
      foldIcsLine(
        `DESCRIPTION:${escapeIcsText(`${shift.planetNameHi} का ${shift.toRashiHi} राशि में गोचर परिवर्तन`)}`
      ),
      'END:VALARM',
      'END:VEVENT'
    );
  }

  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

export function buildAstroAlertsIcsContent(
  alerts: AstroTransitionAlert[],
  profileName?: string
): string {
  const dtstamp = formatIcsUtcStamp(new Date());
  const titleSuffix = profileName ? ` (${profileName})` : '';
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Surya Panchang//Gochar and Dasha Transitions//HI',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${escapeIcsText(`गोचर एवं विंशोत्तरी दशा परिवर्तन${titleSuffix}`)}`,
  ];

  for (const alert of alerts) {
    const startStr = formatIcsDateOnly(alert.eventDate);
    const nextDay = new Date(
      alert.eventDate.getFullYear(),
      alert.eventDate.getMonth(),
      alert.eventDate.getDate() + 1
    );
    const safeId = alert.id.replace(/[^a-zA-Z0-9_-]/g, '');
    const categoryLabel =
      alert.kind === 'gochar' ? 'ग्रह गोचर परिवर्तन' : 'विंशोत्तरी दशा परिवर्तन';

    const descParts = [
      `${alert.subtitleHi} · ${alert.toneLabelHi}`,
      alert.specialMilestoneHi ? `विशेष योग: ${alert.specialMilestoneHi}` : '',
      alert.summaryHi,
      `मार्गदर्शन: ${alert.guidanceHi}`,
    ].filter(Boolean);

    lines.push(
      'BEGIN:VEVENT',
      `UID:surya-astro-${safeId}-${startStr}@suryapanchang.local`,
      `DTSTAMP:${dtstamp}`,
      `DTSTART;VALUE=DATE:${startStr}`,
      `DTEND;VALUE=DATE:${formatIcsDateOnly(nextDay)}`,
      foldIcsLine(`SUMMARY:${escapeIcsText(`${alert.titleHi}${titleSuffix}`)}`),
      foldIcsLine(`DESCRIPTION:${escapeIcsText(descParts.join('\n'))}`),
      `CATEGORIES:${escapeIcsText(categoryLabel)}`,
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      'TRIGGER:-P1D',
      foldIcsLine(`DESCRIPTION:${escapeIcsText(`आगामी परिवर्तन: ${alert.titleHi}`)}`),
      'END:VALARM',
      'END:VEVENT'
    );
  }

  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

export function buildMuhuratEntriesIcsContent(
  entries: {
    id: string;
    date: Date;
    categoryLabelHi: string;
    tithiNameHi: string;
    nakshatraNameHi: string;
    yogaNameHi: string;
    specialYogaHi?: string | null;
    primaryWindowLabelHi: string;
    primaryWindowRangeHi: string;
    secondaryWindowLabelHi?: string | null;
    secondaryWindowRangeHi?: string | null;
    rahuKaalRangeHi: string;
    summaryHi: string;
  }[],
  cityNameHi: string,
  calendarTitle = 'सूर्य पंचांग — शुभ मुहूर्त कैलेंडर'
): string {
  const dtstamp = formatIcsUtcStamp(new Date());
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//AstroPI Surya Panchang//Muhurat Calendar//HI',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${escapeIcsText(`${calendarTitle} (${cityNameHi})`)}`,
  ];

  for (const entry of entries) {
    const startStr = formatIcsDateOnly(entry.date);
    const nextDay = new Date(
      entry.date.getFullYear(),
      entry.date.getMonth(),
      entry.date.getDate() + 1
    );
    const safeId = entry.id.replace(/[^a-zA-Z0-9_-]/g, '');

    const descParts = [
      `${entry.categoryLabelHi} · ${entry.tithiNameHi} · ${entry.nakshatraNameHi} नक्षत्र · ${entry.yogaNameHi} योग`,
      entry.specialYogaHi ? `विशेष योग: ${entry.specialYogaHi}` : '',
      `मुख्य शुभ समय (${cityNameHi}): ${entry.primaryWindowLabelHi} (${entry.primaryWindowRangeHi})`,
      entry.secondaryWindowLabelHi && entry.secondaryWindowRangeHi
        ? `वैकल्पिक शुभ समय: ${entry.secondaryWindowLabelHi} (${entry.secondaryWindowRangeHi})`
        : '',
      `राहुकाल (वर्ज्य): ${entry.rahuKaalRangeHi}`,
      '',
      entry.summaryHi,
    ].filter(Boolean);

    lines.push(
      'BEGIN:VEVENT',
      `UID:astropi-muhurat-${safeId}-${startStr}@suryapanchang.local`,
      `DTSTAMP:${dtstamp}`,
      `DTSTART;VALUE=DATE:${startStr}`,
      `DTEND;VALUE=DATE:${formatIcsDateOnly(nextDay)}`,
      foldIcsLine(`SUMMARY:${escapeIcsText(`${entry.categoryLabelHi} — ${entry.nakshatraNameHi}`)}`),
      foldIcsLine(`DESCRIPTION:${escapeIcsText(descParts.join('\n'))}`),
      foldIcsLine(`LOCATION:${escapeIcsText(cityNameHi)}`),
      `CATEGORIES:${escapeIcsText(entry.categoryLabelHi)}`,
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      'TRIGGER:-P1D',
      foldIcsLine(`DESCRIPTION:${escapeIcsText(`आगामी शुभ मुहूर्त: ${entry.categoryLabelHi}`)}`),
      'END:VALARM',
      'END:VEVENT'
    );
  }

  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

export function buildDayMuhuratsIcsContent(
  date: Date,
  cityNameHi: string,
  windows: {
    id: string;
    nameHi: string;
    subtitleHi: string;
    startMinutes: number;
    endMinutes: number;
    descriptionHi: string;
  }[]
): string {
  const dtstamp = formatIcsUtcStamp(new Date());
  const y = date.getFullYear();
  const m = date.getMonth();
  const d = date.getDate();

  const formatLocalDateTime = (minsFromMidnight: number): string => {
    const dt = new Date(y, m, d, 0, Math.round(minsFromMidnight), 0);
    const yy = dt.getFullYear();
    const mm = String(dt.getMonth() + 1).padStart(2, '0');
    const dd = String(dt.getDate()).padStart(2, '0');
    const hh = String(dt.getHours()).padStart(2, '0');
    const mi = String(dt.getMinutes()).padStart(2, '0');
    return `${yy}${mm}${dd}T${hh}${mi}00`;
  };

  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//AstroPI Surya Panchang//Daily Muhurat Windows//HI',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${escapeIcsText(`शुभ मुहूर्त — ${cityNameHi}`)}`,
  ];

  for (const w of windows) {
    const safeId = w.id.replace(/[^a-zA-Z0-9_-]/g, '');
    const startStr = formatLocalDateTime(w.startMinutes);
    const endStr = formatLocalDateTime(w.endMinutes);
    lines.push(
      'BEGIN:VEVENT',
      `UID:astropi-win-${safeId}-${startStr}@suryapanchang.local`,
      `DTSTAMP:${dtstamp}`,
      `DTSTART:${startStr}`,
      `DTEND:${endStr}`,
      foldIcsLine(`SUMMARY:${escapeIcsText(`${w.nameHi} (${cityNameHi})`)}`),
      foldIcsLine(`DESCRIPTION:${escapeIcsText(`${w.subtitleHi}\n${w.descriptionHi}`)}`),
      foldIcsLine(`LOCATION:${escapeIcsText(cityNameHi)}`),
      'CATEGORIES:शुभ मुहूर्त',
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      'TRIGGER:-PT15M',
      foldIcsLine(`DESCRIPTION:${escapeIcsText(`15 मिनट में आरंभ: ${w.nameHi}`)}`),
      'END:VALARM',
      'END:VEVENT'
    );
  }

  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

export function downloadIcsFile(icsContent: string, filename: string): void {
  const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename.endsWith('.ics') ? filename : `${filename}.ics`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}
