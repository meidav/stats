import type { Game, PlayerStat } from '../types';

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
};

export const EMPTY_STAT_FILTERS: StatFilters = {
  query: '',
  minGames: 0,
  winningOnly: false,
  includeOccasional: false,
};

export function activeStatFilterCount(f: StatFilters): number {
  return (
    (f.query.trim() ? 1 : 0) +
    (f.minGames > 0 ? 1 : 0) +
    (f.winningOnly ? 1 : 0) +
    (f.includeOccasional ? 1 : 0)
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
