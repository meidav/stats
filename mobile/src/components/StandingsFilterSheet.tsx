import { Minus, Plus } from 'phosphor-react-native';
import React, { useMemo } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import { DateRangeSection } from './DateRangeSection';
import { spacing } from '../constants/theme';
import { EMPTY_STAT_FILTERS, type StatFilters } from '../lib/listControls';
import { useThemeTokens } from '../lib/theme';

type Props = {
  visible: boolean;
  filters: StatFilters;
  onChange: (next: StatFilters) => void;
  onClose: () => void;
  /** Highest games count in the pool, caps the stepper. */
  maxGames: number;
  /** Rows the current filters leave, for the apply button. Null while loading. */
  resultCount: number | null;
  rankCutoff: number;
  /** Hide the occasional toggle when there are no occasional players. */
  hasOccasional: boolean;
};

export function StandingsFilterSheet({
  visible,
  filters,
  onChange,
  onClose,
  maxGames,
  resultCount,
  rankCutoff,
  hasOccasional,
}: Props) {
  const theme = useThemeTokens();
  const styles = useMemo(() => makeStyles(theme), [theme]);
  const { colors } = theme;
  const set = (patch: Partial<StatFilters>) => onChange({ ...filters, ...patch });
  const minLabel = filters.minGames > 0 ? String(filters.minGames) : 'Any';
  const trackOn = colors.primary;

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.scrim} onPress={onClose} accessibilityLabel="Close filters" />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.kav}
        pointerEvents="box-none"
      >
        <View style={styles.sheet}>
          <View style={styles.grabber} />
          <View style={styles.titleRow}>
            <Text style={styles.title}>Filter standings</Text>
            <TouchableOpacity onPress={() => onChange(EMPTY_STAT_FILTERS)} hitSlop={8}>
              <Text style={styles.clear}>Clear all</Text>
            </TouchableOpacity>
          </View>

          <ScrollView
            style={styles.scroll}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
          <Text style={styles.label}>Dates</Text>
          <DateRangeSection
            from={filters.from}
            to={filters.to}
            onChange={(range) => set(range)}
          />
          {filters.from || filters.to ? (
            <Text style={styles.hint}>Standings are recalculated from games in this range.</Text>
          ) : null}

          <Text style={styles.label}>Player</Text>
          <TextInput
            style={styles.input}
            value={filters.query}
            onChangeText={(query) => set({ query })}
            placeholder="Search by name"
            placeholderTextColor={colors.textMuted}
            autoCorrect={false}
            autoCapitalize="none"
            returnKeyType="done"
            accessibilityLabel="Search by player name"
          />

          <Text style={styles.label}>Minimum games</Text>
          <View style={styles.stepper}>
            <TouchableOpacity
              style={styles.stepBtn}
              onPress={() => set({ minGames: Math.max(0, filters.minGames - 1) })}
              accessibilityLabel="Decrease minimum games"
              hitSlop={6}
            >
              <Minus size={20} color={colors.text} weight="bold" />
            </TouchableOpacity>
            <Text style={styles.stepValue}>{minLabel}</Text>
            <TouchableOpacity
              style={styles.stepBtn}
              onPress={() => set({ minGames: Math.min(maxGames, filters.minGames + 1) })}
              accessibilityLabel="Increase minimum games"
              hitSlop={6}
            >
              <Plus size={20} color={colors.text} weight="bold" />
            </TouchableOpacity>
          </View>
          {rankCutoff > 1 ? (
            <Text style={styles.hint}>Ranked players need {rankCutoff}+ games.</Text>
          ) : null}

          <View style={styles.card}>
            {hasOccasional ? (
              <View style={styles.switchRow}>
                <View style={styles.switchText}>
                  <Text style={styles.switchLabel}>Include occasional players</Text>
                  <Text style={styles.hint}>Add people under the rank cutoff to this table</Text>
                </View>
                <Switch
                  value={filters.includeOccasional}
                  onValueChange={(includeOccasional) => set({ includeOccasional })}
                  trackColor={{ true: trackOn, false: 'rgba(120,130,150,0.4)' }}
                  accessibilityLabel="Include occasional players"
                />
              </View>
            ) : null}
            <View style={[styles.switchRow, hasOccasional && styles.divided]}>
              <View style={styles.switchText}>
                <Text style={styles.switchLabel}>Winning record only</Text>
                <Text style={styles.hint}>Hide players under 50%</Text>
              </View>
              <Switch
                value={filters.winningOnly}
                onValueChange={(winningOnly) => set({ winningOnly })}
                trackColor={{ true: trackOn, false: 'rgba(120,130,150,0.4)' }}
                accessibilityLabel="Winning record only"
              />
            </View>
          </View>

          </ScrollView>

          <TouchableOpacity style={styles.apply} onPress={onClose} activeOpacity={0.85}>
            <Text style={styles.applyText}>
              {resultCount == null
                ? 'Show players'
                : `Show ${resultCount} ${resultCount === 1 ? 'player' : 'players'}`}
            </Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

function makeStyles(theme: ReturnType<typeof useThemeTokens>) {
  const { colors } = theme;
  const field = theme.isDark ? 'rgba(255,255,255,0.07)' : 'rgba(15,23,42,0.05)';
  const line = theme.isDark ? 'rgba(255,255,255,0.12)' : 'rgba(15,23,42,0.12)';
  return StyleSheet.create({
    scrim: { ...StyleSheet.absoluteFill, backgroundColor: colors.scrim },
    kav: { flex: 1, justifyContent: 'flex-end' },
    scroll: { flexGrow: 0 },
    sheet: {
      maxHeight: '90%',
      borderTopLeftRadius: 28,
      borderTopRightRadius: 28,
      backgroundColor: colors.surface,
      borderTopWidth: 1,
      borderColor: colors.border,
      paddingHorizontal: spacing.lg - 4,
      paddingTop: 12,
      paddingBottom: 34,
    },
    grabber: {
      alignSelf: 'center',
      width: 40,
      height: 5,
      borderRadius: 3,
      backgroundColor: line,
      marginBottom: 12,
    },
    titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    title: { fontSize: 18, fontWeight: '800', color: colors.text },
    clear: { fontSize: 14, fontWeight: '700', color: colors.primary, paddingVertical: 8 },
    label: {
      marginTop: 18,
      marginBottom: 8,
      fontSize: 12,
      fontWeight: '800',
      letterSpacing: 0.6,
      textTransform: 'uppercase',
      color: colors.textMuted,
    },
    input: {
      height: 48,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: line,
      backgroundColor: field,
      paddingHorizontal: 14,
      fontSize: 15,
      fontWeight: '600',
      color: colors.text,
    },
    stepper: { flexDirection: 'row', alignItems: 'center', gap: 16 },
    stepBtn: {
      width: 48,
      height: 48,
      borderRadius: 24,
      borderWidth: 1,
      borderColor: line,
      backgroundColor: field,
      alignItems: 'center',
      justifyContent: 'center',
    },
    stepValue: {
      minWidth: 56,
      textAlign: 'center',
      fontSize: 22,
      fontWeight: '800',
      color: colors.primary,
    },
    hint: { marginTop: 4, fontSize: 12, color: colors.textMuted },
    card: {
      marginTop: 18,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: line,
      backgroundColor: field,
    },
    switchRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      minHeight: 60,
      paddingHorizontal: 16,
      paddingVertical: 8,
    },
    divided: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: line },
    switchText: { flex: 1 },
    switchLabel: { fontSize: 15, fontWeight: '700', color: colors.text },
    apply: {
      marginTop: 20,
      height: 54,
      borderRadius: 16,
      backgroundColor: colors.primary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    applyText: {
      fontSize: 16,
      fontWeight: '800',
      color: theme.id === 'classic' ? '#121820' : '#FFFFFF',
    },
  });
}
