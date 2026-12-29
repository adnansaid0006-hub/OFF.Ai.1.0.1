import React, {useEffect, useState} from 'react';
import {LogOut, User, X} from 'lucide-react';
import {signOutLocalProfile, updateLocalProfile} from '../utils/auth';
import type {LocalUserProfile} from '../utils/types';

interface AccountModalProps {
  open: boolean;
  onClose: () => void;
  profile: LocalUserProfile;
  onChangeProfile: (p: LocalUserProfile) => void;
}

export const AccountModal: React.FC<AccountModalProps> = ({open, onClose, profile, onChangeProfile}) => {
  const [name, setName] = useState(profile.name === 'Guest User' ? '' : profile.name);
  const [email, setEmail] = useState(profile.email);
  const [role, setRole] = useState(profile.role);

  useEffect(() => {
    if (open) {
      setName(profile.name === 'Guest User' ? '' : profile.name);
      setEmail(profile.email);
      setRole(profile.role);
    }
  }, [open, profile]);

  if (!open) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const updated = updateLocalProfile(name || 'Guest User', email, role);
    onChangeProfile(updated);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4" role="dialog" aria-modal="true">
      <form
        onSubmit={handleSave}
        className="w-full max-w-sm rounded-2xl border p-5 space-y-4"
        style={{
          backgroundColor: 'var(--th-bg-elevated)',
          borderColor: 'var(--th-border)',
          color: 'var(--th-text)',
        }}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <User className="w-4 h-4" style={{color: 'var(--th-accent-text)'}} />
            <h2 className="text-sm font-semibold">Local Profile</h2>
          </div>
          <button type="button" onClick={onClose} className="p-1 rounded-full cursor-pointer" style={{color: 'var(--th-muted)'}}>
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs" style={{color: 'var(--th-muted)'}}>
          Stored locally on this device to personalize your workspace and pre-fill CV Builder details.
        </p>

        <div className="space-y-3">
          <label className="block space-y-1">
            <span className="text-[11px] font-medium" style={{color: 'var(--th-muted)'}}>
              Display Name
            </span>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your name"
              className="w-full rounded-xl px-3 py-2 text-xs border outline-none"
              style={{
                backgroundColor: 'var(--th-input-bg)',
                borderColor: 'var(--th-border)',
                color: 'var(--th-text)',
              }}
            />
          </label>
          <label className="block space-y-1">
            <span className="text-[11px] font-medium" style={{color: 'var(--th-muted)'}}>
              Email (optional)
            </span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-xl px-3 py-2 text-xs border outline-none"
              style={{
                backgroundColor: 'var(--th-input-bg)',
                borderColor: 'var(--th-border)',
                color: 'var(--th-text)',
              }}
            />
          </label>
          <label className="block space-y-1">
            <span className="text-[11px] font-medium" style={{color: 'var(--th-muted)'}}>
              Workspace Role
            </span>
            <input
              value={role}
              onChange={(e) => setRole(e.target.value)}
              placeholder="Student / Freelancer / Developer"
              className="w-full rounded-xl px-3 py-2 text-xs border outline-none"
              style={{
                backgroundColor: 'var(--th-input-bg)',
                borderColor: 'var(--th-border)',
                color: 'var(--th-text)',
              }}
            />
          </label>
        </div>

        <div className="flex items-center justify-between gap-2 pt-1">
          {profile.signedIn ? (
            <button
              type="button"
              onClick={() => {
                onChangeProfile(signOutLocalProfile());
                onClose();
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs border cursor-pointer"
              style={{borderColor: 'var(--th-border)', color: 'var(--th-muted)'}}
            >
              <LogOut className="w-3.5 h-3.5" />
              Reset
            </button>
          ) : (
            <span />
          )}
          <button
            type="submit"
            className="px-5 py-2 rounded-xl text-xs font-semibold cursor-pointer"
            style={{backgroundColor: 'var(--th-accent)', color: 'var(--th-on-accent)'}}
          >
            Save Profile
          </button>
        </div>
      </form>
    </div>
  );
};
