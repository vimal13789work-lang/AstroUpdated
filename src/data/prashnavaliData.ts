import hanuman from './rules/hanumanJyotish.json';

export type PrashnaTone = 'ati-shubh' | 'shubh' | 'madhyam' | 'dhairya';

/**
 * हनुमज्ज्यौतिषम् (रणधीर बुक सेल्स), श्लोक 4-11: सवाल का चक्र चुनें, आँखें मूँदकर एक खाने पर उँगली रखें,
 * जिस नाम पर पड़े उसी का वचन उत्तर है। हर चक्र में दस नाम हैं।
 * मृत्यु, बीमारी, गर्भ, युद्ध, जेल और संतान वाले चक्र जान-बूझकर नहीं लिए गए।
 */
export type HanumanTone = Exclude<PrashnaTone, 'ati-shubh'> | 'unclear';
export interface HanumanCell { name: string; tone: HanumanTone; hi: string; en: string }
export interface HanumanQuestion { id: string; chakra: number; hi: string; en: string; cells: HanumanCell[] }

export const HANUMAN_QUESTIONS = hanuman.questions as HanumanQuestion[];
export const HANUMAN_SOURCE = hanuman.source;

export const HANUMAN_TONE_LABEL: Record<HanumanTone, readonly [string, string]> = {
  shubh: ['शुभ', 'Favourable'],
  madhyam: ['देर या मेहनत से', 'Late or with effort'],
  dhairya: ['अभी रुकें', 'Wait for now'],
  unclear: ['संस्करणों में मतभेद', 'Editions differ'],
};

const NAME_EN: Record<string, string> = {
  बालि: 'Bali', नल: 'Nala', नील: 'Neela', सुग्रीव: 'Sugriva', राम: 'Rama', विभीषण: 'Vibhishana', लक्ष्मण: 'Lakshmana', जाम्बवान: 'Jambavan',
  अंगद: 'Angada', हनुमान: 'Hanuman', साम्ब: 'Samba', कामदेव: 'Kamadeva', गरुड़: 'Garuda', महादेव: 'Mahadeva', कार्तिकेय: 'Kartikeya', गणेश: 'Ganesha',
  कृष्ण: 'Krishna', बलभद्र: 'Balabhadra', प्रद्युम्न: 'Pradyumna', अनिरुद्ध: 'Aniruddha', युधिष्ठिर: 'Yudhishthira', अहिवर: 'Ahivara', कर्ण: 'Karna',
  दुर्योधन: 'Duryodhana', दुःशासन: 'Duhshasana', भीष्म: 'Bhishma', अर्जुन: 'Arjuna', सहदेव: 'Sahadeva', नकुल: 'Nakula', भीम: 'Bhima', गोरख: 'Gorakha',
  अगस्त्य: 'Agastya', अंगिरा: 'Angira', नारद: 'Narada', सनक: 'Sanaka', सनन्दन: 'Sanandana', जनक: 'Janaka', दुर्वासा: 'Durvasa', वसिष्ठ: 'Vasishtha', मिथिला: 'Mithila',
};
export const hanumanNameEn = (name: string): string => NAME_EN[name] ?? name;

export const resolveHanumanPrashna = (questionId: string, cell: number): HanumanCell | undefined =>
  HANUMAN_QUESTIONS.find((q) => q.id === questionId)?.cells[cell];
