import { CaretRight } from 'phosphor-react-native';
import React, { useMemo } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { spacing, type AppTheme } from '../constants/theme';
import { useThemeTokens } from '../lib/theme';

export type SettingsRowProps = {
  label: string;
  /** Phosphor icon component. */
  Icon: React.ComponentType<{ size?: number; color?: string; weight?: 'regular' | 'bold' | 'fill' }>;
  tint: string;
  value?: string;
  onPress?: () => void;
  /** Hide the chevron for rows that are informational only. */
  showChevron?: boolean;
};

function cardColors(theme: AppTheme) {
  return {
    bg: theme.isDark ? theme.glassLight.backgroundColor : 'rgba(255, 255, 255, 0.4)',
    border: theme.isDark ? theme.glassLight.borderColor : 'rgba(15, 23, 42, 0.1)',
    divider: theme.isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(15, 23, 42, 0.08)',
  };
}

/** iOS-style inset group: small caps title above a rounded card of rows. */
export function SettingsGroup({
  title,
  children,
}: {
  title?: string;
  children: React.ReactNode;
}) {
  const theme = useThemeTokens();
  const styles = useMemo(() => makeStyles(theme), [theme]);
  const rows = React.Children.toArray(children);
  return (
    <View style={styles.group}>
      {title ? <Text style={styles.groupTitle}>{title}</Text> : null}
      <View style={styles.card}>
        {rows.map((child, i) => (
          <View key={i} style={i > 0 ? styles.divided : undefined}>
            {child}
          </View>
        ))}
      </View>
    </View>
  );
}

export function SettingsRow({
  label,
  Icon,
  tint,
  value,
  onPress,
  showChevron = true,
}: SettingsRowProps) {
  const theme = useThemeTokens();
  const styles = useMemo(() => makeStyles(theme), [theme]);
  const body = (
    <View style={styles.row}>
      <View style={[styles.iconTile, { backgroundColor: tint }]}>
        <Icon size={18} color="#FFFFFF" weight="bold" />
      </View>
      <Text style={styles.label} numberOfLines={1}>
        {label}
      </Text>
      {value ? (
        <Text style={styles.value} numberOfLines={1}>
          {value}
        </Text>
      ) : null}
      {onPress && showChevron ? (
        <CaretRight size={16} color={theme.colors.textMuted} weight="bold" />
      ) : null}
    </View>
  );
  if (!onPress) return body;
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.7}
      accessibilityRole="button"
      accessibilityLabel={value ? `${label}, ${value}` : label}
    >
      {body}
    </TouchableOpacity>
  );
}

/** Plain label/value line for read-only info (version, build…). */
export function InfoRow({ label, value }: { label: string; value: string }) {
  const theme = useThemeTokens();
  const styles = useMemo(() => makeStyles(theme), [theme]);
  return (
    <View style={styles.infoRow}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value} selectable numberOfLines={1}>
        {value}
      </Text>
    </View>
  );
}

function makeStyles(theme: AppTheme) {
  const { colors } = theme;
  const c = cardColors(theme);
  return StyleSheet.create({
    group: { marginTop: spacing.md + 6 },
    groupTitle: {
      paddingHorizontal: 6,
      paddingBottom: 8,
      fontSize: 12,
      fontWeight: '800',
      letterSpacing: 0.6,
      textTransform: 'uppercase',
      color: colors.textMuted,
    },
    card: {
      borderRadius: 18,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.bg,
      overflow: 'hidden',
    },
    divided: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.divider },
    row: {
      minHeight: 54,
      paddingHorizontal: 14,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
    },
    iconTile: {
      width: 32,
      height: 32,
      borderRadius: 9,
      alignItems: 'center',
      justifyContent: 'center',
    },
    label: { flex: 1, fontSize: 15, fontWeight: '700', color: colors.text },
    value: { maxWidth: '45%', fontSize: 13, fontWeight: '600', color: colors.textMuted },
    infoRow: {
      minHeight: 50,
      paddingHorizontal: 16,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
    },
  });
}
