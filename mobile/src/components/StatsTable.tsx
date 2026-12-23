import React, { useMemo } from 'react';
import { StyleSheet, Text, TouchableOpacity, useWindowDimensions, View } from 'react-native';

import { GlassCard } from './GlassCard';
import { spacing } from '../constants/theme';
import { formatPlusMinus, winPctColor } from '../lib/names';
import { competitionRanks } from '../lib/ranks';
import type { SortDir, StatSortKey } from '../lib/listControls';
import { useThemeTokens } from '../lib/theme';
import type { PlayerStat } from '../types';

type Props = {
  title?: string;
  stats: PlayerStat[];
  showPlusMinus?: boolean;
  onPlayerPress?: (player: string) => void;
  /** Real standings ranks by player. Needed once rows are re-sorted. */
  ranks?: Map<string, number | null>;
  sortKey?: StatSortKey;
  sortDir?: SortDir;
  /** When set, column headers become sort buttons. */
  onSort?: (key: StatSortKey) => void;
};

function useTableLayout() {
  const { width } = useWindowDimensions();
  const compact = width < 640;
  return {
    headerSize: compact ? 10 : 12,
    cellSize: compact ? 13 : 15,
    rankWidth: compact ? 38 : 48,
    statWidth: compact ? 28 : 36,
    pctWidth: compact ? 26 : 34,
    trailingWidth: compact ? 34 : 44,
    rowPadH: compact ? 10 : 16,
    rowPadV: compact ? 8 : 10,
  };
}

export function StatsTable({
  title,
  stats,
  showPlusMinus = true,
  onPlayerPress,
  ranks: rankMap,
  sortKey,
  sortDir,
  onSort,
}: Props) {
  const theme = useThemeTokens();
  const styles = useMemo(() => makeStyles(theme), [theme]);
  const layout = useTableLayout();
  const { colors } = theme;
  if (stats.length === 0) return null;

  const ranks = competitionRanks(stats, 'standings');
  const displayRanks = stats.map((row, index) =>
    rankMap ? (rankMap.get(row.player) ?? '–') : (row.rank ?? ranks[index]),
  );

  function HeaderCell({
    label,
    k,
    style,
    color,
    align,
  }: {
    label: string;
    k: StatSortKey;
    style: object;
    color?: string;
    align?: 'left' | 'center';
  }) {
    const active = sortKey === k;
    const tint = active ? colors.primary : color;
    const text = (
      <Text
        style={[
          styles.th,
          { fontSize: layout.headerSize, color: tint ?? colors.textMuted },
          align === 'left' && { textAlign: 'left' },
        ]}
        numberOfLines={1}
      >
        {label}
        {active ? (sortDir === 'asc' ? ' ▲' : ' ▼') : ''}
      </Text>
    );
    if (!onSort) return <View style={style}>{text}</View>;
    return (
      <TouchableOpacity
        style={[style, styles.headerTap]}
        onPress={() => onSort(k)}
        accessibilityRole="button"
        accessibilityLabel={`Sort by ${label}`}
        hitSlop={{ top: 8, bottom: 8 }}
      >
        {text}
      </TouchableOpacity>
    );
  }

  const rankStyle = [styles.rank, { width: layout.rankWidth }];
  const statStyle = [styles.stat, { width: layout.statWidth }];
  const pctStyle = [styles.stat, { width: layout.pctWidth }];
  const trailingStyle = [styles.stat, { width: layout.trailingWidth }];
  const rowPad = { paddingHorizontal: layout.rowPadH, paddingVertical: layout.rowPadV };
  const headerPad = { paddingHorizontal: layout.rowPadH };

  return (
    <View style={styles.wrap}>
      {title ? <Text style={styles.title}>{title}</Text> : null}
      <GlassCard style={styles.card}>
        <View style={[styles.headerRow, headerPad]}>
          <HeaderCell label="#" k="rank" style={rankStyle} />
          <HeaderCell label="Player" k="name" style={styles.player} align="left" />
          <HeaderCell label="W" k="wins" style={statStyle} color={colors.win} />
          <HeaderCell label="L" k="losses" style={statStyle} color={colors.loss} />
          <HeaderCell label="%" k="pct" style={pctStyle} color={colors.neutral} />
          {showPlusMinus ? (
            <HeaderCell label="+/-" k="games" style={trailingStyle} color={colors.neutral} />
          ) : (
            <HeaderCell label="G" k="games" style={trailingStyle} color={colors.neutral} />
          )}
        </View>
        {stats.map((row, index) => (
          <View key={row.player} style={[styles.dataRow, rowPad, index % 2 === 1 && styles.altRow]}>
            <Text style={[styles.td, rankStyle, { fontSize: layout.cellSize }]}>
              {displayRanks[index]}
            </Text>
            {onPlayerPress ? (
              <TouchableOpacity style={styles.player} onPress={() => onPlayerPress(row.player)}>
                <Text style={[styles.playerName, { fontSize: layout.cellSize }]}>{row.player}</Text>
              </TouchableOpacity>
            ) : (
              <View style={styles.player}>
                <Text
                  style={[
                    styles.playerName,
                    { fontSize: layout.cellSize, textDecorationLine: 'none' },
                  ]}
                >
                  {row.player}
                </Text>
              </View>
            )}
            <Text style={[styles.td, statStyle, { fontSize: layout.cellSize, color: colors.win }]}>
              {row.wins}
            </Text>
            <Text style={[styles.td, statStyle, { fontSize: layout.cellSize, color: colors.loss }]}>
              {row.losses}
            </Text>
            <Text
              style={[
                styles.td,
                pctStyle,
                { fontSize: layout.cellSize, color: winPctColor(row.win_pct, colors) },
              ]}
            >
              {(row.win_pct * 100).toFixed(0)}
            </Text>
            {showPlusMinus ? (
              <Text
                style={[
                  styles.td,
                  trailingStyle,
                  {
                    fontSize: layout.cellSize,
                    color:
                      (row.plus_minus ?? 0) > 0
                        ? colors.win
                        : (row.plus_minus ?? 0) < 0
                          ? colors.loss
                          : colors.neutral,
                  },
                ]}
              >
                {formatPlusMinus(row.plus_minus ?? 0)}
              </Text>
            ) : (
              <Text
                style={[styles.td, trailingStyle, { fontSize: layout.cellSize, color: colors.neutral }]}
              >
                {row.games}
              </Text>
            )}
          </View>
        ))}
      </GlassCard>
    </View>
  );
}

function makeStyles(theme: ReturnType<typeof useThemeTokens>) {
  const { colors } = theme;
  return StyleSheet.create({
    wrap: {
      marginBottom: 0,
    },
    title: {
      fontSize: 13,
      fontWeight: '800',
      letterSpacing: 0.6,
      textTransform: 'uppercase',
      color: colors.text,
      marginBottom: spacing.sm,
      paddingHorizontal: 4,
    },
    card: {
      paddingVertical: spacing.sm,
      overflow: 'hidden',
    },
    headerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingBottom: spacing.sm,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: colors.fieldBorder,
    },
    dataRow: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    altRow: {
      backgroundColor: theme.isDark ? 'rgba(255,255,255,0.04)' : 'rgba(37, 99, 235, 0.06)',
    },
    headerTap: {
      minHeight: 32,
      justifyContent: 'center',
    },
    th: {
      textAlign: 'center',
      fontWeight: '800',
      letterSpacing: 0.3,
      textTransform: 'uppercase',
      color: colors.textMuted,
    },
    td: {
      fontWeight: '700',
      fontVariant: ['tabular-nums'],
      color: colors.text,
    },
    rank: {
      flexShrink: 0,
      color: colors.textMuted,
      textAlign: 'center',
    },
    player: {
      flex: 1,
      minWidth: 0,
      paddingRight: 6,
    },
    playerHeader: {
      color: colors.textMuted,
    },
    playerName: {
      fontWeight: '700',
      color: colors.primary,
      textDecorationLine: 'underline',
      textDecorationColor: theme.isDark ? `${colors.primary}66` : 'rgba(37, 99, 235, 0.35)',
    },
    stat: {
      flexShrink: 0,
      textAlign: 'center',
    },
  });
}
