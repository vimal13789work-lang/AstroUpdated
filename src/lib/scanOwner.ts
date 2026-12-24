/** फ़ोटो स्कैन किस व्यक्ति का है। सिर्फ़ इसी डिवाइस पर रहता है। */
export const BODY_SCANS_CHANGED_EVENT = 'astropi-body-scans-changed';

const ACTIVE_KEY = 'surya_panchang_active_family_id_v1';
const FAMILY_KEY = 'surya_panchang_family_profiles_v1';

export function readActiveProfileId(): string {
  try {
    return localStorage.getItem(ACTIVE_KEY) || 'profile-self';
  } catch {
    return 'profile-self';
  }
}

/** पहले सेव हुए स्कैन पर नाम नहीं था; वे ‘स्वयं’ वाली पहली प्रोफ़ाइल के माने जाते हैं। */
function legacyOwner(): string {
  try {
    const list = JSON.parse(localStorage.getItem(FAMILY_KEY) || '[]') as { id: string; relationHi?: string }[];
    return (list.find((p) => p.relationHi === 'स्वयं') ?? list[0])?.id ?? 'profile-self';
  } catch {
    return 'profile-self';
  }
}

export function ownedBy<T extends { profileId?: string }>(list: T[], profileId: string): T[] {
  const legacy = legacyOwner();
  return list.filter((x) => (x.profileId ?? legacy) === profileId);
}

/** नया स्कैन जोड़ें; हर व्यक्ति के `max` सबसे नए स्कैन रखें। */
export function addOwned<T extends { id: string; profileId?: string }>(all: T[], entry: T, max: number): T[] {
  const legacy = legacyOwner();
  const counts = new Map<string, number>();
  return [entry, ...all.filter((x) => x.id !== entry.id)].filter((x) => {
    const owner = x.profileId ?? legacy;
    const n = (counts.get(owner) ?? 0) + 1;
    counts.set(owner, n);
    return n <= max;
  });
}

export function announceScansChanged(): void {
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(BODY_SCANS_CHANGED_EVENT));
}

/** फ़ोटो की पहचान, ताकि वही फ़ोटो दोबारा देने पर दो न गिनी जाए */
export function photoId(img: { src: string }): string {
  let h = 5381;
  const { src } = img;
  for (let i = 0; i < src.length; i++) h = ((h * 33) ^ src.charCodeAt(i)) >>> 0;
  return `${h.toString(36)}${src.length.toString(36)}`;
}

/** नई फ़ोटो पहले; वही फ़ोटो दोबारा हो तो नई वाली पढ़ाई रहे */
export function uniqueSamples<T extends { id: string }>(samples: T[], max: number): T[] {
  return samples.filter((s, i) => samples.findIndex((x) => x.id === s.id) === i).slice(0, max);
}
