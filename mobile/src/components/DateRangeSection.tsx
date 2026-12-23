import DateTimePicker from '@react-native-community/datetimepicker';
import React, { useMemo, useState } from 'react';
import { Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { QUICK_RANGES, fromDateString, shortDate, toDateString } from '../lib/listControls';
import { useThemeTokens } from '../lib/theme';

type Props = {
  from: string | null;
  to: string | null;
  onChange: (range: { from: string | null; to: string | null }) => void;
};

/** From/To date pickers plus one-tap ranges (this month, last 30 days…). */
export function DateRangeSection({ from, to, onChange }: Props) {
  const theme = useThemeTokens();
  const styles = useMemo(() => makeStyles(theme), [theme]);
  const { colors } = theme;
  const [open, setOpen] = useState<'from' | 'to' | null>(null);

  function field(which: 'from' | 'to', label: string) {
    const value = which === 'from' ? from : to;
    const isOpen = open === which;
    return (
      <View style={styles.cell}>
        <TouchableOpacity
          style={[styles.box, value ? { borderColor: colors.primary } : null]}
          onPress={() => setOpen(isOpen ? null : which)}
          accessibilityRole="button"
          accessibilityLabel={`${label} date${value ? `, ${shortDate(value)}` : ''}`}
        >
          <Text style={styles.boxLabel}>{label.toUpperCase()}</Text>
          <Text style={[styles.boxValue, !value && { color: colors.textMuted }]}>
            {value ? shortDate(value) : 'Any'}
          </Text>
        </TouchableOpacity>
        {isOpen ? (
          <DateTimePicker
            value={value ? fromDateString(value) : new Date()}
            mode="date"
            display={Platform.OS === 'ios' ? 'spinner' : 'default'}
            onChange={(event, next) => {
              if (Platform.OS === 'android') setOpen(null);
              if ((event.type === 'set' || Platform.OS === 'ios') && next) {
                const picked = toDateString(next);
                onChange(
                  which === 'from' ? { from: picked, to } : { from, to: picked },
                );
              }
            }}
          />
        ) : null}
      </View>
    );
  }

  return (
    <View>
      <View style={styles.row}>
        {field('from', 'From')}
        {field('to', 'To')}
      </View>
      <View style={styles.quick}>
        {QUICK_RANGES.map((r) => (
          <TouchableOpacity
            key={r.label}
            style={styles.chip}
            onPress={() => {
              setOpen(null);
              onChange(r.range());
            }}
            accessibilityRole="button"
          >
            <Text style={styles.chipText}>{r.label}</Text>
          </TouchableOpacity>
        ))}
        {from || to ? (
          <TouchableOpacity
            style={styles.chip}
            onPress={() => {
              setOpen(null);
              onChange({ from: null, to: null });
            }}
            accessibilityRole="button"
          >
            <Text style={[styles.chipText, { color: colors.primary }]}>Clear dates</Text>
          </TouchableOpacity>
        ) : null}
      </View>
    </View>
  );
}

function makeStyles(theme: ReturnType<typeof useThemeTokens>) {
  const { colors } = theme;
  const field = theme.isDark ? 'rgba(255,255,255,0.07)' : 'rgba(15,23,42,0.05)';
  const line = theme.isDark ? 'rgba(255,255,255,0.12)' : 'rgba(15,23,42,0.12)';
  return StyleSheet.create({
    row: { flexDirection: 'row', gap: 10 },
    cell: { flex: 1 },
    box: {
      minHeight: 52,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: line,
      backgroundColor: field,
      paddingHorizontal: 14,
      justifyContent: 'center',
    },
    boxLabel: { fontSize: 10, fontWeight: '800', color: colors.textMuted },
    boxValue: { fontSize: 14, fontWeight: '700', color: colors.text },
    quick: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
    chip: {
      minHeight: 36,
      paddingHorizontal: 14,
      borderRadius: 18,
      borderWidth: 1,
      borderColor: line,
      alignItems: 'center',
      justifyContent: 'center',
    },
    chipText: { fontSize: 12, fontWeight: '700', color: colors.text },
  });
}
