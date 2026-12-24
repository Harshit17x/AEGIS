import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { AegisButton } from '../../components/AegisButton';
import { AegisInput } from '../../components/AegisInput';
import { GlassCard } from '../../components/GlassCard';
import { ScreenContainer } from '../../components/ScreenContainer';
import { Spacing, Typography } from '../../constants/theme';
import { useAuth } from '../../context/AuthContext';

export default function UserProfileScreen() {
  const router = useRouter();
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
    await signOut();
    router.replace('/(auth)/login');
  };

  return (
    <ScreenContainer>
      <View style={styles.header}>
        <Text style={styles.title}>User Profile</Text>
        <AegisButton
          title="Back"
          onPress={() => router.back()}
          variant="ghost"
          style={styles.backBtn}
        />
      </View>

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

      <AegisButton
        title="Sign Out"
        onPress={handleSignOut}
        variant="dangerOutline"
        icon="log-out-outline"
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    ...Typography.h1,
  },
  backBtn: {
    minHeight: 36,
    paddingHorizontal: Spacing.sm,
  },
  card: {
    gap: Spacing.md,
  },
  emailText: {
    ...Typography.body,
  },
});
