import {loadProfile, saveProfile} from './storage';
import type {LocalUserProfile} from './types';

export function getCurrentProfile(): LocalUserProfile {
  return loadProfile();
}

export function updateLocalProfile(name: string, email: string, role = 'Personal Workspace'): LocalUserProfile {
  const cleanName = name.trim().slice(0, 60) || 'Guest User';
  const cleanEmail = email.trim().slice(0, 120);
  const profile: LocalUserProfile = {
    name: cleanName,
    email: cleanEmail,
    role: role.trim().slice(0, 40) || 'Personal Workspace',
    signedIn: Boolean(cleanName && cleanName !== 'Guest User'),
  };
  saveProfile(profile);
  return profile;
}

export function signOutLocalProfile(): LocalUserProfile {
  const profile: LocalUserProfile = {
    name: 'Guest User',
    email: '',
    role: 'Local Workspace',
    signedIn: false,
  };
  saveProfile(profile);
  return profile;
}
