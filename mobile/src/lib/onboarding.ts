import AsyncStorage from '@react-native-async-storage/async-storage';

const INTRO_SEEN_KEY = 'playtracker_intro_seen_at';
const INTRO_TTL_MS = 3 * 60 * 60 * 1000;

export async function hasSeenIntroRecently(): Promise<boolean> {
  const raw = await AsyncStorage.getItem(INTRO_SEEN_KEY);
  if (!raw) return false;
  const seenAt = Number(raw);
  if (!Number.isFinite(seenAt)) return false;
  return Date.now() - seenAt < INTRO_TTL_MS;
}

export async function markIntroSeen(): Promise<void> {
  await AsyncStorage.setItem(INTRO_SEEN_KEY, String(Date.now()));
}

const ONBOARDING_TRACKED_KEY = 'playtracker_onboarding_tracked';

/** True exactly once per install (the intro screen can reappear every few hours). */
export async function claimOnboardingEvent(): Promise<boolean> {
  try {
    if (await AsyncStorage.getItem(ONBOARDING_TRACKED_KEY)) return false;
    await AsyncStorage.setItem(ONBOARDING_TRACKED_KEY, '1');
    return true;
  } catch {
    return false;
  }
}
