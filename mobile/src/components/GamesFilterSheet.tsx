import DateTimePicker from '@react-native-community/datetimepicker';
import { X } from 'phosphor-react-native';
import React, { useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import { spacing } from '../constants/theme';
import {
  EMPTY_GAME_FILTERS,
  QUICK_RANGES,
  fromDateString,
  shortDate,
  toDateString,
  type GameFilters,
  type GameRelation,
  type GameResult,
} from '../lib/listControls';
import { useThemeTokens } from '../lib/theme';

type Props = {
  visible: boolean;
  filters: GameFilters;
  onChange: (next: GameFilters) => void;
  onClose: () => void;
  players: string[];
  /** Games the current filters leave, or null while the full year is still loading. */
  resultCount: number | null;
};

type Theme = ReturnType<typeof useThemeTokens>;

export function GamesFilterSheet({
  visible,
  filters,
  onChange,
  onClose,
  players,
  resultCount,
}: Props) {
  const theme = useThemeTokens();
  const styles = useMemo(() => makeStyles(theme), [theme]);
  const { colors } = theme;
  const [picker, setPicker] = useState<'player' | 'other' | null>(null);
  const [query, setQuery] = useState('');
  const [dateOpen, setDateOpen] = useState<'from' | 'to' | null>(null);
  const set = (patch: Partial<GameFilters>) => onChange({ ...filters, ...patch });
  const onPrimary = theme.id === 'classic' ? '#121820' : '#FFFFFF';

  function openPicker(which: 'player' | 'other') {
    setQuery('');
    setPicker(picker === which ? null : which);
  }

  function pickName(which: 'player' | 'other', name: string | null) {
    if (which === 'player') {
      set(
        name
          ? { player: name, other: filters.other === name ? null : filters.other }
          : { player: null, result: 'any', other: null, relation: 'either' },
      );
    } else {
      set({ other: name, relation: name ? filters.relation : 'either' });
    }
    setPicker(null);
  }

  const q = query.trim().toLowerCase();
  const names = players
    .filter((n) => (picker === 'other' ? n !== filters.player : true))
    .filter((n) => !q || n.toLowerCase().includes(q))
    .slice(0, 40);

  function segmented<T extends string>(
    options: Array<{ key: T; label: string }>,
    value: T,
    onSelect: (key: T) => void,
    label: string,
  ) {
    return (
      <View style={styles.segment} accessibilityRole="radiogroup" accessibilityLabel={label}>
        {options.map((o) => {
          const on = o.key === value;
          return (
            <TouchableOpacity
              key={o.key}
              style={[styles.segBtn, on && { backgroundColor: colors.primary }]}
              onPress={() => onSelect(o.key)}
              accessibilityRole="radio"
              accessibilityState={{ selected: on }}
            >
              <Text style={[styles.segText, on && { color: onPrimary }]}>{o.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
    );
  }

  function nameRow(which: 'player' | 'other', value: string | null, placeholder: string) {
    return (
      <>
        <TouchableOpacity
          style={[styles.pick, value ? { borderColor: colors.primary } : null]}
          onPress={() => openPicker(which)}
          accessibilityRole="button"
          accessibilityLabel={`${placeholder}${value ? `, ${value}` : ''}`}
        >
          <Text style={[styles.pickText, !value && { color: colors.textMuted }]} numberOfLines={1}>
            {value ?? placeholder}
          </Text>
          {value ? (
            <TouchableOpacity
              onPress={() => pickName(which, null)}
              hitSlop={10}
              accessibilityLabel={`Clear ${placeholder}`}
            >
              <X size={16} color={colors.textMuted} weight="bold" />
            </TouchableOpacity>
          ) : null}
        </TouchableOpacity>
        {picker === which ? (
          <View style={styles.list}>
            <TextInput
              style={styles.search}
              value={query}
              onChangeText={setQuery}
              placeholder="Search by name"
              placeholderTextColor={colors.textMuted}
              autoCorrect={false}
              autoCapitalize="none"
              autoFocus
            />
            {names.map((name) => (
              <TouchableOpacity
                key={name}
                style={styles.listRow}
                onPress={() => pickName(which, name)}
                accessibilityRole="button"
              >
                <Text style={styles.listText}>{name}</Text>
              </TouchableOpacity>
            ))}
            {names.length === 0 ? <Text style={styles.hint}>No one matches.</Text> : null}
          </View>
        ) : null}
      </>
    );
  }

  function dateField(which: 'from' | 'to', label: string) {
    const value = filters[which];
    const open = dateOpen === which;
    return (
      <View style={styles.dateCell}>
        <TouchableOpacity
          style={[styles.dateBox, value ? { borderColor: colors.primary } : null]}
          onPress={() => setDateOpen(open ? null : which)}
          accessibilityRole="button"
          accessibilityLabel={`${label} date${value ? `, ${shortDate(value)}` : ''}`}
        >
          <Text style={styles.dateLabel}>{label.toUpperCase()}</Text>
          <Text style={[styles.dateValue, !value && { color: colors.textMuted }]}>
            {value ? shortDate(value) : 'Any'}
          </Text>
        </TouchableOpacity>
        {open ? (
          <DateTimePicker
            value={value ? fromDateString(value) : new Date()}
            mode="date"
            display={Platform.OS === 'ios' ? 'spinner' : 'default'}
            onChange={(event, next) => {
              if (Platform.OS === 'android') setDateOpen(null);
              if (event.type === 'set' || Platform.OS === 'ios') {
                if (next) set({ [which]: toDateString(next) } as Partial<GameFilters>);
              }
            }}
          />
        ) : null}
      </View>
    );
  }

  const results: Array<{ key: GameResult; label: string }> = [
    { key: 'any', label: 'Any' },
    { key: 'won', label: 'Won' },
    { key: 'lost', label: 'Lost' },
  ];
  const relations: Array<{ key: GameRelation; label: string }> = [
    { key: 'either', label: 'Either' },
    { key: 'with', label: 'With' },
    { key: 'against', label: 'Against' },
  ];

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
            <Text style={styles.title}>Filter games</Text>
            <TouchableOpacity onPress={() => onChange(EMPTY_GAME_FILTERS)} hitSlop={8}>
              <Text style={styles.clear}>Clear all</Text>
            </TouchableOpacity>
          </View>

          <ScrollView
            style={styles.scroll}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <Text style={styles.label}>Player</Text>
            {nameRow('player', filters.player, 'Any player')}

            {filters.player ? (
              <>
                <Text style={styles.label}>Result for {filters.player}</Text>
                {segmented(results, filters.result, (result) => set({ result }), 'Result')}

                <Text style={styles.label}>Played with or against</Text>
                {nameRow('other', filters.other, 'Anyone')}
                {filters.other
                  ? <View style={styles.gap}>
                      {segmented(relations, filters.relation, (relation) => set({ relation }), 'Relation')}
                    </View>
                  : null}
              </>
            ) : null}

            <Text style={styles.label}>Dates</Text>
            <View style={styles.dateRow}>
              {dateField('from', 'From')}
              {dateField('to', 'To')}
            </View>
            <View style={styles.quick}>
              {QUICK_RANGES.map((r) => (
                <TouchableOpacity
                  key={r.label}
                  style={styles.quickChip}
                  onPress={() => set(r.range())}
                  accessibilityRole="button"
                >
                  <Text style={styles.quickText}>{r.label}</Text>
                </TouchableOpacity>
              ))}
              {filters.from || filters.to ? (
                <TouchableOpacity
                  style={styles.quickChip}
                  onPress={() => set({ from: null, to: null })}
                  accessibilityRole="button"
                >
                  <Text style={[styles.quickText, { color: colors.primary }]}>Clear dates</Text>
                </TouchableOpacity>
              ) : null}
            </View>
          </ScrollView>

          <TouchableOpacity
            style={[styles.apply, { backgroundColor: colors.primary }]}
            onPress={onClose}
            activeOpacity={0.85}
          >
            <Text style={[styles.applyText, { color: onPrimary }]}>
              {resultCount == null
                ? 'Show games'
                : `Show ${resultCount} ${resultCount === 1 ? 'game' : 'games'}`}
            </Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

function makeStyles(theme: Theme) {
  const { colors } = theme;
  const field = theme.isDark ? 'rgba(255,255,255,0.07)' : 'rgba(15,23,42,0.05)';
  const line = theme.isDark ? 'rgba(255,255,255,0.12)' : 'rgba(15,23,42,0.12)';
  return StyleSheet.create({
    scrim: { ...StyleSheet.absoluteFill, backgroundColor: colors.scrim },
    kav: { flex: 1, justifyContent: 'flex-end' },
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
    scroll: { flexGrow: 0 },
    label: {
      marginTop: 18,
      marginBottom: 8,
      fontSize: 12,
      fontWeight: '800',
      letterSpacing: 0.6,
      textTransform: 'uppercase',
      color: colors.textMuted,
    },
    gap: { marginTop: 10 },
    pick: {
      minHeight: 48,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: line,
      backgroundColor: field,
      paddingHorizontal: 14,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
    },
    pickText: { flex: 1, fontSize: 15, fontWeight: '700', color: colors.text },
    list: {
      marginTop: 8,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: line,
      backgroundColor: field,
      padding: 6,
    },
    search: {
      height: 44,
      paddingHorizontal: 10,
      fontSize: 15,
      fontWeight: '600',
      color: colors.text,
    },
    listRow: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 10, borderRadius: 10 },
    listText: { fontSize: 15, fontWeight: '600', color: colors.text },
    hint: { padding: 10, fontSize: 13, color: colors.textMuted },
    segment: { flexDirection: 'row', padding: 4, gap: 4, borderRadius: 14, backgroundColor: field },
    segBtn: { flex: 1, height: 40, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
    segText: { fontSize: 14, fontWeight: '800', color: colors.text },
    dateRow: { flexDirection: 'row', gap: 10 },
    dateCell: { flex: 1 },
    dateBox: {
      minHeight: 52,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: line,
      backgroundColor: field,
      paddingHorizontal: 14,
      justifyContent: 'center',
    },
    dateLabel: { fontSize: 10, fontWeight: '800', color: colors.textMuted },
    dateValue: { fontSize: 14, fontWeight: '700', color: colors.text },
    quick: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
    quickChip: {
      minHeight: 36,
      paddingHorizontal: 14,
      borderRadius: 18,
      borderWidth: 1,
      borderColor: line,
      alignItems: 'center',
      justifyContent: 'center',
    },
    quickText: { fontSize: 12, fontWeight: '700', color: colors.text },
    apply: {
      marginTop: 16,
      height: 54,
      borderRadius: 16,
      alignItems: 'center',
      justifyContent: 'center',
    },
    applyText: { fontSize: 16, fontWeight: '800' },
  });
}
