import {stripHindi} from './storage';

const PHRASE_MAP: Array<{en: string; roman: string; ur: string; ps: string}> = [
  {en: 'hello', roman: 'Assalam-o-Alaikum', ur: 'السلام علیکم', ps: 'سلام'},
  {en: 'how are you', roman: 'Aap kaise hain?', ur: 'آپ کیسے ہیں؟', ps: 'تاسو څنګه یاست؟'},
  {en: 'thank you', roman: 'Shukriya', ur: 'شکریہ', ps: 'مننه'},
  {en: 'please', roman: 'Meharbani kar ke', ur: 'براہ مہربانی', ps: 'مهرباني وکړئ'},
  {en: 'yes', roman: 'Ji haan', ur: 'جی ہاں', ps: 'هو'},
  {en: 'no', roman: 'Nahi', ur: 'نہیں', ps: 'نه'},
  {en: 'good morning', roman: 'Subah bakhair', ur: 'صبح بخیر', ps: 'سهار مو پخیر'},
  {en: 'good night', roman: 'Shab bakhair', ur: 'شب بخیر', ps: 'شپه مو پخیر'},
  {en: 'what is your name', roman: 'Aap ka naam kya hai?', ur: 'آپ کا نام کیا ہے؟', ps: 'ستاسو نوم څه دی؟'},
  {en: 'help me', roman: 'Meri madad karein', ur: 'میری مدد کریں', ps: 'زما سره مرسته وکړئ'},
  {en: 'water', roman: 'Paani', ur: 'پانی', ps: 'اوبه'},
  {en: 'food', roman: 'Khaana', ur: 'کھانا', ps: 'خواړه'},
  {en: 'today', roman: 'Aaj', ur: 'آج', ps: 'نن'},
  {en: 'tomorrow', roman: 'Kal', ur: 'کل', ps: 'سبا'},
  {en: 'i am fine', roman: 'Main bilkul theek hoon', ur: 'میں بالکل ٹھیک ہوں', ps: 'زه بالکل ښه یم'},
  {en: 'welcome', roman: 'Khush aamdeed', ur: 'خوش آمدید', ps: 'ښه راغلاست'},
];

export function offlineTranslate(text: string, targetLang: string): string {
  const clean = stripHindi(text).trim();
  if (!clean) return '';
  const lower = clean.toLowerCase();

  for (const row of PHRASE_MAP) {
    if (lower.includes(row.en) || lower.includes(row.roman.toLowerCase()) || clean.includes(row.ur) || clean.includes(row.ps)) {
      if (targetLang === 'ur') return row.ur;
      if (targetLang === 'roman-ur') return row.roman;
      if (targetLang === 'ps') return row.ps;
      if (targetLang === 'en') return row.en.charAt(0).toUpperCase() + row.en.slice(1);
    }
  }

  // Fallback word-by-word notice when offline & sentence isn't in compact phrasebook
  return `[Offline mode — connect to internet for full neural translation]\n${clean}`;
}
