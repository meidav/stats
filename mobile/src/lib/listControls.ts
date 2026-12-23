import type { Game, PlayerStat } from '../types';
import { competitionRanks } from './ranks';

export type SortDir = 'asc' | 'desc';

/* ------------------------------------------------------------- Standings */

export type StatSortKey = 'rank' | 'name' | 'wins' | 'losses' | 'pct' | 'games';

export const STAT_SORT_OPTIONS: Array<{ key: StatSortKey; label: string }> = [
  { key: 'rank', label: 'Rank' },
  { key: 'name', label: 'Name A-Z' },
  { key: 'wins', label: 'Most wins' },
  { key: 'losses', label: 'Most losses' },
  { key: 'pct', label: 'Win %' },
  { key: 'games', label: 'Most games' },
];

/** First tap on a column sorts the way people expect (biggest first, names A-Z). */
export const STAT_DEFAULT_DIR: Record<StatSortKey, SortDir> = {
  rank: 'asc',
  name: 'asc',
  wins: 'desc',
  losses: 'desc',
  pct: 'desc',
  games: 'desc',
};

export function statSortLabel(key: StatSortKey, dir: SortDir): string {
  const base = STAT_SORT_OPTIONS.find((o) => o.key === key)?.label ?? 'Rank';
  if (key === 'rank' && dir === 'asc') return base;
  return `${base}, ${dir === 'asc' ? 'low to high' : 'high to low'}`;
}

export type StatFilters = {
  query: string;
  minGames: number;
  winningOnly: boolean;
  includeOccasional: boolean;
  /** Local dates as YYYY-MM-DD, inclusive. Recomputes standings from the games in range. */
  from: string | null;
  to: string | null;
};

export const EMPTY_STAT_FILTERS: StatFilters = {
  query: '',
  minGames: 0,
  winningOnly: false,
  includeOccasional: false,
  from: null,
  to: null,
};

export function activeStatFilterCount(f: StatFilters): number {
  return (
    (f.query.trim() ? 1 : 0) +
    (f.minGames > 0 ? 1 : 0) +
    (f.winningOnly ? 1 : 0) +
    (f.includeOccasional ? 1 : 0) +
    (f.from || f.to ? 1 : 0)
  );
}

export function filterStats(rows: PlayerStat[], f: StatFilters): PlayerStat[] {
  const q = f.query.trim().toLowerCase();
  return rows.filter((row) => {
    if (q && !row.player.toLowerCase().includes(q)) return false;
    if (f.minGames > 0 && row.games < f.minGames) return false;
    if (f.winningOnly && row.win_pct < 0.5) return false;
    return true;
  });
}

/**
 * Sort without losing the real rank: `rankOf` returns the standings rank (or null for
 * players under the rank cutoff). Rows without a rank sink to the bottom on rank sort.
 */
export function sortStats(
  rows: PlayerStat[],
  key: StatSortKey,
  dir: SortDir,
  rankOf: (row: PlayerStat) => number | null,
): PlayerStat[] {
  const sign = dir === 'asc' ? 1 : -1;
  const out = rows.map((row, index) => ({ row, index }));
  out.sort((a, b) => {
    let c = 0;
    switch (key) {
      case 'rank': {
        const ra = rankOf(a.row);
        const rb = rankOf(b.row);
        if (ra == null && rb == null) {
          c = (b.row.win_pct - a.row.win_pct) * (dir === 'asc' ? 1 : -1);
        } else if (ra == null) {
          return 1;
        } else if (rb == null) {
          return -1;
        } else {
          c = ra - rb;
        }
        break;
      }
      case 'name':
        c = a.row.player.localeCompare(b.row.player, undefined, { sensitivity: 'base' });
        break;
      case 'wins':
        c = a.row.wins - b.row.wins;
        break;
      case 'losses':
        c = a.row.losses - b.row.losses;
        break;
      case 'pct':
        c = a.row.win_pct - b.row.win_pct;
        break;
      case 'games':
        c = a.row.games - b.row.games;
        break;
    }
    if (c !== 0) return c * sign;
    return a.index - b.index;
  });
  return out.map((x) => x.row);
}

/* ----------------------------------------------------------------- Games */

export type GameSort = 'newest' | 'oldest' | 'margin';

export const GAME_SORT_OPTIONS: Array<{ key: GameSort; label: string }> = [
  { key: 'newest', label: 'Newest first' },
  { key: 'oldest', label: 'Oldest first' },
  { key: 'margin', label: 'Biggest margin' },
];

function stamp(game: Game): number {
  const t = Date.parse(game.game_date);
  return Number.isNaN(t) ? 0 : t;
}

function margin(game: Game): number | null {
  if (game.winner_score == null || game.loser_score == null) return null;
  return game.winner_score - game.loser_score;
}

export function sortGames(games: Game[], sort: GameSort): Game[] {
  if (sort === 'newest') return games;
  const out = games.slice();
  if (sort === 'oldest') {
    out.sort((a, b) => stamp(a) - stamp(b) || a.id - b.id);
  } else {
    out.sort((a, b) => {
      const ma = margin(a);
      const mb = margin(b);
      if (ma == null && mb == null) return stamp(b) - stamp(a);
      if (ma == null) return 1;
      if (mb == null) return -1;
      return mb - ma || stamp(b) - stamp(a);
    });
  }
  return out;
}

/* --------------------------------------------------------- Game filters */

export type GameResult = 'any' | 'won' | 'lost';
export type GameRelation = 'either' | 'with' | 'against';

export type GameFilters = {
  player: string | null;
  /** Only meaningful with a player picked. */
  result: GameResult;
  /** A second player, combined with `relation` when a player is picked. */
  other: string | null;
  relation: GameRelation;
  /** Local dates as YYYY-MM-DD, inclusive. */
  from: string | null;
  to: string | null;
};

export const EMPTY_GAME_FILTERS: GameFilters = {
  player: null,
  result: 'any',
  other: null,
  relation: 'either',
  from: null,
  to: null,
};

export function activeGameFilterCount(f: GameFilters): number {
  return (
    (f.player ? 1 : 0) +
    (f.player && f.result !== 'any' ? 1 : 0) +
    (f.other ? 1 : 0) +
    (f.from || f.to ? 1 : 0)
  );
}

export function filterGames(games: Game[], f: GameFilters): Game[] {
  if (activeGameFilterCount(f) === 0) return games;
  return games.filter((game) => {
    const day = (game.game_date || '').slice(0, 10);
    if (f.from && day < f.from) return false;
    if (f.to && day > f.to) return false;

    const player = f.player;
    const other = f.other;
    if (player) {
      const pWin = game.winners.includes(player);
      const pLose = game.losers.includes(player);
      if (!pWin && !pLose) return false;
      if (f.result === 'won' && !pWin) return false;
      if (f.result === 'lost' && !pLose) return false;
      if (other) {
        const qWin = game.winners.includes(other);
        const qLose = game.losers.includes(other);
        if (f.relation === 'with' && !((pWin && qWin) || (pLose && qLose))) return false;
        if (f.relation === 'against' && !((pWin && qLose) || (pLose && qWin))) return false;
        if (f.relation === 'either' && !(qWin || qLose)) return false;
      }
    } else if (other) {
      if (!game.winners.includes(other) && !game.losers.includes(other)) return false;
    }
    return true;
  });
}

function pad2(n: number) {
  return String(n).padStart(2, '0');
}

export function toDateString(d: Date): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

export function fromDateString(s: string): Date {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function shortDate(s: string): string {
  return fromDateString(s).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export function dateRangeLabel(from: string | null, to: string | null): string {
  if (from && to) return `${shortDate(from)} to ${shortDate(to)}`;
  if (from) return `From ${shortDate(from)}`;
  if (to) return `Until ${shortDate(to)}`;
  return '';
}

export type QuickRange = { label: string; range: () => { from: string; to: string } };

export const QUICK_RANGES: QuickRange[] = [
  {
    label: 'This month',
    range: () => {
      const now = new Date();
      return {
        from: toDateString(new Date(now.getFullYear(), now.getMonth(), 1)),
        to: toDateString(now),
      };
    },
  },
  {
    label: 'Last 30 days',
    range: () => {
      const now = new Date();
      const from = new Date(now);
      from.setDate(from.getDate() - 30);
      return { from: toDateString(from), to: toDateString(now) };
    },
  },
  {
    label: 'Last 90 days',
    range: () => {
      const now = new Date();
      const from = new Date(now);
      from.setDate(from.getDate() - 90);
      return { from: toDateString(from), to: toDateString(now) };
    },
  },
  {
    label: 'This year',
    range: () => {
      const now = new Date();
      return { from: `${now.getFullYear()}-01-01`, to: toDateString(now) };
    },
  },
];


/* ----------------------------------------------- Standings for a date range */

/** Same rule the server uses: 5% of the games in view, at least 1. */
export function minGamesForStandings(totalGames: number): number {
  if (totalGames <= 0) return 1;
  return Math.max(1, Math.floor(totalGames * 0.05));
}

export function gamesInRange(games: Game[], from: string | null, to: string | null): Game[] {
  if (!from && !to) return games;
  return games.filter((game) => {
    const day = (game.game_date || '').slice(0, 10);
    if (from && day < from) return false;
    if (to && day > to) return false;
    return true;
  });
}

export type RangeStats = {
  minGames: number;
  totalGames: number;
  stats: PlayerStat[];
  occasional: PlayerStat[];
};

/** Port of the server's standings maths so a date range can be ranked on the phone. */
export function computeStatsFromGames(games: Game[]): RangeStats {
  const totals = new Map<string, { wins: number; losses: number; plus: number }>();
  const bump = (name: string) => {
    let t = totals.get(name);
    if (!t) {
      t = { wins: 0, losses: 0, plus: 0 };
      totals.set(name, t);
    }
    return t;
  };
  for (const game of games) {
    const diff = (game.winner_score || 0) - (game.loser_score || 0);
    for (const name of game.winners) {
      const t = bump(name);
      t.wins += 1;
      t.plus += diff;
    }
    for (const name of game.losers) {
      const t = bump(name);
      t.losses += 1;
      t.plus -= diff;
    }
  }
  const rows: PlayerStat[] = [];
  totals.forEach((t, player) => {
    const played = t.wins + t.losses;
    rows.push({
      player,
      wins: t.wins,
      losses: t.losses,
      games: played,
      win_pct: played ? Math.round((t.wins / played) * 10000) / 10000 : 0,
      plus_minus: t.plus,
    });
  });
  rows.sort(
    (a, b) =>
      b.win_pct - a.win_pct || b.wins - a.wins || (b.plus_minus ?? 0) - (a.plus_minus ?? 0),
  );
  const minGames = minGamesForStandings(games.length);
  const withRanks = (list: PlayerStat[]) => {
    const ranks = competitionRanks(list, 'standings');
    return list.map((row, i) => ({ ...row, rank: ranks[i] }));
  };
  const main = minGames <= 1 ? rows : rows.filter((r) => r.games >= minGames);
  const occasional = minGames <= 1 ? [] : rows.filter((r) => r.games < minGames);
  return { minGames, totalGames: games.length, stats: withRanks(main), occasional: withRanks(occasional) };
}
