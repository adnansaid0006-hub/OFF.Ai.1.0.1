export type AppView =
  | 'chat'
  | 'voice-notes'
  | 'enhancer'
  | 'payment-check'
  | 'notes'
  | 'tasks'
  | 'features'
  | 'settings';

export type VoiceId =
  | 'Aoede'
  | 'Kore'
  | 'Leda'
  | 'Zephyr'
  | 'Despina'
  | 'Puck'
  | 'Charon'
  | 'Orus'
  | 'Fenrir';

export type VoiceMood = 'natural' | 'calm' | 'fast' | 'serious' | 'funny' | 'robotic';

export type VoiceLanguage = 'ur' | 'en' | 'ps';

export type ThemeId =
  | 'dark'
  | 'red'
  | 'pink'
  | 'emerald'
  | 'purple'
  | 'ocean'
  | 'gold'
  | 'sunset'
  | 'cyan'
  | 'indigo'
  | 'lime'
  | 'coffee'
  | 'graphite'
  | 'light'
  | 'sakura'
  | 'mint'
  | 'lavender'
  | 'sand';

export type FontCategory = 'Modern' | 'Handwriting' | 'Classic' | 'Mono' | 'Urdu';

export type CvTemplateId = 'modern-blue' | 'classic-formal' | 'minimal-clean' | 'creative-header';

export interface CvData {
  template: CvTemplateId;
  fullName: string;
  title: string;
  email: string;
  phone: string;
  location: string;
  summary: string;
  experience: string;
  education: string;
  skills: string;
  languages: string;
}

export interface AttachmentImage {
  id: string;
  name: string;
  mimeType: string;
  dataUrl: string;
}

export interface ChatSource {
  url: string;
  title?: string;
}

export interface DocDownloadInfo {
  format: 'docx' | 'pdf';
  title: string;
  content: string;
  filename: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  speechText?: string;
  createdAt: number;
  images?: AttachmentImage[];
  sources?: ChatSource[];
  doc?: DocDownloadInfo;
  cvBuilder?: Partial<CvData>;
  offline?: boolean;
}

export interface ChatSession {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  messages: ChatMessage[];
}

export interface VoiceNoteItem {
  id: string;
  title: string;
  createdAt: number;
  transcript: string;
  output: string;
  targetLang: string;
  mode: 'translate' | 'summarize' | 'polish';
  durationSec?: number;
}

export interface SmartNote {
  id: string;
  title: string;
  content: string;
  folder: 'Personal' | 'Study' | 'Work' | 'Ideas';
  pinned: boolean;
  updatedAt: number;
}

export interface TaskItem {
  id: string;
  title: string;
  priority: 'high' | 'medium' | 'low';
  dueDate: string;
  completed: boolean;
  createdAt: number;
}

export interface AppSettings {
  theme: ThemeId;
  font: string;
  voice: VoiceId;
  voiceMood: VoiceMood;
  voiceRate: number;
  voiceProfileVersion: number;
  liveLanguage: VoiceLanguage;
  autoSpeak: boolean;
  wakeWordEnabled: boolean;
}

export interface LocalUserProfile {
  name: string;
  email: string;
  role: string;
  signedIn: boolean;
}
