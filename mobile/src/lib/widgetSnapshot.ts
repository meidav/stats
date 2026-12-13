/**
 * Writes the standings the iOS widget (home screen + CarPlay dashboard) shows for the last
 * league the player viewed. The widget reads App Group UserDefaults only. It never gets the
 * login token or calls the API. Everything here is a no-op off iOS, in Expo Go, and in builds
 * without the widget extension.
 */
import { Platform } from 'react-native';
import type { Game, PlayerStat } from '../types';
import { localToday } from './datetime';

/** Must match targets/widget/StandingsWidget.swift and ios.entitlements in app.json. */
const APP_GROUP = 'group.org.playtracker.app';
const KEYS = [
  'leagueName',
  'sportName',
  'top',
  'todayDay',
  'todayGames',
  'todayLeader',
  'updatedAt',
];

type Native = {
  storage: { set: (key: string, value?: number | string) => void; remove: (key: string) => void };
  reload: () => void;
};

let native: Native | null | undefined;

function getNative(): Native | null {
  if (Platform.OS !== 'ios') return null;
  if (native !== undefined) return native;
  try {
    // Lazy require so a missing native module can never break app start.
    const mod = require('@bacons/apple-targets');
    native = {
      storage: new mod.ExtensionStorage(APP_GROUP),
      reload: () => mod.ExtensionStorage.reloadWidget(),
    };
  } catch {
    native = null;
  }
  return native;
}

export type StandingsSnapshot = {
  leagueName: string;
  sportName: string;
  /** Ranked players, best first. */
  stats: PlayerStat[];
  /** Per-player results for today, as returned by the stats API. */
  todayStats: PlayerStat[];
  /** Most recent games, newest first. Used only to count today's games. */
  games: Game[];
};

/** Called when a league finishes loading, so the widget always shows the last league viewed. */
export function updateStandingsWidget(snapshot: StandingsSnapshot): void {
  const n = getNative();
  if (!n) return;
  try {
    const today = localToday();
    const top = snapshot.stats.slice(0, 4).map((row, index) => ({
      n: row.player,
      w: row.wins,
      l: row.losses,
      p: Math.round((row.win_pct ?? 0) * 100),
      r: row.rank ?? index + 1,
    }));
    const todayGames = snapshot.games.filter((game) => String(game.game_date).startsWith(today)).length;
    const leader = [...snapshot.todayStats].sort(
      (a, b) => b.wins - a.wins || a.losses - b.losses,
    )[0];

    n.storage.set('leagueName', snapshot.leagueName);
    n.storage.set('sportName', snapshot.sportName);
    n.storage.set('top', JSON.stringify(top));
    n.storage.set('todayDay', today);
    n.storage.set('todayGames', todayGames);
    if (leader && leader.games > 0) {
      n.storage.set('todayLeader', JSON.stringify({ n: leader.player, w: leader.wins, l: leader.losses }));
    } else {
      n.storage.remove('todayLeader');
    }
    n.storage.set('updatedAt', Date.now());
    n.reload();
  } catch {
    // A widget refresh must never surface as an app error.
  }
}

/** Call on sign out so the next person on this phone does not see the last account's leagues. */
export function clearStandingsWidget(): void {
  const n = getNative();
  if (!n) return;
  try {
    for (const key of KEYS) n.storage.remove(key);
    n.reload();
  } catch {
    // ignore
  }
}
