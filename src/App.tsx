import {useCallback, useEffect, useRef, useState} from 'react';
import {AudioLines, Menu, WifiOff} from 'lucide-react';
import {AccountModal} from './components/AccountModal';
import {CameraModal} from './components/CameraModal';
import {ChatView} from './components/ChatView';
import {EnhancerView} from './components/EnhancerView';
import {FeaturesView} from './components/FeaturesView';
import {LiveVoiceOverlay} from './components/LiveVoiceOverlay';
import {NotesView} from './components/NotesView';
import {PaymentCheckView} from './components/PaymentCheckView';
import {SettingsView} from './components/SettingsView';
import {Sidebar} from './components/Sidebar';
import {TasksView} from './components/TasksView';
import {VoiceNotesView} from './components/VoiceNotesView';
import {useIsDesktopLayout} from './hooks/useIsDesktopLayout';
import {exportMarkdownToDocx, exportMarkdownToPdf, sanitizeFilename} from './utils/docExport';
import {applyFont} from './utils/fonts';
import {getLocalAssistantReply} from './utils/localAssistant';
import {speakText} from './utils/speech';
import {
  loadActiveChatId,
  loadChats,
  loadNotes,
  loadProfile,
  loadSettings,
  loadTasks,
  loadVoiceNotes,
  saveActiveChatId,
  saveChats,
  saveNotes,
  saveSettings,
  saveTasks,
  saveVoiceNotes,
  stripHindi,
} from './utils/storage';
import {applyTheme} from './utils/themes';
import type {
  AppSettings,
  AppView,
  AttachmentImage,
  ChatMessage,
  ChatSession,
  LocalUserProfile,
  SmartNote,
  TaskItem,
  ThemeId,
  VoiceLanguage,
  VoiceNoteItem,
} from './utils/types';

function detectInitialView(): AppView {
  try {
    const param = new URLSearchParams(window.location.search).get('view');
    if (
      param === 'chat' ||
      param === 'voice-notes' ||
      param === 'enhancer' ||
      param === 'payment-check' ||
      param === 'notes' ||
      param === 'tasks' ||
      param === 'features' ||
      param === 'settings'
    ) {
      return param;
    }
  } catch {}
  return 'chat';
}

function createEmptySession(): ChatSession {
  return {
    id: `chat_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    title: 'New chat',
    createdAt: Date.now(),
    updatedAt: Date.now(),
    messages: [],
  };
}

function detectDocumentIntent(text: string): 'docx' | 'pdf' | 'cv' | '' {
  const lower = text.toLowerCase();
  if (/\b(cv|resume|biodata|curriculum vitae)\b/.test(lower)) return 'cv';
  if (/\b(docx|word file|word doc|word document|ms word|word mein file)\b/.test(lower)) return 'docx';
  if (/\b(pdf|pdf file|pdf doc|pdf document|pdf bana|pdf mein)\b/.test(lower)) return 'pdf';
  return '';
}

function extractCvPrefill(text: string, profile: LocalUserProfile) {
  const emailMatch = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  const phoneMatch = text.match(/(?:\+92|03)\d{2}[\s-]?\d{7}/);
  const nameMatch = text.match(/(?:my name is|name[:\s]+)([A-Za-z ]{2,40})/i);
  return {
    fullName: nameMatch?.[1]?.trim() || (profile.signedIn ? profile.name : ''),
    email: emailMatch?.[0] || profile.email || '',
    phone: phoneMatch?.[0] || '',
  };
}

export default function App() {
  // Automatically adapts: portrait phone -> full-screen drawer layout; landscape phone OR laptop -> full side-by-side laptop layout!
  const isDesktop = useIsDesktopLayout();

  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [profile, setProfile] = useState<LocalUserProfile>(() => loadProfile());
  const [activeView, setActiveView] = useState<AppView>(() => detectInitialView());
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [liveVoiceOpen, setLiveVoiceOpen] = useState(false);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [pendingCamImg, setPendingCamImg] = useState<AttachmentImage | null>(null);
  const [isOnline, setIsOnline] = useState(() => (typeof navigator !== 'undefined' ? navigator.onLine : true));
  const [loading, setLoading] = useState(false);

  const [chats, setChats] = useState<ChatSession[]>(() => {
    const saved = loadChats();
    return saved.length > 0 ? saved : [createEmptySession()];
  });
  const [activeChatId, setActiveChatId] = useState<string>(() => {
    const savedId = loadActiveChatId();
    const saved = loadChats();
    if (savedId && saved.some((c) => c.id === savedId)) return savedId;
    return saved[0]?.id || '';
  });

  const [voiceNotes, setVoiceNotes] = useState<VoiceNoteItem[]>(() => loadVoiceNotes());
  const [notes, setNotes] = useState<SmartNote[]>(() => loadNotes());
  const [tasks, setTasks] = useState<TaskItem[]>(() => loadTasks());

  // Sync activeChatId when chats load empty
  useEffect(() => {
    if (!activeChatId && chats[0]?.id) {
      setActiveChatId(chats[0].id);
    }
  }, [activeChatId, chats]);

  // Apply theme & font immediately on mount and change
  useEffect(() => {
    applyTheme(settings.theme);
  }, [settings.theme]);

  useEffect(() => {
    applyFont(settings.font);
  }, [settings.font]);

  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  useEffect(() => {
    saveChats(chats);
  }, [chats]);

  useEffect(() => {
    if (activeChatId) saveActiveChatId(activeChatId);
  }, [activeChatId]);

  useEffect(() => {
    saveVoiceNotes(voiceNotes);
  }, [voiceNotes]);

  useEffect(() => {
    saveNotes(notes);
  }, [notes]);

  useEffect(() => {
    saveTasks(tasks);
  }, [tasks]);

  // Close mobile drawer automatically if user rotates phone to landscape / desktop layout
  useEffect(() => {
    if (isDesktop && drawerOpen) setDrawerOpen(false);
  }, [isDesktop, drawerOpen]);

  // Track online/offline state
  useEffect(() => {
    const on = () => setIsOnline(true);
    const off = () => setIsOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);

  // Optional "Hi Mister" wake word listener
  const wakeRef = useRef<{stop: () => void} | null>(null);
  useEffect(() => {
    if (!settings.wakeWordEnabled || liveVoiceOpen) {
      wakeRef.current?.stop();
      wakeRef.current = null;
      return;
    }
    const SpeechRec =
      (window as unknown as {SpeechRecognition?: new () => {
        continuous: boolean;
        interimResults: boolean;
        lang: string;
        onresult: ((e: {results: ArrayLike<{0: {transcript: string}}>}) => void) | null;
        onend: (() => void) | null;
        start: () => void;
        stop: () => void;
      }}).SpeechRecognition ||
      (window as unknown as {webkitSpeechRecognition?: new () => {
        continuous: boolean;
        interimResults: boolean;
        lang: string;
        onresult: ((e: {results: ArrayLike<{0: {transcript: string}}>}) => void) | null;
        onend: (() => void) | null;
        start: () => void;
        stop: () => void;
      }}).webkitSpeechRecognition;
    if (!SpeechRec) return;

    let active = true;
    const rec = new SpeechRec();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = 'en-US';
    rec.onresult = (ev) => {
      for (let i = 0; i < ev.results.length; i++) {
        const heard = (ev.results[i][0]?.transcript || '').toLowerCase();
        if (heard.includes('hi mister') || heard.includes('hey mister')) {
          setLiveVoiceOpen(true);
          try {
            rec.stop();
          } catch {}
          break;
        }
      }
    };
    rec.onend = () => {
      if (active) {
        try {
          rec.start();
        } catch {}
      }
    };
    try {
      rec.start();
      wakeRef.current = rec;
    } catch {}

    return () => {
      active = false;
      try {
        rec.stop();
      } catch {}
    };
  }, [settings.wakeWordEnabled, liveVoiceOpen]);

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings((prev) => ({...prev, ...patch}));
  }, []);

  const activeChat = chats.find((c) => c.id === activeChatId) || chats[0];

  const handleNewChat = () => {
    const fresh = createEmptySession();
    setChats((prev) => [fresh, ...prev]);
    setActiveChatId(fresh.id);
    setActiveView('chat');
  };

  const handleDeleteChat = (id: string) => {
    setChats((prev) => {
      const next = prev.filter((c) => c.id !== id);
      if (next.length === 0) {
        const fresh = createEmptySession();
        setActiveChatId(fresh.id);
        return [fresh];
      }
      if (activeChatId === id) {
        setActiveChatId(next[0].id);
      }
      return next;
    });
  };

  const appendMessages = useCallback((chatId: string, newMsgs: ChatMessage[], maybeTitle?: string) => {
    setChats((prev) =>
      prev.map((c) => {
        if (c.id !== chatId) return c;
        const shouldTitle = c.messages.length === 0 && maybeTitle;
        return {
          ...c,
          title: shouldTitle ? maybeTitle.slice(0, 38) : c.title,
          updatedAt: Date.now(),
          messages: [...c.messages, ...newMsgs],
        };
      }),
    );
  }, []);

  const sendMessageCore = useCallback(
    async (
      rawText: string,
      images: AttachmentImage[] = [],
      languageOverride?: VoiceLanguage,
      speakAfter = false,
    ): Promise<{reply: string; speechText?: string}> => {
      const text = stripHindi(rawText).trim();
      const targetChatId = activeChat?.id || chats[0]?.id;
      if (!targetChatId) return {reply: ''};

      const userMsg: ChatMessage = {
        id: `u_${Date.now()}`,
        role: 'user',
        text,
        createdAt: Date.now(),
        images: images.length ? images : undefined,
      };
      appendMessages(targetChatId, [userMsg], text || images[0]?.name || 'Photo analysis');

      const docIntent = detectDocumentIntent(text);

      // Interactive CV Builder trigger
      if (docIntent === 'cv') {
        const prefill = extractCvPrefill(text, profile);
        const replyText =
          'Certainly! Which CV format would you like to use? I have opened the interactive CV Builder below with 4 static templates (**Modern Blue**, **Classic Formal**, **Minimal Clean**, and **Creative Header**). Edit your details and download as PDF or Word (.docx).';
        const aiMsg: ChatMessage = {
          id: `a_${Date.now() + 1}`,
          role: 'assistant',
          text: replyText,
          createdAt: Date.now(),
          cvBuilder: prefill,
        };
        appendMessages(targetChatId, [aiMsg]);
        if (speakAfter) {
          speakText(replyText, {voice: settings.voice, mood: settings.voiceMood, rate: settings.voiceRate});
        }
        return {reply: replyText};
      }

      setLoading(true);
      try {
        const history = (activeChat?.messages || []).slice(-10).map((m) => ({
          role: m.role,
          text: m.text.slice(0, 800),
        }));

        const resp = await fetch('/api/assistant', {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({
            message: text,
            history,
            images: images.map((img) => ({mimeType: img.mimeType, data: img.dataUrl})),
            languageMode: languageOverride || 'auto',
            docIntent: docIntent === 'docx' || docIntent === 'pdf' ? docIntent : '',
            mood: settings.voiceMood,
          }),
        });

        if (!resp.ok) {
          throw new Error('Offline or API error');
        }

        const data = (await resp.json()) as {
          reply: string;
          speechText?: string;
          sources?: Array<{url: string; title?: string}>;
        };

        const reply = stripHindi(data.reply || '');
        const speechText = data.speechText ? stripHindi(data.speechText) : undefined;

        let docCard: ChatMessage['doc'];
        if (docIntent === 'docx' || docIntent === 'pdf') {
          const title = text
            .replace(/\b(create|make|generate|write|a|an|the|word|docx|pdf|file|doc|document|about|on|please)\b/gi, '')
            .trim()
            .slice(0, 42) || 'OFF.Ai Document';
          const filename = sanitizeFilename(title, docIntent);
          docCard = {format: docIntent, title, content: reply, filename};
          if (docIntent === 'docx') {
            exportMarkdownToDocx(title, reply, filename).catch(() => {});
          } else {
            exportMarkdownToPdf(title, reply, filename).catch(() => {});
          }
        }

        const aiMsg: ChatMessage = {
          id: `a_${Date.now() + 1}`,
          role: 'assistant',
          text: reply,
          speechText,
          createdAt: Date.now(),
          sources: data.sources,
          doc: docCard,
        };
        appendMessages(targetChatId, [aiMsg]);

        if (speakAfter || settings.autoSpeak) {
          const target = speechText || reply;
          const langBcp = /[\u0600-\u06FF]/.test(target) ? 'ur-PK' : 'en-US';
          speakText(target, {
            voice: settings.voice,
            mood: settings.voiceMood,
            rate: settings.voiceRate,
            language: langBcp,
          });
        }
        return {reply, speechText};
      } catch {
        const local = getLocalAssistantReply(text);
        const aiMsg: ChatMessage = {
          id: `a_${Date.now() + 1}`,
          role: 'assistant',
          text: local.reply,
          speechText: local.speechText,
          createdAt: Date.now(),
          offline: true,
        };
        appendMessages(targetChatId, [aiMsg]);
        return local;
      } finally {
        setLoading(false);
      }
    },
    [activeChat, appendMessages, chats, profile, settings.autoSpeak, settings.voice, settings.voiceMood, settings.voiceRate],
  );

  return (
    <div className="app-canvas flex h-full w-full overflow-hidden">
      {/* Persistent Left Sidebar on Laptops & Rotated Landscape Phones */}
      {isDesktop && (
        <Sidebar
          activeView={activeView}
          onSelectView={setActiveView}
          chats={chats}
          activeChatId={activeChat?.id || null}
          onSelectChat={(id) => {
            setActiveChatId(id);
            setActiveView('chat');
          }}
          onNewChat={handleNewChat}
          onDeleteChat={handleDeleteChat}
          settings={settings}
          onChangeFont={(font) => updateSettings({font})}
          onChangeTheme={(theme: ThemeId) => updateSettings({theme})}
          profile={profile}
          onOpenAccount={() => setAccountOpen(true)}
        />
      )}

      {/* Slide-over Drawer on Portrait Phones */}
      {!isDesktop && drawerOpen && (
        <div className="fixed inset-0 z-40 flex">
          <div className="relative z-10 h-full shadow-2xl">
            <Sidebar
              activeView={activeView}
              onSelectView={setActiveView}
              chats={chats}
              activeChatId={activeChat?.id || null}
              onSelectChat={(id) => {
                setActiveChatId(id);
                setActiveView('chat');
              }}
              onNewChat={handleNewChat}
              onDeleteChat={handleDeleteChat}
              settings={settings}
              onChangeFont={(font) => updateSettings({font})}
              onChangeTheme={(theme: ThemeId) => updateSettings({theme})}
              profile={profile}
              onOpenAccount={() => {
                setDrawerOpen(false);
                setAccountOpen(true);
              }}
              isDrawer
              onCloseDrawer={() => setDrawerOpen(false)}
            />
          </div>
          <div className="flex-1 bg-black/55 backdrop-blur-xs" onClick={() => setDrawerOpen(false)} />
        </div>
      )}

      {/* Main Content Workspace */}
      <main className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        {/* Compact Portrait-Mobile Top Header (auto-hidden when rotated to landscape / laptop) */}
        {!isDesktop && (
          <header
            className="pt-safe shrink-0 flex items-center justify-between px-3 py-2.5 border-b"
            style={{
              borderColor: 'var(--th-border)',
              backgroundColor: 'var(--th-sidebar)',
            }}
          >
            <button
              onClick={() => setDrawerOpen(true)}
              className="h-9 w-9 rounded-full flex items-center justify-center cursor-pointer"
              style={{color: 'var(--th-text)'}}
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>

            <span className="text-sm font-bold tracking-tight whitespace-nowrap" style={{color: 'var(--th-text)'}}>
              OFF.Ai
            </span>

            <button
              onClick={() => setLiveVoiceOpen(true)}
              className="h-8 w-8 rounded-full flex items-center justify-center cursor-pointer"
              style={{background: 'var(--th-gradient)', color: '#ffffff'}}
              aria-label="Live voice"
            >
              <AudioLines className="w-4 h-4" />
            </button>
          </header>
        )}

        {/* Active View Body */}
        <div className="flex-1 min-h-0 overflow-hidden">
          {activeView === 'chat' && (
            <ChatView
              messages={activeChat?.messages || []}
              loading={loading}
              settings={settings}
              onSend={(text, imgs) => {
                sendMessageCore(text, imgs);
              }}
              onOpenLiveVoice={() => setLiveVoiceOpen(true)}
              onOpenCamera={() => setCameraOpen(true)}
              pendingCameraImage={pendingCamImg}
              onClearPendingCameraImage={() => setPendingCamImg(null)}
            />
          )}

          {activeView === 'voice-notes' && (
            <VoiceNotesView notes={voiceNotes} onChangeNotes={setVoiceNotes} settings={settings} />
          )}

          {activeView === 'enhancer' && <EnhancerView />}

          {activeView === 'payment-check' && <PaymentCheckView />}

          {activeView === 'notes' && <NotesView notes={notes} onChangeNotes={setNotes} />}

          {activeView === 'tasks' && <TasksView tasks={tasks} onChangeTasks={setTasks} />}

          {activeView === 'features' && (
            <FeaturesView
              onOpenView={setActiveView}
              onOpenLiveVoice={() => setLiveVoiceOpen(true)}
              onQuickPrompt={(prompt) => {
                setActiveView('chat');
                sendMessageCore(prompt, []);
              }}
            />
          )}

          {activeView === 'settings' && (
            <SettingsView settings={settings} onUpdateSettings={updateSettings} />
          )}
        </div>
      </main>

      {/* Non-intrusive offline indicator */}
      {!isOnline && (
        <div className="fixed top-3 right-3 z-40 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-amber-600 text-white shadow-lg">
          <WifiOff className="w-3.5 h-3.5" />
          Offline Mode
        </div>
      )}

      {/* Modals & Live Voice Overlay */}
      <LiveVoiceOverlay
        open={liveVoiceOpen}
        onClose={() => setLiveVoiceOpen(false)}
        settings={settings}
        onChangeLanguage={(liveLanguage) => updateSettings({liveLanguage})}
        onSendMessage={(text, lang) => sendMessageCore(text, [], lang, false)}
      />

      <CameraModal
        open={cameraOpen}
        onClose={() => setCameraOpen(false)}
        onCapture={(img) => {
          setPendingCamImg(img);
          setActiveView('chat');
        }}
      />

      <AccountModal
        open={accountOpen}
        onClose={() => setAccountOpen(false)}
        profile={profile}
        onChangeProfile={setProfile}
      />
    </div>
  );
}
