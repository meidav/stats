import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Check } from 'phosphor-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { ScreenHeader, useHeaderContentInset } from '../components/ScreenHeader';
import { ScreenScaffold } from '../components/ScreenScaffold';
import { spacing, type AppTheme, type ThemeId } from '../constants/theme';
import { useTheme } from '../lib/theme';
import type { SettingsStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<SettingsStackParamList, 'Appearance'>;

const PREVIEW_ROWS = [
  { rank: 1, name: 'Dana', record: '12 W · 3 L' },
  { rank: 2, name: 'Arbel', record: '10 W · 5 L' },
  { rank: 3, name: 'Noa', record: '7 W · 8 L' },
];

export function AppearanceScreen({ navigation }: Props) {
  const { theme, themeId, setThemeId, themes } = useTheme();
  const styles = useMemo(() => makeStyles(theme), [theme]);
  const headerInset = useHeaderContentInset();
  const { colors } = theme;

  return (
    <ScreenScaffold edgeHeader>
      <ScreenHeader title="Appearance" onBack={() => navigation.goBack()} />
      <ScrollView
        style={styles.container}
        contentContainerStyle={[styles.content, { paddingTop: headerInset + spacing.sm }]}
      >
        <View style={styles.preview} accessible accessibilityLabel="Theme preview">
          <View style={styles.previewHead}>
            <Text style={styles.previewTitle}>Tuesday Padel</Text>
            <Text style={styles.previewTag}>PREVIEW</Text>
          </View>
          {PREVIEW_ROWS.map((r, i) => (
            <View key={r.name} style={[styles.previewRow, i > 0 && styles.previewRowDivided]}>
              <View style={[styles.rank, i === 0 && { backgroundColor: colors.primary }]}>
                <Text style={[styles.rankText, i === 0 && { color: '#FFFFFF' }]}>{r.rank}</Text>
              </View>
              <Text style={styles.previewName}>{r.name}</Text>
              <Text style={styles.previewRecord}>{r.record}</Text>
            </View>
          ))}
        </View>

        <Text style={styles.section}>Theme</Text>
        <View style={styles.list}>
          {themes.map((item) => {
            const selected = item.id === themeId;
            return (
              <TouchableOpacity
                key={item.id}
                style={[styles.themeRow, selected && styles.themeRowOn]}
                onPress={() => setThemeId(item.id as ThemeId)}
                activeOpacity={0.85}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                accessibilityLabel={`${item.label}. ${item.summary}`}
              >
                <LinearGradient
                  colors={
                    item.isDark
                      ? [item.gradients.screen[0], item.colors.surface, item.colors.primary]
                      : [...item.gradients.screen]
                  }
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={[
                    styles.swatch,
                    {
                      borderColor: item.isDark
                        ? 'rgba(255,255,255,0.38)'
                        : 'rgba(15,23,42,0.18)',
                    },
                  ]}
                />
                <View style={styles.themeText}>
                  <Text style={styles.themeLabel}>{item.label}</Text>
                  <Text style={styles.themeSummary}>{item.summary}</Text>
                </View>
                {selected ? <Check size={22} color={colors.primary} weight="bold" /> : null}
              </TouchableOpacity>
            );
          })}
        </View>
        <Text style={styles.hint}>Saved on this device.</Text>
      </ScrollView>
    </ScreenScaffold>
  );
}

function makeStyles(theme: AppTheme) {
  const { colors } = theme;
  const cardBg = theme.isDark ? theme.glassLight.backgroundColor : 'rgba(255, 255, 255, 0.4)';
  const cardBorder = theme.isDark ? theme.glassLight.borderColor : 'rgba(15, 23, 42, 0.1)';
  return StyleSheet.create({
    container: { flex: 1 },
    content: { paddingHorizontal: spacing.md, paddingBottom: 120, gap: spacing.sm },
    preview: {
      borderRadius: 20,
      borderWidth: 1,
      borderColor: cardBorder,
      backgroundColor: cardBg,
      padding: spacing.md,
    },
    previewHead: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 6,
    },
    previewTitle: { fontSize: 15, fontWeight: '800', color: colors.text },
    previewTag: { fontSize: 11, fontWeight: '800', letterSpacing: 0.4, color: colors.primary },
    previewRow: { height: 40, flexDirection: 'row', alignItems: 'center', gap: 12 },
    previewRowDivided: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: cardBorder },
    rank: {
      width: 24,
      height: 24,
      borderRadius: 12,
      alignItems: 'center',
      justifyContent: 'center',
    },
    rankText: { fontSize: 12, fontWeight: '800', color: colors.textMuted },
    previewName: { flex: 1, fontSize: 14, fontWeight: '700', color: colors.text },
    previewRecord: { fontSize: 13, fontWeight: '600', color: colors.textMuted },
    section: {
      marginTop: spacing.md,
      paddingHorizontal: 6,
      fontSize: 12,
      fontWeight: '800',
      letterSpacing: 0.6,
      textTransform: 'uppercase',
      color: colors.textMuted,
    },
    list: { gap: spacing.sm },
    themeRow: {
      minHeight: 64,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: cardBorder,
      backgroundColor: cardBg,
      paddingHorizontal: 14,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 14,
    },
    themeRowOn: { borderColor: colors.primary, borderWidth: 2 },
    swatch: { width: 40, height: 40, borderRadius: 20, borderWidth: 1 },
    themeText: { flex: 1, gap: 2 },
    themeLabel: { fontSize: 15, fontWeight: '800', color: colors.text },
    themeSummary: { fontSize: 12, color: colors.textMuted },
    hint: { paddingHorizontal: 6, fontSize: 12, color: colors.textMuted },
  });
}
