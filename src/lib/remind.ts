import { downloadIcsFile } from './icsExporter';
import type { Span } from './simpleDay';

/** फ़ोन के कैलेंडर में याद: 10 मिनट पहले घंटी */
export function remind(date: Date, span: Span, title: string): void {
  const at = (min: number) => {
    const d = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, min);
    return d.toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  };
  downloadIcsFile(
    ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//AstroPI//Good time//EN', 'BEGIN:VEVENT', `UID:good-${at(span.start)}@astropi`, `DTSTAMP:${at(span.start)}`, `DTSTART:${at(span.start)}`, `DTEND:${at(span.end)}`, `SUMMARY:${title}`, 'BEGIN:VALARM', 'TRIGGER:-PT10M', 'ACTION:DISPLAY', `DESCRIPTION:${title}`, 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n'),
    'achha-samay.ics',
  );
}
