export type AvatarMode = 'generated' | 'emblem' | 'custom-image';

export type AvatarPaletteId =
  | 'vermilion'
  | 'emerald'
  | 'saffron'
  | 'indigo'
  | 'terracotta'
  | 'obsidian';

export type AvatarEmblemId =
  | 'lotus'
  | 'surya'
  | 'chandra'
  | 'mandala'
  | 'nakshatra'
  | 'kalash'
  | 'diya'
  | 'crest';

export interface PartnerAvatarConfig {
  mode: AvatarMode;
  paletteId: AvatarPaletteId;
  emblemId?: AvatarEmblemId;
  seed?: number;
  imageDataUrl?: string;
}

export interface AvatarPaletteDefinition {
  id: AvatarPaletteId;
  labelHi: string;
  bgHex: string;
  ringHex: string;
  accentHex: string;
  inkHex: string;
  badgeBgHex: string;
}

export const AVATAR_PALETTES: AvatarPaletteDefinition[] = [
  {
    id: 'vermilion',
    labelHi: 'सिंदूरी',
    bgHex: '#FCF1ED',
    ringHex: '#E9C4B9',
    accentHex: '#B83B1D',
    inkHex: '#8E2810',
    badgeBgHex: '#B83B1D',
  },
  {
    id: 'emerald',
    labelHi: 'हरित',
    bgHex: '#EDF6F1',
    ringHex: '#BBDAC9',
    accentHex: '#1B6B46',
    inkHex: '#124D32',
    badgeBgHex: '#1B6B46',
  },
  {
    id: 'saffron',
    labelHi: 'स्वर्ण केसर',
    bgHex: '#FBF5E8',
    ringHex: '#E5CFA3',
    accentHex: '#8A5A12',
    inkHex: '#69430A',
    badgeBgHex: '#8A5A12',
  },
  {
    id: 'indigo',
    labelHi: 'नील',
    bgHex: '#EEF3F9',
    ringHex: '#C2D1E5',
    accentHex: '#2B4C7E',
    inkHex: '#1D3559',
    badgeBgHex: '#2B4C7E',
  },
  {
    id: 'terracotta',
    labelHi: 'गेरुआ',
    bgHex: '#F8EFEA',
    ringHex: '#DFC5B8',
    accentHex: '#9A4626',
    inkHex: '#723118',
    badgeBgHex: '#9A4626',
  },
  {
    id: 'obsidian',
    labelHi: 'स्याही',
    bgHex: '#F3EFE7',
    ringHex: '#D5CCBD',
    accentHex: '#1C1814',
    inkHex: '#1C1814',
    badgeBgHex: '#1C1814',
  },
];

export interface AvatarEmblemDefinition {
  id: AvatarEmblemId;
  labelHi: string;
  subtitleHi: string;
}

export const AVATAR_EMBLEMS: AvatarEmblemDefinition[] = [
  { id: 'lotus', labelHi: 'कमल', subtitleHi: 'सौम्य एवं शुभ' },
  { id: 'surya', labelHi: 'सूर्य', subtitleHi: 'तेज एवं नेतृत्व' },
  { id: 'chandra', labelHi: 'चन्द्र', subtitleHi: 'मन एवं शांति' },
  { id: 'mandala', labelHi: 'मण्डल', subtitleHi: 'संतुलन एवं सद्भाव' },
  { id: 'nakshatra', labelHi: 'नक्षत्र', subtitleHi: 'दिशा एवं भाग्य' },
  { id: 'kalash', labelHi: 'कलश', subtitleHi: 'समृद्धि एवं मंगल' },
  { id: 'diya', labelHi: 'दीपक', subtitleHi: 'ज्ञान एवं प्रकाश' },
  { id: 'crest', labelHi: 'मुकुट', subtitleHi: 'व्यापार एवं प्रतिष्ठा' },
];

export function getPaletteById(
  paletteId?: AvatarPaletteId
): AvatarPaletteDefinition {
  return (
    AVATAR_PALETTES.find((p) => p.id === paletteId) ?? AVATAR_PALETTES[0]
  );
}

/**
 * Splits a string into user-perceived grapheme clusters so Devanagari aksharas
 * (consonant + matra / halant conjuncts) are never broken in half.
 */
function splitGraphemes(text: string): string[] {
  const cleaned = text.trim();
  if (!cleaned) return [];
  try {
    const SegmenterCtor = (
      Intl as unknown as {
        Segmenter?: new (
          locale: string,
          opts: { granularity: 'grapheme' }
        ) => { segment: (input: string) => Iterable<{ segment: string }> };
      }
    ).Segmenter;
    if (SegmenterCtor) {
      const seg = new SegmenterCtor('hi-IN', { granularity: 'grapheme' });
      return Array.from(seg.segment(cleaned), (s) => s.segment);
    }
  } catch {
    // Fallback below
  }
  return Array.from(cleaned);
}

export function getPartnerInitials(name: string): string {
  const words = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return 'स';
  if (words.length === 1) {
    const clusters = splitGraphemes(words[0]);
    return clusters.slice(0, 2).join('').toUpperCase();
  }
  const first = splitGraphemes(words[0])[0] ?? '';
  const last = splitGraphemes(words[words.length - 1])[0] ?? '';
  return `${first}${last}`.toUpperCase();
}

export function hashString(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return Math.abs(hash);
}

export function createDefaultAvatarForName(
  name: string,
  salt = 0
): PartnerAvatarConfig {
  const h = hashString(`${name.trim().toLowerCase()}|${salt}`);
  const palette = AVATAR_PALETTES[h % AVATAR_PALETTES.length];
  return {
    mode: 'generated',
    paletteId: palette.id,
    seed: (h % 997) + 1,
  };
}

export function generateRandomAvatarConfig(
  prev?: PartnerAvatarConfig
): PartnerAvatarConfig {
  const nextSeed = Math.floor(Math.random() * 8999) + 1000;
  const availablePalettes = AVATAR_PALETTES.filter(
    (p) => p.id !== prev?.paletteId
  );
  const pickedPalette =
    availablePalettes[nextSeed % availablePalettes.length] ??
    AVATAR_PALETTES[0];

  // Alternate cleanly between procedural geometric mandala & curated Vedic emblem
  const useEmblem = nextSeed % 3 === 0;
  if (useEmblem) {
    const pickedEmblem =
      AVATAR_EMBLEMS[nextSeed % AVATAR_EMBLEMS.length] ?? AVATAR_EMBLEMS[0];
    return {
      mode: 'emblem',
      paletteId: pickedPalette.id,
      emblemId: pickedEmblem.id,
      seed: nextSeed,
    };
  }

  return {
    mode: 'generated',
    paletteId: pickedPalette.id,
    seed: nextSeed,
  };
}

export function isValidAvatarConfig(
  value: unknown
): value is PartnerAvatarConfig {
  if (!value || typeof value !== 'object') return false;
  const obj = value as Partial<PartnerAvatarConfig>;
  const validModes: AvatarMode[] = ['generated', 'emblem', 'custom-image'];
  const validPalettes = AVATAR_PALETTES.map((p) => p.id);
  if (!obj.mode || !validModes.includes(obj.mode)) return false;
  if (!obj.paletteId || !validPalettes.includes(obj.paletteId)) return false;
  if (obj.mode === 'custom-image') {
    return (
      typeof obj.imageDataUrl === 'string' &&
      obj.imageDataUrl.startsWith('data:image/')
    );
  }
  return true;
}

/**
 * Center-crops and compresses an uploaded image file to a 160x160 JPEG data URL
 * so it remains lightweight and safely persists in localStorage.
 */
export function compressImageFileToAvatarDataUrl(
  file: File,
  targetSize = 160
): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('कृपया केवल मान्य चित्र फ़ाइल (JPG, PNG, WebP) चुनें।'));
      return;
    }
    if (file.size > 6 * 1024 * 1024) {
      reject(new Error('चित्र का आकार ६ MB से कम होना चाहिए।'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => {
      reject(new Error('चित्र पढ़ने में त्रुटि हुई। कृपया पुनः प्रयास करें।'));
    };
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (!result) {
        reject(new Error('चित्र लोड नहीं हो सका।'));
        return;
      }
      const img = new Image();
      img.onerror = () => {
        reject(new Error('यह चित्र प्रारूप समर्थित नहीं है।'));
      };
      img.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          canvas.width = targetSize;
          canvas.height = targetSize;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            reject(new Error('ब्राउज़र कैनवास उपलब्ध नहीं है।'));
            return;
          }

          if (!img.width || !img.height) {
            reject(new Error('अमान्य चित्र आयाम। कृपया दूसरा चित्र चुनें।'));
            return;
          }
          const minSide = Math.min(img.width, img.height);
          const sx = (img.width - minSide) / 2;
          const sy = (img.height - minSide) / 2;

          ctx.fillStyle = '#FAF8F4';
          ctx.fillRect(0, 0, targetSize, targetSize);
          ctx.drawImage(
            img,
            sx,
            sy,
            minSide,
            minSide,
            0,
            0,
            targetSize,
            targetSize
          );

          const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
          resolve(dataUrl);
        } catch {
          reject(new Error('चित्र संपीड़ित करने में त्रुटि हुई।'));
        }
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
  });
}
