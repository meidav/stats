import { Platform, Share } from 'react-native';

import { APP_NAME, APP_URL } from '../constants/brand';
import type { League } from '../types';
import { trackEvent } from './posthog';

export function leagueWebUrl(slug: string) {
  return `${APP_URL}/l/${encodeURIComponent(slug)}`;
}

export function parseLeagueSlugFromUrl(url: string | null): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  const withHost = /^playtracker:\/\//i.test(trimmed)
    ? trimmed.replace(/^playtracker:\/\//i, 'https://playtracker.org/')
    : trimmed;
  try {
    const parsed = new URL(withHost);
    const match = parsed.pathname.match(/(?:^|\/)l\/([^/]+)\/?$/);
    if (!match) return null;
    return decodeURIComponent(match[1]);
  } catch {
    const match = trimmed.match(/(?:^|\/)l\/([^/?#]+)/);
    return match ? decodeURIComponent(match[1]) : null;
  }
}

export async function shareLeague(
  league: Pick<League, 'name' | 'slug' | 'visibility' | 'share_url' | 'invite_code'>,
) {
  const url =
    league.share_url ||
    (league.visibility === 'private' ? null : leagueWebUrl(league.slug));

  if (url) {
    const title = `${league.name} standings on ${APP_NAME}`;
    if (Platform.OS === 'ios') {
      const shared = await Share.share({ title, message: title, url });
      if (shared.action !== Share.dismissedAction) trackEvent('invite_sent', { method: 'link', visibility: league.visibility });
      return;
    }
    const shared = await Share.share({ title, message: `${title}\n${url}` });
    if (shared.action !== Share.dismissedAction) trackEvent('invite_sent', { method: 'link', visibility: league.visibility });
    return;
  }

  if (league.invite_code) {
    const message = `Join ${league.name} on ${APP_NAME}. Invite code: ${league.invite_code}`;
    const shared = await Share.share({ title: league.name, message });
    if (shared.action !== Share.dismissedAction) trackEvent('invite_sent', { method: 'invite_code', visibility: league.visibility });
  }
}

export function playerWebUrl(slug: string, playerName: string, sportId: number) {
  return `${APP_URL}/l/${encodeURIComponent(slug)}/p/${encodeURIComponent(playerName)}?sport=${sportId}`;
}

export async function sharePlayerProfile(options: {
  playerName: string;
  leagueName: string;
  url: string;
}) {
  const title = `${options.playerName} stats in ${options.leagueName} on ${APP_NAME}`;
  if (Platform.OS === 'ios') {
    await Share.share({ title, message: title, url: options.url });
    return;
  }
  await Share.share({ title, message: `${title}\n${options.url}` });
}
