import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { ArrowDown, Check, FileText, ShieldCheck, Warning } from 'phosphor-react-native';
import * as Updates from 'expo-updates';
import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import { PlayTrackerLogo } from '../components/PlayTrackerLogo';
import { ScreenHeader, useHeaderContentInset } from '../components/ScreenHeader';
import { ScreenScaffold } from '../components/ScreenScaffold';
import { InfoRow, SettingsGroup, SettingsRow } from '../components/SettingsList';
import { APP_NAME, APP_TAGLINE, APP_URL } from '../constants/brand';
import { spacing, type AppTheme } from '../constants/theme';
import { appVersionLabel } from '../lib/appVersion';
import { trackEvent } from '../lib/posthog';
import { useThemeTokens } from '../lib/theme';
import type { SettingsStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<SettingsStackParamList, 'About'>;

type Phase = 'idle' | 'checking' | 'downloading' | 'current' | 'error';

export function AboutScreen({ navigation }: Props) {
  const theme = useThemeTokens();
  const styles = useMemo(() => makeStyles(theme), [theme]);
  const headerInset = useHeaderContentInset();
  const { isUpdatePending } = Updates.useUpdates();
  const [phase, setPhase] = useState<Phase>('idle');

  const enabled = Updates.isEnabled;
  const busy = phase === 'checking' || phase === 'downloading';

  async function checkNow() {
    if (!enabled || busy) return;
    setPhase('checking');
    try {
      const check = await Updates.checkForUpdateAsync();
      if (!check.isAvailable) {
        setPhase('current');
        return;
      }
      setPhase('downloading');
      const fetched = await Updates.fetchUpdateAsync();
      trackEvent('app_update_downloaded', { source: 'settings' });
      setPhase(fetched.isNew || fetched.isRollBackToEmbedded ? 'idle' : 'current');
    } catch {
      setPhase('error');
    }
  }

  async function restart() {
    trackEvent('app_update_applied', { source: 'settings' });
    try {
      await Updates.reloadAsync();
    } catch {
      setPhase('error');
    }
  }

  let status: { title: string; body: string; tone: 'ok' | 'info' | 'warn' };
  if (!enabled) {
    status = {
      title: 'Updates are off',
      body: 'This is a development build, so over-the-air updates do not apply.',
      tone: 'warn',
    };
  } else if (isUpdatePending) {
    status = {
      title: 'Update ready',
      body: 'Restart PlayTracker to apply it.',
      tone: 'info',
    };
  } else if (phase === 'checking') {
    status = { title: 'Checking for updates', body: 'This only takes a moment.', tone: 'info' };
  } else if (phase === 'downloading') {
    status = { title: 'Downloading update', body: 'Hang tight.', tone: 'info' };
  } else if (phase === 'error') {
    status = {
      title: 'Could not check',
      body: 'Check your connection and try again.',
      tone: 'warn',
    };
  } else {
    status = {
      title: 'You are up to date',
      body: phase === 'current' ? 'You have the latest version.' : 'PlayTracker checks on launch.',
      tone: 'ok',
    };
  }

  const dotColor =
    status.tone === 'ok'
      ? theme.colors.success
      : status.tone === 'warn'
        ? theme.colors.danger
        : theme.colors.primary;
  const StatusIcon = status.tone === 'ok' ? Check : status.tone === 'warn' ? Warning : ArrowDown;

  const updateId = Updates.updateId ? Updates.updateId.slice(0, 8) : 'Built-in';

  return (
    <ScreenScaffold edgeHeader>
      <ScreenHeader title="About" onBack={() => navigation.goBack()} />
      <ScrollView
        style={styles.container}
        contentContainerStyle={[styles.content, { paddingTop: headerInset + spacing.md }]}
      >
        <View style={styles.brand}>
          <PlayTrackerLogo size={84} />
          <Text style={styles.brandName}>{APP_NAME}</Text>
          <Text style={styles.brandTag}>{APP_TAGLINE}</Text>
        </View>

        <View style={styles.statusCard}>
          <View style={styles.statusRow}>
            <View style={[styles.statusDot, { backgroundColor: dotColor }]}>
              {busy ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <StatusIcon size={18} color="#FFFFFF" weight="bold" />
              )}
            </View>
            <View style={styles.statusText}>
              <Text style={styles.statusTitle}>{status.title}</Text>
              <Text style={styles.statusBody}>{status.body}</Text>
            </View>
          </View>
          {isUpdatePending ? (
            <TouchableOpacity style={styles.primaryButton} onPress={restart} activeOpacity={0.85}>
              <Text style={styles.primaryText}>Restart to update</Text>
            </TouchableOpacity>
          ) : enabled ? (
            <TouchableOpacity
              style={[styles.secondaryButton, busy && styles.disabled]}
              onPress={checkNow}
              disabled={busy}
              activeOpacity={0.85}
            >
              <Text style={styles.secondaryText}>Check for updates</Text>
            </TouchableOpacity>
          ) : null}
        </View>

        <SettingsGroup>
          <InfoRow label="Version" value={appVersionLabel().replace('Version ', '')} />
          <InfoRow label="Update channel" value={Updates.channel || 'None'} />
          <InfoRow label="Runtime" value={Updates.runtimeVersion || 'n/a'} />
          <InfoRow label="Update ID" value={updateId} />
        </SettingsGroup>

        <SettingsGroup>
          <SettingsRow
            label="Privacy policy"
            Icon={ShieldCheck}
            tint="#475569"
            onPress={() => Linking.openURL(`${APP_URL}/privacy`)}
          />
          <SettingsRow
            label="Terms of use"
            Icon={FileText}
            tint="#475569"
            onPress={() => Linking.openURL(`${APP_URL}/terms`)}
          />
        </SettingsGroup>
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
    content: { paddingHorizontal: spacing.md, paddingBottom: 120 },
    brand: { alignItems: 'center', gap: 4 },
    brandName: { marginTop: 8, fontSize: 20, fontWeight: '800', color: colors.text },
    brandTag: { fontSize: 13, fontWeight: '600', color: colors.textMuted },
    statusCard: {
      marginTop: spacing.lg,
      borderRadius: 18,
      borderWidth: 1,
      borderColor: cardBorder,
      backgroundColor: cardBg,
      padding: spacing.md,
      gap: spacing.md,
    },
    statusRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    statusDot: {
      width: 36,
      height: 36,
      borderRadius: 18,
      alignItems: 'center',
      justifyContent: 'center',
    },
    statusText: { flex: 1, gap: 2 },
    statusTitle: { fontSize: 15, fontWeight: '800', color: colors.text },
    statusBody: { fontSize: 12, color: colors.textMuted },
    primaryButton: {
      height: 46,
      borderRadius: 12,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.primary,
    },
    primaryText: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },
    secondaryButton: {
      height: 46,
      borderRadius: 12,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1,
      borderColor: cardBorder,
    },
    secondaryText: { color: colors.text, fontSize: 14, fontWeight: '700' },
    disabled: { opacity: 0.5 },
  });
}
