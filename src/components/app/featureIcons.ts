/** featureMap.ts के हर पन्ने का एक निशान; जो यहाँ न हो उसे Circle मिलता है */
import {
  Activity, Baby, Bird, BookOpen, BookText, CalendarClock, CalendarDays, CalendarHeart, CalendarRange, CalendarSearch, ChartPie, Circle, CircleDot, Clock,
  Compass, Cat, Dices, Eclipse, FileText, Flag, Flame, Gauge, Gem, Telescope, GraduationCap, Grid3x3, Hand, HandHeart, Hash, Heart, HeartHandshake, House, KeyRound,
  LayoutDashboard, ListTree, MessageCircleQuestion, Moon, MoonStar, Music, NotebookPen, Orbit, Palette, Repeat, ScanFace, ScrollText, Settings, Share2, Sparkles, Star,
  Sun, Sunrise, Table, Target, ThumbsUp, Timer, TrendingUp, User, Users, UtensilsCrossed, Wind, CloudUpload, Bell, Brain, GitCompare, WalletCards, Scale,
  GalleryHorizontalEnd, AlarmClockCheck, Link2, BellRing, LibraryBig,
  type LucideIcon,
} from 'lucide-react';

const ICONS: Record<string, LucideIcon> = {
  panchang: CalendarDays, 'n-year': GalleryHorizontalEnd, 'n-work': AlarmClockCheck, 'n-match': Link2, 'n-family': Users, 'n-alerts': BellRing,
  'p-summary': Sun, 'p-muhurat': Clock, 'p-table': Table, 'p-pakshi': Bird, 'p-calendar': CalendarDays, 'p-muhurat-cal': CalendarRange, 'p-personal': CalendarHeart, 'p-parana': UtensilsCrossed, 'p-compare': GitCompare,
  'p-grahan': Eclipse, 'p-gochar': Orbit, 'mn-moon': Moon, 'a-time': AlarmClockCheck, 'a-ask': MessageCircleQuestion, 'a-panchang': CalendarDays, 'a-sadhana': Flame,
  'k-overview': FileText, 'k-charts': Grid3x3, 'k-yogas': Scale, 'k-lalkitab': BookText, 'k-family': Users, 'k-dasha-now': Target, 'k-gochar': Orbit, 'k-dasha-cal': CalendarClock, 'k-dasha-tree': ListTree, 'k-varsha': Repeat,
  'k-timing': Timer, 'k-life': TrendingUp, 'k-dasha-mind': Brain, 'k-milan': HeartHandshake, 'k-names': Baby, 'k-gems': Gem, 'k-qa': MessageCircleQuestion, 'k-learn': GraduationCap, 'k-rashi': User, 'k-rectify': CalendarSearch,
  'v-kundali': ChartPie, 'v-lalkitab': BookText, 'v-kp': KeyRound, 'v-nadi': Activity, 'v-pakshi': Bird, 'v-ank': Hash, 'v-vastu': Compass, 'v-hand': Hand, 'v-thumb': ThumbsUp, 'v-face': ScanFace,
  'v-prashna': MessageCircleQuestion, 'v-tarot': WalletCards, 'v-shalaka': Grid3x3, 'v-ramal': Dices, 'v-chinese': Cat, 'v-dream': MoonStar, 'v-universe': Telescope, 'v-prana': Wind, 'v-guhya': Sparkles, 'v-routine': Sunrise, 'v-mind': Brain,
  's-aarti': Flame, 's-chalisa': BookOpen, 's-mantra': Music, 's-stotram': ScrollText, 's-stuti': HandHeart, 's-ashtakam': Star, 's-names': Hash, 's-suktam': BookText, 's-pooja': House, 's-katha': BookOpen, 's-granth': GraduationCap,
  's-mala': CircleDot, 's-yantra': Grid3x3, 's-daily': Sunrise, 's-sankalp': Flag, 's-anushthan': CalendarRange, 's-diary': NotebookPen,
  'a-dashboard': LayoutDashboard, 'a-theme': Palette, 'a-settings': Settings, 'a-alerts': Bell, 'a-backup': CloudUpload, 'a-refs': LibraryBig,
  dash: LayoutDashboard, share: Share2, 'dasha-calendar': CalendarClock, 'dasha-tree': ListTree, 'gochar-dasha': Gauge, 'varshaphal-prashna': Repeat, love: Heart,
};
export const featureIcon = (id: string): LucideIcon => ICONS[id] ?? Circle;
export const hasFeatureIcon = (id: string): boolean => id in ICONS;
