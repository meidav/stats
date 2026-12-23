import { ArrowsDownUp, Check, SlidersHorizontal, X } from 'phosphor-react-native';
import React, { useMemo } from 'react';
import { Modal, Pressable, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { spacing } from '../constants/theme';
import { useThemeTokens } from '../lib/theme';

type Theme = ReturnType<typeof useThemeTokens>;

export type ToolbarChip = { key: string; label: string; onRemove: () => void };

type Props = {
  /** Muted line on the left, e.g. "Sorted by Win %". */
  summary?: string;
  /** Omit to hide the filter button. */
  filterCount?: number;
  onFilter?: () => void;
  sortActive?: boolean;
  onSort: () => void;
  chips?: ToolbarChip[];
  onClearAll?: () => void;
};

function useStyles(theme: Theme) {
  return useMemo(() => makeStyles(theme), [theme]);
}

/** Filter + sort circle buttons with an active-filter badge and removable chips. */
export function ListToolbar({
  summary,
  filterCount,
  onFilter,
  sortActive,
  onSort,
  chips = [],
  onClearAll,
}: Props) {
  const theme = useThemeTokens();
  const styles = useStyles(theme);
  const { colors } = theme;
  return (
    <View style={styles.wrap}>
      <View style={styles.row}>
        <Text style={styles.summary} numberOfLines={1}>
          {summary ?? ''}
        </Text>
        {onFilter ? (
          <TouchableOpacity
            style={[styles.circle, (filterCount ?? 0) > 0 && styles.circleOn]}
            onPress={onFilter}
            accessibilityRole="button"
            accessibilityLabel={
              (filterCount ?? 0) > 0 ? `Filter, ${filterCount} active` : 'Filter'
            }
            activeOpacity={0.8}
          >
            <SlidersHorizontal size={20} color={colors.primary} weight="bold" />
            {(filterCount ?? 0) > 0 ? (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{filterCount}</Text>
              </View>
            ) : null}
          </TouchableOpacity>
        ) : null}
        <TouchableOpacity
          style={[styles.circle, sortActive && styles.circleOn]}
          onPress={onSort}
          accessibilityRole="button"
          accessibilityLabel="Sort"
          activeOpacity={0.8}
        >
          <ArrowsDownUp size={20} color={colors.primary} weight="bold" />
        </TouchableOpacity>
      </View>
      {chips.length > 0 ? (
        <View style={styles.chips}>
          {chips.map((chip) => (
            <TouchableOpacity
              key={chip.key}
              style={styles.chip}
              onPress={chip.onRemove}
              accessibilityRole="button"
              accessibilityLabel={`Remove filter ${chip.label}`}
              activeOpacity={0.8}
            >
              <Text style={styles.chipText}>{chip.label}</Text>
              <X size={13} color={colors.primary} weight="bold" />
            </TouchableOpacity>
          ))}
          {chips.length > 1 && onClearAll ? (
            <TouchableOpacity onPress={onClearAll} hitSlop={8} style={styles.clear}>
              <Text style={styles.clearText}>Clear all</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

type SortMenuProps<K extends string> = {
  visible: boolean;
  title?: string;
  options: Array<{ key: K; label: string }>;
  selected: K;
  onSelect: (key: K) => void;
  onClose: () => void;
};

export function SortMenu<K extends string>({
  visible,
  title = 'Sort by',
  options,
  selected,
  onSelect,
  onClose,
}: SortMenuProps<K>) {
  const theme = useThemeTokens();
  const styles = useStyles(theme);
  const { colors } = theme;
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.scrim} onPress={onClose}>
        <Pressable style={styles.menu} onPress={() => {}}>
          <Text style={styles.menuTitle}>{title}</Text>
          {options.map((option) => {
            const on = option.key === selected;
            return (
              <TouchableOpacity
                key={option.key}
                style={[styles.menuRow, on && styles.menuRowOn]}
                onPress={() => {
                  onSelect(option.key);
                  onClose();
                }}
                accessibilityRole="menuitem"
                accessibilityState={{ selected: on }}
                activeOpacity={0.8}
              >
                <Text style={styles.menuLabel}>{option.label}</Text>
                {on ? <Check size={18} color={colors.primary} weight="bold" /> : null}
              </TouchableOpacity>
            );
          })}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

function makeStyles(theme: Theme) {
  const { colors } = theme;
  const line = theme.isDark ? 'rgba(255,255,255,0.14)' : 'rgba(15,23,42,0.14)';
  const fill = theme.isDark ? 'rgba(255,255,255,0.07)' : 'rgba(255,255,255,0.5)';
  return StyleSheet.create({
    wrap: { marginBottom: spacing.sm },
    row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: 4 },
    summary: { flex: 1, fontSize: 12, fontWeight: '600', color: colors.textMuted },
    circle: {
      width: 44,
      height: 44,
      borderRadius: 22,
      borderWidth: 1,
      borderColor: line,
      backgroundColor: fill,
      alignItems: 'center',
      justifyContent: 'center',
    },
    circleOn: { borderColor: colors.primary },
    badge: {
      position: 'absolute',
      top: -3,
      right: -3,
      minWidth: 18,
      height: 18,
      paddingHorizontal: 4,
      borderRadius: 9,
      backgroundColor: colors.primary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    badgeText: {
      fontSize: 11,
      fontWeight: '800',
      color: theme.id === 'classic' ? '#121820' : '#FFFFFF',
    },
    chips: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      alignItems: 'center',
      gap: 8,
      marginTop: spacing.sm,
      paddingHorizontal: 4,
    },
    chip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      minHeight: 32,
      paddingHorizontal: 12,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: `${colors.primary}88`,
      backgroundColor: `${colors.primary}22`,
    },
    chipText: { fontSize: 12, fontWeight: '700', color: colors.text },
    clear: { minHeight: 32, justifyContent: 'center', paddingHorizontal: 4 },
    clearText: { fontSize: 12, fontWeight: '700', color: colors.primary },
    scrim: {
      flex: 1,
      backgroundColor: colors.scrim,
      justifyContent: 'center',
      paddingHorizontal: spacing.lg,
    },
    menu: {
      width: '100%',
      maxWidth: 360,
      alignSelf: 'center',
      borderRadius: 20,
      padding: 8,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
    },
    menuTitle: {
      paddingHorizontal: 12,
      paddingTop: 10,
      paddingBottom: 6,
      fontSize: 12,
      fontWeight: '800',
      letterSpacing: 0.6,
      textTransform: 'uppercase',
      color: colors.textMuted,
    },
    menuRow: {
      minHeight: 48,
      paddingHorizontal: 12,
      borderRadius: 12,
      flexDirection: 'row',
      alignItems: 'center',
    },
    menuRowOn: { backgroundColor: `${colors.primary}22` },
    menuLabel: { flex: 1, fontSize: 15, fontWeight: '700', color: colors.text },
  });
}
