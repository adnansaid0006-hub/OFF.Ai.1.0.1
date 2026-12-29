import {solveOffline} from './offlineSolver';
import {stripHindi} from './storage';

const DEV_BIO_EN =
  'OFF.Ai was developed by **Adnan Saeed**. He completed his Matric in 2023, earned a 2-year Medical Technician diploma, took a 1-year drop in between, cleared his FSc in 2026, and is currently studying BS Cyber Security.';
const DEV_BIO_ROMAN =
  'OFF.Ai ko **Adnan Saeed** ne banaya hai. Unhone 2023 mein Matric kiya, 2-saal ka Medical Technician diploma mukammal kiya, darmiyan mein 1 saal ka drop liya, 2026 mein FSc clear kiya, aur abhi BS Cyber Security parh rahe hain.';
const DEV_BIO_UR =
  'آف اے آئی کو **عدنان سعید** نے بنایا ہے۔ انہوں نے 2023 میں میٹرک کیا، 2 سال کا میڈیکل ٹیکنیشن ڈپلومہ مکمل کیا، درمیان میں 1 سال کا وقفہ لیا، 2026 میں ایف ایس سی مکمل کیا، اور اس وقت بی ایس سائبر سکیورٹی پڑھ رہے ہیں۔';

function detectLanguage(input: string): 'ur' | 'roman' | 'en' {
  if (/[\u0600-\u06FF]/.test(input)) return 'ur';
  if (/\b(kya|kaise|kese|hai|hain|mera|meri|mujhe|banao|batao|shukriya|salam|aaj|banaya|kis|ne|kaun|kon)\b/i.test(input)) {
    return 'roman';
  }
  return 'en';
}

export function getLocalAssistantReply(rawInput: string): {reply: string; speechText?: string} {
  const input = stripHindi(rawInput).trim();
  const lower = input.toLowerCase();
  const lang = detectLanguage(input);

  // Developer Bio (online & offline when explicitly asked who made OFF.Ai)
  if (
    /(who made|who created|who built|who developed|developer|creator|kis\s*ne\s*banaya|kon\s*banaya|kaun\s*banaya|kisne\s*banaya|کس نے بنایا|ڈویلپر)/i.test(
      input,
    )
  ) {
    if (lang === 'ur') return {reply: DEV_BIO_UR, speechText: DEV_BIO_UR};
    if (lang === 'roman') return {reply: DEV_BIO_ROMAN, speechText: DEV_BIO_UR};
    return {reply: DEV_BIO_EN};
  }

  // Date & Time
  if (/(what time|current time|today'?s date|aaj kya tareekh|date today|time kya)/i.test(lower)) {
    const now = new Date();
    const formatted = now.toLocaleString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
    if (lang === 'roman') {
      return {
        reply: `Abhi ki tareekh aur waqt: **${formatted}**`,
        speechText: `ابھی کی تاریخ اور وقت ${formatted} ہے`,
      };
    }
    return {reply: `Current date and time: **${formatted}**`};
  }

  // Math / Unit Conversion
  const math = solveOffline(input);
  if (math) return {reply: math};

  // Greetings
  if (/^(hi|hello|hey|salam|assalam|aoa|السلام)/i.test(lower)) {
    if (lang === 'ur') {
      return {
        reply: 'وعلیکم السلام! میں آف اے آئی ہوں۔ میں آپ کی کیا مدد کر سکتا ہوں؟',
        speechText: 'وعلیکم السلام! میں آف اے آئی ہوں۔ میں آپ کی کیا مدد کر سکتا ہوں؟',
      };
    }
    if (lang === 'roman') {
      return {
        reply: 'Wa Alaikum Assalam! Main OFF.Ai hoon. Bataiye aaj aap ki kya madad karoon?',
        speechText: 'وعلیکم السلام! میں آف اے آئی ہوں۔ بتائیے آج آپ کی کیا مدد کروں؟',
      };
    }
    return {reply: 'Hello! I am OFF.Ai. How can I politely assist you today?'};
  }

  if (lang === 'ur') {
    return {
      reply:
        'میں اس وقت آف لائن موڈ میں ہوں۔ آپ کیلکولیشن، نوٹس، ٹاسکس، فوٹو انہینسر، اور سی وی بلڈر استعمال کر سکتے ہیں۔ مکمل آن لائن جوابات کے لیے انٹرنیٹ کنکشن درکار ہے۔',
      speechText: 'میں اس وقت آف لائن موڈ میں ہوں۔ مکمل جوابات کے لیے انٹرنیٹ کنکشن درکار ہے۔',
    };
  }
  if (lang === 'roman') {
    return {
      reply:
        'Main is waqt offline mode mein hoon. Aap math calculations, Notes, Tasks, 4K Photo Enhancer, aur CV Builder bagair internet ke istemal kar sakte hain. Online jawabon ke liye connection check karein.',
      speechText: 'میں اس وقت آف لائن موڈ میں ہوں۔ آن لائن جوابات کے لیے انٹرنیٹ چیک کریں۔',
    };
  }
  return {
    reply:
      'I am currently offline. You can still use math calculations, unit conversions, Notes, Tasks, the 4K Photo Enhancer, and the CV Builder locally. Reconnect to the internet for live AI answers and web search.',
  };
}
