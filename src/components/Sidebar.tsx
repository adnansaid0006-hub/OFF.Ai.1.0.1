import React, {useState} from 'react';
import {
  CheckSquare,
  Download,
  FileAudio,
  ImagePlus,
  LayoutGrid,
  MessageSquare,
  Plus,
  Settings,
  ShieldCheck,
  StickyNote,
  Trash2,
  Type,
  User,
  X,
} from 'lucide-react';
import {usePWAInstall} from '../hooks/usePWAInstall';
import {FONT_CATEGORIES, FONTS} from '../utils/fonts';
import {THEMES} from '../utils/themes';
import type {AppSettings, AppView, ChatSession, LocalUserProfile, ThemeId} from '../utils/types';

interface SidebarProps {
  activeView: AppView;
  onSelectView: (view: AppView) => void;
  chats: ChatSession[];
  activeChatId: string | null;
  onSelectChat: (id: string) => void;
  onNewChat: () => void;
  onDeleteChat: (id: string) => void;
  settings: AppSettings;
  onChangeFont: (fontId: string) => void;
  onChangeTheme: (themeId: ThemeId) => void;
  profile: LocalUserProfile;
  onOpenAccount: () => void;
  isDrawer?: boolean;
  onCloseDrawer?: () => void;
}

const NAV_ITEMS: Array<{id: AppView; label: string; icon: React.ComponentType<{className?: string}>}> = [
  {id: 'chat', label: 'Chat', icon: MessageSquare},
  {id: 'voice-notes', label: 'Voice Notes', icon: FileAudio},
  {id: 'enhancer', label: '4K Enhancer', icon: ImagePlus},
  {id: 'payment-check', label: 'Payment Check', icon: ShieldCheck},
  {id: 'notes', label: 'Smart Notes', icon: StickyNote},
  {id: 'tasks', label: 'Tasks', icon: CheckSquare},
  {id: 'features', label: 'Features', icon: LayoutGrid},
  {id: 'settings', label: 'Settings', icon: Settings},
];

export const Sidebar: React.FC<SidebarProps> = ({
  activeView,
  onSelectView,
  chats,
  activeChatId,
  onSelectChat,
  onNewChat,
  onDeleteChat,
  settings,
  onChangeFont,
  onChangeTheme,
  profile,
  onOpenAccount,
  isDrawer = false,
  onCloseDrawer,
}) => {
  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();
  const [showIosGuide, setShowIosGuide] = useState(false);

  const handleNav = (view: AppView) => {
    onSelectView(view);
    if (isDrawer) onCloseDrawer?.();
  };

  return (
    <aside
      className="flex flex-col h-full w-64 shrink-0 border-r select-none"
      style={{
        backgroundColor: 'var(--th-sidebar)',
        borderColor: 'var(--th-border)',
        color: 'var(--th-text)',
      }}
    >
      {/* Brand Header */}
      <div className="flex items-center justify-between px-4 py-3.5 border-b" style={{borderColor: 'var(--th-border)'}}>
        <button
          onClick={() => handleNav('chat')}
          className="flex items-center gap-2.5 cursor-pointer"
        >
          <img src="./icon.svg" alt="OFF.Ai" className="w-7 h-7 rounded-lg shrink-0" />
          <span className="text-base font-bold tracking-tight whitespace-nowrap" style={{color: 'var(--th-text)'}}>
            OFF.Ai
          </span>
        </button>

        {isDrawer && (
          <button
            onClick={onCloseDrawer}
            className="h-8 w-8 rounded-full flex items-center justify-center cursor-pointer"
            style={{color: 'var(--th-muted)'}}
            aria-label="Close navigation"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Primary Action: New Chat */}
      <div className="px-3 pt-3 pb-2">
        <button
          onClick={() => {
            onNewChat();
            if (isDrawer) onCloseDrawer?.();
          }}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold transition-opacity hover:opacity-90 cursor-pointer"
          style={{
            backgroundColor: 'var(--th-accent)',
            color: 'var(--th-on-accent)',
          }}
        >
          <Plus className="w-4 h-4" />
          New Chat
        </button>
      </div>

      {/* Main Scroll Area */}
      <div className="flex-1 overflow-y-auto px-2.5 py-1 space-y-4">
        {/* Workspace Navigation */}
        <nav className="space-y-0.5" aria-label="Workspace navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleNav(item.id)}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium transition-colors cursor-pointer"
                style={{
                  backgroundColor: active ? 'var(--th-accent-soft)' : 'transparent',
                  color: active ? 'var(--th-accent-text)' : 'var(--th-text)',
                }}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate whitespace-nowrap">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Recent Chats */}
        {chats.length > 0 && (
          <div className="space-y-1">
            <div className="px-3 text-[11px] font-medium" style={{color: 'var(--th-muted)'}}>
              Recent Chats
            </div>
            <div className="space-y-0.5">
              {chats.slice(0, 12).map((chat) => {
                const isActive = activeView === 'chat' && chat.id === activeChatId;
                return (
                  <div
                    key={chat.id}
                    className="group flex items-center gap-1 rounded-lg px-2.5 py-1.5 transition-colors"
                    style={{
                      backgroundColor: isActive ? 'var(--th-surface-strong)' : 'transparent',
                    }}
                  >
                    <button
                      onClick={() => {
                        onSelectChat(chat.id);
                        if (isDrawer) onCloseDrawer?.();
                      }}
                      className="flex-1 text-left text-xs truncate cursor-pointer"
                      style={{color: isActive ? 'var(--th-text)' : 'var(--th-muted)'}}
                    >
                      {chat.title || 'New conversation'}
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteChat(chat.id);
                      }}
                      className="opacity-60 hover:opacity-100 p-1 rounded cursor-pointer"
                      style={{color: 'var(--th-muted)'}}
                      aria-label="Delete chat"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Quick Font Style Dropdown (Grouped 28 Fonts) */}
        <div className="px-2 space-y-1.5">
          <label className="flex items-center gap-1.5 text-[11px] font-medium" style={{color: 'var(--th-muted)'}}>
            <Type className="w-3.5 h-3.5" />
            Font Style
          </label>
          <select
            value={settings.font}
            onChange={(e) => onChangeFont(e.target.value)}
            className="w-full rounded-xl px-2.5 py-1.5 text-xs border outline-none cursor-pointer"
            style={{
              backgroundColor: 'var(--th-input-bg)',
              borderColor: 'var(--th-border)',
              color: 'var(--th-text)',
            }}
            aria-label="Select global font style"
          >
            {FONT_CATEGORIES.map((cat) => (
              <optgroup key={cat} label={cat}>
                {FONTS.filter((f) => f.category === cat).map((f) => (
                  <option key={f.id} value={f.id} style={{color: '#0f172a', backgroundColor: '#ffffff'}}>
                    {f.label}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </div>

        {/* Compact Theme Swatch Strip (18 Themes) */}
        <div className="px-2 space-y-1.5 pb-2">
          <span className="text-[11px] font-medium block" style={{color: 'var(--th-muted)'}}>
            Themes
          </span>
          <div className="flex flex-wrap gap-1.5">
            {THEMES.map((t) => {
              const active = settings.theme === t.id;
              return (
                <button
                  key={t.id}
                  onClick={() => onChangeTheme(t.id)}
                  title={t.name}
                  aria-label={`Theme ${t.name}`}
                  className="w-5 h-5 rounded-full transition-transform cursor-pointer"
                  style={{
                    backgroundColor: t.swatch,
                    border: active ? '2px solid var(--th-text)' : '1px solid var(--th-border)',
                    transform: active ? 'scale(1.15)' : 'scale(1)',
                  }}
                />
              );
            })}
          </div>
        </div>
      </div>

      {/* Footer: Install App (if eligible) + Local Account */}
      <div className="p-3 border-t space-y-2" style={{borderColor: 'var(--th-border)'}}>
        {!isInstalled && isInstallable && (
          <button
            onClick={install}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-medium border cursor-pointer"
            style={{
              backgroundColor: 'var(--th-accent-soft)',
              borderColor: 'var(--th-border)',
              color: 'var(--th-accent-text)',
            }}
          >
            <Download className="w-3.5 h-3.5" />
            Install App
          </button>
        )}

        {!isInstalled && !isInstallable && isIOS && (
          <button
            onClick={() => setShowIosGuide(true)}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-medium border cursor-pointer"
            style={{
              backgroundColor: 'var(--th-surface)',
              borderColor: 'var(--th-border)',
              color: 'var(--th-text)',
            }}
          >
            <Download className="w-3.5 h-3.5" />
            Add to Home Screen
          </button>
        )}

        <button
          onClick={onOpenAccount}
          className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl transition-colors hover:opacity-90 cursor-pointer"
          style={{backgroundColor: 'var(--th-surface)'}}
        >
          <span
            className="h-7 w-7 rounded-full flex items-center justify-center shrink-0"
            style={{backgroundColor: 'var(--th-accent-soft)', color: 'var(--th-accent-text)'}}
          >
            <User className="w-3.5 h-3.5" />
          </span>
          <div className="min-w-0 text-left">
            <div className="text-xs font-semibold truncate" style={{color: 'var(--th-text)'}}>
              {profile.name}
            </div>
            <div className="text-[11px] truncate" style={{color: 'var(--th-muted)'}}>
              {profile.email || profile.role}
            </div>
          </div>
        </button>
      </div>

      {showIosGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div
            className="w-full max-w-xs rounded-2xl border p-5 space-y-3"
            style={{
              backgroundColor: 'var(--th-bg-elevated)',
              borderColor: 'var(--th-border)',
              color: 'var(--th-text)',
            }}
          >
            <h3 className="text-sm font-semibold">Install on iPhone / iPad</h3>
            <p className="text-xs leading-relaxed" style={{color: 'var(--th-muted)'}}>
              1. Tap the Share button in Safari.
              <br />
              2. Scroll down and tap Add to Home Screen.
            </p>
            <button
              onClick={() => setShowIosGuide(false)}
              className="w-full py-2 rounded-xl text-xs font-semibold cursor-pointer"
              style={{backgroundColor: 'var(--th-accent)', color: 'var(--th-on-accent)'}}
            >
              Close
            </button>
          </div>
        </div>
      )}
    </aside>
  );
};
