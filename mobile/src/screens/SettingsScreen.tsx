import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { LinearGradient } from 'expo-linear-gradient';
import * as ImagePicker from 'expo-image-picker';
import { Camera, Globe, Info, Palette, Question } from 'phosphor-react-native';
import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Linking,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import { ErrorBanner } from '../components/ErrorBanner';
import { ScreenHeader, useHeaderContentInset } from '../components/ScreenHeader';
import { ScreenScaffold } from '../components/ScreenScaffold';
import { SecondaryButton } from '../components/SecondaryButton';
import { SettingsGroup, SettingsRow } from '../components/SettingsList';
import { SignOut, Warning } from '../components/icons';
import { APP_DOMAIN, APP_URL, SUPPORT_EMAIL, SUPPORT_MAILTO } from '../constants/brand';
import { spacing } from '../constants/theme';
import { ApiError, api } from '../lib/api';
import { appVersionLabel } from '../lib/appVersion';
import { useAuth } from '../lib/auth';
import { useTheme } from '../lib/theme';
import type { SettingsStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<SettingsStackParamList, 'SettingsHome'>;

function StatTile({
  value,
  label,
  styles,
}: {
  value: string;
  label: string;
  styles: ReturnType<typeof makeStyles>;
}) {
  return (
    <View style={styles.tile}>
      <Text style={styles.tileValue} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
        {value}
      </Text>
      <Text style={styles.tileLabel}>{label}</Text>
    </View>
  );
}

export function SettingsScreen({ navigation }: Props) {
  const { user, token, logout, deleteAccount, updateUser, refreshUser } = useAuth();
  const [avatarBusy, setAvatarBusy] = useState(false);
  const [avatarError, setAvatarError] = useState('');
  const [counts, setCounts] = useState<{ leagues: number; games: number; owned: number } | null>(null);
  const { theme } = useTheme();
  const styles = useMemo(() => makeStyles(theme), [theme]);
  const headerInset = useHeaderContentInset();
  const [signOutOpen, setSignOutOpen] = useState(false);
  const [deleteStep, setDeleteStep] = useState<0 | 1 | 2>(0);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const email = user?.email || user?.username || '';
  const displayName =
    user?.display_name || user?.first_name || (email ? email.split('@')[0] : 'Your account');
  const initial = (displayName.trim()[0] || '?').toUpperCase();
  const joined = useMemo(() => {
    const raw = user?.created_at;
    if (!raw) return null;
    const date = new Date(raw.replace(' ', 'T') + 'Z');
    if (Number.isNaN(date.getTime())) return null;
    const month = date.toLocaleDateString(undefined, { month: 'short' });
    return `${month} '${String(date.getFullYear()).slice(-2)}`;
  }, [user?.created_at]);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    api
      .getMyLeagues(token)
      .then(({ leagues }) => {
        if (cancelled) return;
        setCounts({
          leagues: leagues.length,
          games: leagues.reduce((sum, l) => sum + (l.game_count ?? 0), 0),
          owned: leagues.filter((l) => l.role === 'owner').length,
        });
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [token]);

  useEffect(() => {
    void refreshUser();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function chooseAvatar() {
    if (!token) return;
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      setAvatarError('Allow photo access in Settings to choose a profile picture.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.4,
      base64: true,
    });
    if (result.canceled || !result.assets?.[0]) return;
    const asset = result.assets[0];
    if (!asset.base64) {
      setAvatarError('Could not read that photo. Try another image.');
      return;
    }
    setAvatarBusy(true);
    setAvatarError('');
    try {
      const mime = asset.mimeType || 'image/jpeg';
      const { user: next } = await api.setAvatar(token, `data:${mime};base64,${asset.base64}`);
      await updateUser(next);
    } catch (err) {
      setAvatarError(err instanceof ApiError ? err.message : 'Could not save your photo');
    } finally {
      setAvatarBusy(false);
    }
  }

  async function removeAvatar() {
    if (!token) return;
    setAvatarBusy(true);
    setAvatarError('');
    try {
      const { user: next } = await api.removeAvatar(token);
      await updateUser(next);
    } catch (err) {
      setAvatarError(err instanceof ApiError ? err.message : 'Could not remove your photo');
    } finally {
      setAvatarBusy(false);
    }
  }

  function openAvatarMenu() {
    if (avatarBusy) return;
    const buttons: Array<{ text: string; style?: 'cancel' | 'destructive'; onPress?: () => void }> = [
      { text: user?.avatar_url ? 'Choose a new photo' : 'Choose a photo', onPress: () => void chooseAvatar() },
    ];
    if (user?.avatar_url) {
      buttons.push({ text: 'Remove photo', style: 'destructive', onPress: () => void removeAvatar() });
    }
    buttons.push({ text: 'Cancel', style: 'cancel' });
    Alert.alert('Profile photo', undefined, buttons);
  }

  function closeDelete() {
    if (deleting) return;
    setDeleteStep(0);
    setDeleteError('');
  }

  async function confirmDelete() {
    if (deleteStep === 1) {
      setDeleteStep(2);
      return;
    }
    setDeleting(true);
    setDeleteError('');
    try {
      await deleteAccount();
      setDeleteStep(0);
    } catch (err) {
      setDeleteError(err instanceof ApiError ? err.message : 'Could not delete account');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <ScreenScaffold edgeHeader>
      <ScreenHeader title="Settings" />
      <ScrollView
        style={styles.container}
        contentContainerStyle={[styles.content, { paddingTop: headerInset + spacing.sm }]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.hero}>
          <TouchableOpacity
            onPress={openAvatarMenu}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel="Change profile photo"
          >
            {user?.avatar_url ? (
              <Image source={{ uri: user.avatar_url }} style={styles.heroAvatar} />
            ) : (
              <LinearGradient
                colors={[theme.colors.primary, '#A78BFA']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.heroAvatar}
              >
                <Text style={styles.heroInitial}>{initial}</Text>
              </LinearGradient>
            )}
            <View style={styles.cameraBadge}>
              {avatarBusy ? (
                <ActivityIndicator size="small" color={theme.colors.text} />
              ) : (
                <Camera size={15} color={theme.colors.text} weight="bold" />
              )}
            </View>
          </TouchableOpacity>
          {avatarError ? <Text style={styles.avatarError}>{avatarError}</Text> : null}
          <Text style={styles.heroName} numberOfLines={1}>{displayName}</Text>
          {email ? <Text style={styles.heroEmail} numberOfLines={1}>{email}</Text> : null}
          <View style={styles.tiles}>
            <StatTile value={counts ? String(counts.leagues) : '-'} label="Leagues" styles={styles} />
            <StatTile value={counts ? String(counts.games) : '-'} label="Games" styles={styles} />
            {joined ? (
              <StatTile value={joined} label="Joined" styles={styles} />
            ) : (
              <StatTile value={counts ? String(counts.owned) : '-'} label="Owned" styles={styles} />
            )}
          </View>
        </View>

        <SettingsGroup title="Preferences">
          <SettingsRow
            label="Appearance"
            Icon={Palette}
            tint="#7C3AED"
            value={theme.label}
            onPress={() => navigation.navigate('Appearance')}
          />
        </SettingsGroup>

        <SettingsGroup title="Support">
          <SettingsRow
            label="Help and feedback"
            Icon={Question}
            tint="#2563EB"
            value={SUPPORT_EMAIL}
            onPress={() => Linking.openURL(SUPPORT_MAILTO)}
          />
          <SettingsRow
            label="Website"
            Icon={Globe}
            tint="#0F766E"
            value={APP_DOMAIN}
            onPress={() => Linking.openURL(APP_URL)}
          />
        </SettingsGroup>

        <SettingsGroup title="About">
          <SettingsRow
            label="About and updates"
            Icon={Info}
            tint="#475569"
            value={appVersionLabel().replace('Version ', '')}
            onPress={() => navigation.navigate('About')}
          />
        </SettingsGroup>

        <View style={styles.groupGap}>
          <TouchableOpacity
            style={styles.signOutCard}
            onPress={() => setSignOutOpen(true)}
            activeOpacity={0.8}
            accessibilityRole="button"
          >
            <SignOut size={18} color={theme.colors.text} weight="bold" />
            <Text style={styles.signOutText}>Sign out</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          style={styles.deleteLink}
          onPress={() => setDeleteStep(1)}
          accessibilityRole="button"
          hitSlop={8}
        >
          <Text style={styles.deleteLinkText}>Delete account</Text>
        </TouchableOpacity>
      </ScrollView>

      <Modal visible={signOutOpen} transparent animationType="fade" onRequestClose={() => setSignOutOpen(false)}>
        <Pressable style={styles.scrim} onPress={() => setSignOutOpen(false)}>
          <Pressable style={styles.modalWrap} onPress={() => {}}>
            <LinearGradient
              colors={[...theme.gradients.modal]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.modalCard}
            >
              <View style={styles.modalHeader}>
                <SignOut size={26} color={theme.colors.primaryDark} />
                <Text style={styles.modalTitle}>Sign out?</Text>
              </View>
              <Text style={styles.modalBody}>
                You will need to sign in again to access your leagues.
              </Text>
              <View style={styles.modalActions}>
                <SecondaryButton
                  label="Cancel"
                  onPress={() => setSignOutOpen(false)}
                  style={styles.modalAction}
                />
                <TouchableOpacity
                  style={styles.modalAction}
                  onPress={async () => {
                    setSignOutOpen(false);
                    await logout();
                  }}
                  activeOpacity={0.85}
                >
                  <LinearGradient
                    colors={[...theme.gradients.button]}
                    start={{ x: 0, y: 0.5 }}
                    end={{ x: 1, y: 0.5 }}
                    style={styles.confirmButton}
                  >
                    <Text style={styles.confirmText}>Sign out</Text>
                  </LinearGradient>
                </TouchableOpacity>
              </View>
            </LinearGradient>
          </Pressable>
        </Pressable>
      </Modal>

      <Modal visible={deleteStep > 0} transparent animationType="fade" onRequestClose={closeDelete}>
        <Pressable style={styles.deleteScrim} onPress={closeDelete}>
          <Pressable style={styles.modalWrap} onPress={() => {}}>
            <LinearGradient
              colors={[...theme.gradients.modalDanger]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.modalCard}
            >
              <View style={styles.modalHeader}>
                <Warning size={28} color="#9F1239" weight="fill" />
                <Text style={[styles.modalTitle, styles.deleteTitle]}>
                  {deleteStep === 1 ? 'Delete your account?' : 'Permanently delete everything?'}
                </Text>
              </View>
              <Text style={[styles.modalBody, styles.deleteBody]}>
                {deleteStep === 1
                  ? 'This removes your PlayTracker account. Leagues you own (and their games) will be deleted. Memberships in other leagues will be removed. This cannot be undone.'
                  : 'Final step: your account and owned league data will be permanently deleted. There is no way to get them back.'}
              </Text>
              {deleteError ? <ErrorBanner message={deleteError} /> : null}
              <View style={styles.modalActions}>
                <SecondaryButton
                  label="Keep account"
                  onPress={closeDelete}
                  disabled={deleting}
                  style={styles.modalAction}
                />
                <TouchableOpacity
                  style={styles.modalAction}
                  onPress={confirmDelete}
                  disabled={deleting}
                  activeOpacity={0.85}
                >
                  <View style={[styles.deleteConfirm, deleting && styles.deleteConfirmDisabled]}>
                    {deleting ? (
                      <ActivityIndicator color="#fff" />
                    ) : (
                      <Text style={styles.confirmText}>
                        {deleteStep === 1 ? 'Delete' : 'Delete everything'}
                      </Text>
                    )}
                  </View>
                </TouchableOpacity>
              </View>
            </LinearGradient>
          </Pressable>
        </Pressable>
      </Modal>
    </ScreenScaffold>
  );
}

function makeStyles(theme: ReturnType<typeof useTheme>['theme']) {
  const { colors } = theme;
  // Soft glass instead of solid white so light themes keep the screen gradient.
  const cardBg = theme.isDark
    ? theme.glassLight.backgroundColor
    : 'rgba(255, 255, 255, 0.34)';
  const cardBorder = theme.isDark
    ? theme.glassLight.borderColor
    : 'rgba(15, 23, 42, 0.1)';
  return StyleSheet.create({
    container: { flex: 1 },
    content: {
      paddingHorizontal: spacing.lg,
      paddingTop: 2,
      paddingBottom: 120,
      gap: spacing.sm,
    },
    hero: { alignItems: 'center', paddingTop: spacing.sm, paddingBottom: spacing.xs },
    heroAvatar: {
      width: 96,
      height: 96,
      borderRadius: 48,
      alignItems: 'center',
      justifyContent: 'center',
    },
    cameraBadge: {
      position: 'absolute',
      right: -2,
      bottom: -2,
      width: 30,
      height: 30,
      borderRadius: 15,
      backgroundColor: colors.surface,
      borderWidth: 2,
      borderColor: colors.background,
      alignItems: 'center',
      justifyContent: 'center',
    },
    avatarError: { marginTop: 8, fontSize: 13, color: colors.danger ?? '#E5484D', textAlign: 'center' },
    heroInitial: { fontSize: 44, fontWeight: '800', color: '#10151F' },
    heroName: { marginTop: 14, fontSize: 24, fontWeight: '800', color: colors.text },
    heroEmail: { marginTop: 4, fontSize: 14, color: colors.textMuted },
    tiles: { flexDirection: 'row', gap: 10, marginTop: spacing.md, alignSelf: 'stretch' },
    tile: {
      flex: 1,
      borderRadius: 18,
      borderWidth: 1,
      borderColor: cardBorder,
      backgroundColor: cardBg,
      paddingVertical: 14,
      alignItems: 'center',
    },
    tileValue: { fontSize: 22, fontWeight: '800', color: colors.text, alignSelf: 'stretch', textAlign: 'center', paddingHorizontal: 8 },
    tileLabel: { marginTop: 2, fontSize: 13, fontWeight: '600', color: colors.textMuted },
    groupGap: { marginTop: spacing.md + 6 },
    signOutCard: {
      minHeight: 54,
      borderRadius: 18,
      borderWidth: 1,
      borderColor: cardBorder,
      backgroundColor: cardBg,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 10,
    },
    signOutText: { fontSize: 15, fontWeight: '800', color: colors.text },
    deleteLink: {
      marginTop: spacing.sm,
      minHeight: 44,
      alignItems: 'center',
      justifyContent: 'center',
    },
    deleteLinkText: { fontSize: 13, fontWeight: '700', color: colors.danger },
    scrim: {
      flex: 1,
      backgroundColor: colors.scrim,
      justifyContent: 'center',
      paddingHorizontal: spacing.lg,
    },
    deleteScrim: {
      flex: 1,
      backgroundColor: 'rgba(127, 29, 29, 0.48)',
      justifyContent: 'center',
      paddingHorizontal: spacing.lg,
    },
    modalWrap: {
      width: '100%',
      maxWidth: 400,
      alignSelf: 'center',
    },
    modalCard: {
      borderRadius: 20,
      padding: spacing.lg,
      borderWidth: 1,
      borderColor: colors.border,
    },
    modalHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 10,
      marginBottom: spacing.sm,
    },
    modalTitle: {
      fontSize: 20,
      fontWeight: '800',
      color: colors.cardTitle,
    },
    deleteTitle: {
      color: '#7F1D1D',
      flexShrink: 1,
    },
    modalBody: {
      fontSize: 15,
      lineHeight: 22,
      color: colors.cardBody,
      textAlign: 'center',
      marginBottom: spacing.lg,
    },
    deleteBody: {
      color: '#9F1239',
    },
    modalActions: {
      flexDirection: 'row',
      gap: spacing.sm,
    },
    modalAction: {
      flex: 1,
      minWidth: 0,
    },
    confirmButton: {
      borderRadius: 12,
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: 52,
    },
    confirmText: {
      color: '#fff',
      fontWeight: '700',
      fontSize: 16,
    },
    deleteConfirm: {
      borderRadius: 12,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: '#9F1239',
      minHeight: 52,
    },
    deleteConfirmDisabled: {
      opacity: 0.7,
    },
  });
}
