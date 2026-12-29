import type {
  AppSettings,
  ChatSession,
  LocalUserProfile,
  SmartNote,
  TaskItem,
  VoiceNoteItem,
} from './types';

export const VOICE_PROFILE_VERSION = 5;

const KEYS = {
  settings: 'offai_settings_v5',
  chats: 'offai_chats_v5',
  activeChatId: 'offai_active_chat_v5',
  voiceNotes: 'offai_voice_notes_v5',
  notes: 'offai_notes_v5',
  tasks: 'offai_tasks_v5',
  profile: 'offai_profile_v5',
};

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'red',
  font: 'plus-jakarta-sans',
  voice: 'Aoede',
  voiceMood: 'natural',
  voiceRate: 1.0,
  voiceProfileVersion: VOICE_PROFILE_VERSION,
  liveLanguage: 'en',
  autoSpeak: false,
  wakeWordEnabled: false,
};

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWrite(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadSettings(): AppSettings {
  const saved = safeRead<Partial<AppSettings>>(KEYS.settings, {});
  const migrated: AppSettings = {
    ...DEFAULT_SETTINGS,
    ...saved,
  };
  // Migrate older voice profiles to version 5 (Aoede default female voice)
  if ((saved.voiceProfileVersion ?? 0) < VOICE_PROFILE_VERSION) {
    migrated.voice = 'Aoede';
    migrated.voiceMood = 'natural';
    migrated.voiceRate = 1.0;
    migrated.voiceProfileVersion = VOICE_PROFILE_VERSION;
    safeWrite(KEYS.settings, migrated);
  }
  return migrated;
}

export function saveSettings(settings: AppSettings): void {
  safeWrite(KEYS.settings, settings);
}

export function loadChats(): ChatSession[] {
  return safeRead<ChatSession[]>(KEYS.chats, []);
}

export function saveChats(chats: ChatSession[]): void {
  // Trim inline base64 images inside persisted history so localStorage stays lightweight
  const slim = chats.slice(0, 40).map((c) => ({
    ...c,
    messages: c.messages.slice(-80).map((m) => ({
      ...m,
      images: m.images?.map((img) => ({
        ...img,
        dataUrl: img.dataUrl.length > 160_000 ? '' : img.dataUrl,
      })),
    })),
  }));
  safeWrite(KEYS.chats, slim);
}

export function loadActiveChatId(): string | null {
  try {
    return localStorage.getItem(KEYS.activeChatId);
  } catch {
    return null;
  }
}

export function saveActiveChatId(id: string): void {
  try {
    localStorage.setItem(KEYS.activeChatId, id);
  } catch {}
}

export function loadVoiceNotes(): VoiceNoteItem[] {
  return safeRead<VoiceNoteItem[]>(KEYS.voiceNotes, []);
}

export function saveVoiceNotes(items: VoiceNoteItem[]): void {
  safeWrite(KEYS.voiceNotes, items.slice(0, 100));
}

export function loadNotes(): SmartNote[] {
  return safeRead<SmartNote[]>(KEYS.notes, [
    {
      id: 'welcome-note',
      title: 'Quick Commands Guide',
      content:
        'Try asking OFF.Ai in English, Roman Urdu, Urdu script, or Pashto.\n\n• Ask "Create my CV" to launch the 4-template CV Builder.\n• Ask "Make a Word file about Cyber Security" to auto-export .docx.\n• Ask "Make a PDF summary of OOP" to auto-export .pdf.\n• Open Payment Check to scan JazzCash / EasyPaisa screenshots.',
      folder: 'Ideas',
      pinned: true,
      updatedAt: Date.now(),
    },
  ]);
}

export function saveNotes(notes: SmartNote[]): void {
  safeWrite(KEYS.notes, notes);
}

export function loadTasks(): TaskItem[] {
  return safeRead<TaskItem[]>(KEYS.tasks, [
    {
      id: 'task-1',
      title: 'Try Live Voice conversation with Aoede',
      priority: 'medium',
      dueDate: new Date().toISOString().slice(0, 10),
      completed: false,
      createdAt: Date.now(),
    },
  ]);
}

export function saveTasks(tasks: TaskItem[]): void {
  safeWrite(KEYS.tasks, tasks);
}

export function loadProfile(): LocalUserProfile {
  return safeRead<LocalUserProfile>(KEYS.profile, {
    name: 'Guest User',
    email: '',
    role: 'Local Workspace',
    signedIn: false,
  });
}

export function saveProfile(profile: LocalUserProfile): void {
  safeWrite(KEYS.profile, profile);
}

export function stripHindi(text: string): string {
  if (!text) return '';
  return text.replace(/[\u0900-\u097F\uA8E0-\uA8FF]+/g, '').trim();
}

export function isRtlText(text: string): boolean {
  const rtlMatches = (text.match(/[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/g) || []).length;
  const latinMatches = (text.match(/[A-Za-z]/g) || []).length;
  return rtlMatches > 4 && rtlMatches >= latinMatches * 0.4;
}
