import type { CityLocation } from '../data/indianCities';
import { calculateHighPrecisionSunTimes } from './highPrecisionEphemeris';
import { cityAtLocal } from './cityTime';
import { calculateVedicKundali, type KundaliData } from './vedicKundali';

/**
 * "आज का आकाश" पूरी ऐप में एक ही पल का: उस शहर का सूर्योदय (पंचांग वाला ही पल)।
 * पहले पंचांग सूर्योदय से और गोचर दोपहर 12 बजे से चलता था, इसलिए करीब हर चौथे दिन
 * चन्द्र का नक्षत्र, ताराबल और चन्द्रबल दो जगह अलग आते थे।
 */
export function daySkyKundali(date: Date, city: CityLocation, name = 'वर्तमान गोचर'): KundaliData {
  const y = date.getFullYear();
  const m = date.getMonth() + 1;
  const d = date.getDate();
  const local = cityAtLocal(city, y, m, d);
  const total = Math.round(calculateHighPrecisionSunTimes(y, m, d, local.lat, local.lon, local.tzOffset).sunriseMin * 60);
  const p2 = (n: number) => String(n).padStart(2, '0');
  return calculateVedicKundali({
    name,
    birthDateStr: `${y}-${p2(m)}-${p2(d)}`,
    birthTimeStr: `${p2(Math.floor(total / 3600))}:${p2(Math.floor(total / 60) % 60)}:${p2(total % 60)}`,
    city,
    referenceDate: date,
  });
}
