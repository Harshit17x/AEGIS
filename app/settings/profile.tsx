import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Alert, StyleSheet, Text } from 'react-native';
import { AegisButton } from '../../components/AegisButton';
import { AegisInput } from '../../components/AegisInput';
import { GlassCard } from '../../components/GlassCard';
import { PageHeading } from '../../components/page-heading';
import { ScreenContainer } from '../../components/ScreenContainer';
import { Spacing, Typography } from '../../constants/theme';
import { useSafety } from '../../context/SafetyContext';
import { useAuth } from '../../context/AuthContext';

export default function UserProfileScreen() {
  const router = useRouter();
  const { liveSession, activeSOS, stopLiveSharing } = useSafety();
  const [signOutError, setSignOutError] = useState('');
  const { user, profile, updateProfile, signOut } = useAuth();
  const [displayName, setDisplayName] = useState(
    profile?.displayName || user?.displayName || ''
  );
  const [phone, setPhone] = useState(profile?.phone || '');
  const [bloodGroup, setBloodGroup] = useState(profile?.bloodGroup || '');
  const [medicalNotes, setMedicalNotes] = useState(profile?.medicalNotes || '');
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    try {
      await updateProfile({
        displayName: displayName.trim(),
        phone: phone.trim(),
        bloodGroup: bloodGroup.trim(),
        medicalNotes: medicalNotes.trim(),
      });
      Alert.alert('Saved', 'Your profile has been updated.');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unable to save profile.';
      Alert.alert('Error', msg);
    } finally {
      setSaving(false);
    }
  };

  const handleSignOut = async () => {
    setSaving(true);
    setSignOutError('');
    try {
      if (liveSession) await stopLiveSharing();
      await signOut();
      router.replace('/(auth)/login');
    } catch (err) {
      setSignOutError(err instanceof Error ? err.message : 'Could not sign out. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScreenContainer>
      <PageHeading title="User Profile" />

      <GlassCard style={styles.card}>
        <Text style={styles.emailText}>{user?.email || 'Not signed in'}</Text>
        <AegisInput
          label="Full Name"
          value={displayName}
          onChangeText={setDisplayName}
        />
        <AegisInput
          label="Phone Number"
          value={phone}
          onChangeText={setPhone}
          keyboardType="phone-pad"
        />
        <AegisInput
          label="Blood Group (Optional)"
          placeholder="e.g., O+"
          value={bloodGroup}
          onChangeText={setBloodGroup}
        />
        <AegisInput
          label="Emergency Medical Notes (Optional)"
          placeholder="Allergies or conditions"
          value={medicalNotes}
          onChangeText={setMedicalNotes}
          multiline
        />
        <AegisButton
          title="Save Profile"
          onPress={handleSave}
          loading={saving}
          icon="save-outline"
        />
      </GlassCard>

      {activeSOS?.shareUrl && (
        <Text style={styles.emailText}>Signing out pauses GPS updates. The SOS link stays available until the incident ends or the link expires.</Text>
      )}
      {signOutError ? <Text accessibilityRole="alert">{signOutError}</Text> : null}
      <AegisButton
        title={liveSession ? 'Stop trip sharing and sign out' : 'Sign Out'}
        disabled={saving}
        onPress={handleSignOut}
        variant="dangerOutline"
        icon="log-out-outline"
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: Spacing.md,
  },
  emailText: {
    ...Typography.body,
  },
});
