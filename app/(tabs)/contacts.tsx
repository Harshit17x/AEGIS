import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { AegisButton } from '../../components/AegisButton';
import { AegisInput } from '../../components/AegisInput';
import { GlassCard } from '../../components/GlassCard';
import { ScreenContainer } from '../../components/ScreenContainer';
import { StatusBadge } from '../../components/StatusBadge';
import { Colors, Radii, Spacing, Typography } from '../../constants/theme';
import { useAuth } from '../../context/AuthContext';
import { useSafety } from '../../context/SafetyContext';
import {
  createEmergencyContact,
  deleteEmergencyContact,
  updateEmergencyContact,
} from '../../services/firebase/firestore';
import { EmergencyContact } from '../../types';
import {
  isValidPhoneNumber,
  normalizePhoneNumber,
} from '../../utils/validation';

export default function EmergencyContactsScreen() {
  const { user } = useAuth();
  const { contacts } = useSafety();

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<EmergencyContact | null>(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [relationship, setRelationship] = useState('Family');
  const [isPrimary, setIsPrimary] = useState(false);
  const [notifySms, setNotifySms] = useState(true);
  const [notifyPush, setNotifyPush] = useState(true);
  const [shareLiveLocation, setShareLiveLocation] = useState(false);
  const [error, setError] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [saving, setSaving] = useState(false);

  const openCreate = () => {
    setEditing(null);
    setName('');
    setPhone('');
    setRelationship('Family');
    setIsPrimary(contacts.length === 0);
    setNotifySms(true);
    setNotifyPush(true);
    setShareLiveLocation(false);
    setError('');
    setDeleting(false);
    setModalOpen(true);
  };

  const openEdit = (contact: EmergencyContact) => {
    setEditing(contact);
    setName(contact.name);
    setPhone(contact.phone);
    setRelationship(contact.relationship);
    setIsPrimary(contact.isPrimary);
    setNotifySms(contact.notifySms);
    setNotifyPush(contact.notifyPush);
    setShareLiveLocation(contact.shareLiveLocation === true);
    setError('');
    setDeleting(false);
    setModalOpen(true);
  };

  const handleSave = async () => {
    if (!user) {
      setError('Please sign in to manage emergency contacts.');
      return;
    }
    if (name.trim().length < 2) {
      setError('Enter a name with at least two characters.');
      return;
    }
    if (!isValidPhoneNumber(phone)) {
      setError('Enter a phone number with 7 to 15 digits.');
      return;
    }

    setError('');
    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        phone: normalizePhoneNumber(phone),
        relationship: relationship.trim() || 'Trusted Contact',
        isPrimary,
        notifySms,
        notifyPush,
        shareLiveLocation,
      };

      if (editing) {
        await updateEmergencyContact(user.uid, editing.id, payload);
      } else {
        await createEmergencyContact(user.uid, payload);
      }
      setModalOpen(false);
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : 'Failed to save contact.';
      setError(msg);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!editing || saving) return;
    setError('');
    setSaving(true);
    try {
      await deleteEmergencyContact(editing.id);
      setModalOpen(false);
    } catch {
      setError('Could not remove this contact. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScreenContainer>
      <View style={styles.header}>
        <View style={styles.contactInfo}>
          <Text style={styles.title}>Trusted contacts</Text>
          <Text style={styles.subtitle}>Choose who gets your SOS alerts.</Text>
        </View>
        {user && contacts.length > 0 && (
          <AegisButton
            title="Add"
            onPress={openCreate}
            icon="add"
            style={styles.addBtn}
          />
        )}
      </View>

      {contacts.length === 0 ? (
        <GlassCard style={styles.emptyCard}>
          <Ionicons name="people-outline" size={38} color={Colors.textMuted} />
          <Text style={styles.emptyTitle}>No contacts yet</Text>
          <Text style={styles.emptySub}>
            Add at least one trusted contact so SOS alerts and live location
            links have a recipient.
          </Text>
          <AegisButton
            title={user ? 'Add first contact' : 'Sign in to add contacts'}
            onPress={user ? openCreate : () => router.push('/(auth)/login')}
            icon="person-add"
          />
        </GlassCard>
      ) : (
        contacts.map((contact) => (
          <GlassCard
            key={contact.id}
            accent={contact.isPrimary ? 'ai' : 'default'}
            style={styles.contactCard}
          >
            <View style={styles.contactTop}>
              <View style={styles.contactInfo}>
                <View style={styles.nameRow}>
                  <Text style={styles.contactName}>{contact.name}</Text>
                  {contact.isPrimary ? (
                    <StatusBadge label="Primary" tone="ai" />
                  ) : null}
                </View>
                <Text style={styles.contactPhone}>{contact.phone}</Text>
                <Text style={styles.contactMeta}>
                  {contact.relationship} •{' '}
                  {[
                    contact.notifyPush ? 'Push' : null,
                    contact.notifySms ? 'SMS' : null,
                    contact.shareLiveLocation ? 'SOS and trip location' : null,
                  ]
                    .filter(Boolean)
                    .join(' • ')}
                </Text>
              </View>
              <View style={styles.iconActions}>
                <Pressable
                  accessibilityLabel={`Edit ${contact.name}`}
                  accessibilityRole="button"
                  onPress={() => openEdit(contact)}
                  hitSlop={8}
                >
                  <Ionicons
                    name="create-outline"
                    size={20}
                    color={Colors.aiCyan}
                  />
                </Pressable>
                <Pressable
                  accessibilityLabel={`Remove ${contact.name}`}
                  accessibilityRole="button"
                  onPress={() => {
                    openEdit(contact);
                    setDeleting(true);
                  }}
                  hitSlop={8}
                >
                  <Ionicons
                    name="trash-outline"
                    size={20}
                    color={Colors.sosRed}
                  />
                </Pressable>
              </View>
            </View>
          </GlassCard>
        ))
      )}

      <Modal
        visible={modalOpen}
        animationType="slide"
        onRequestClose={() => {
          if (!saving) setModalOpen(false);
        }}
        transparent
      >
        <View style={styles.modalBackdrop}>
          <ScrollView
            style={styles.modalSheet}
            contentContainerStyle={styles.modalContent}
            keyboardShouldPersistTaps="handled"
            automaticallyAdjustKeyboardInsets
          >
            <Text style={styles.modalTitle}>
              {deleting
                ? 'Remove contact?'
                : editing
                  ? 'Edit contact'
                  : 'Add trusted contact'}
            </Text>
            {deleting ? (
              <Text style={Typography.body}>
                {editing?.name} will no longer receive SOS alerts from you.
              </Text>
            ) : (
              <>
                <AegisInput
                  label="Full Name"
                  placeholder="e.g., Priya Verma"
                  value={name}
                  onChangeText={setName}
                />
                <AegisInput
                  label="Phone Number"
                  placeholder="+91 98765 43210"
                  value={phone}
                  onChangeText={setPhone}
                  keyboardType="phone-pad"
                />
                <AegisInput
                  label="Relationship"
                  placeholder="e.g., Mother, Sister, Friend"
                  value={relationship}
                  onChangeText={setRelationship}
                />

                <View style={styles.switchRow}>
                  <Text style={styles.switchLabel}>
                    Primary Emergency Contact
                  </Text>
                  <Switch value={isPrimary} onValueChange={setIsPrimary} />
                </View>
                <View style={styles.switchRow}>
                  <Text style={styles.switchLabel}>Send SMS Alert</Text>
                  <Switch value={notifySms} onValueChange={setNotifySms} />
                </View>
                <View style={styles.switchRow}>
                  <Text style={styles.switchLabel}>Send Push Notification</Text>
                  <Switch value={notifyPush} onValueChange={setNotifyPush} />
                </View>
                <View style={styles.switchRow}>
                  <Text style={styles.switchLabel}>
                    Share location for SOS and trips
                  </Text>
                  <Switch
                    accessibilityLabel="Share location for SOS and trips"
                    value={shareLiveLocation}
                    onValueChange={setShareLiveLocation}
                  />
                </View>
                <Text style={styles.contactMeta}>
                  When enabled, SOS alerts can include coordinates and a live
                  link. Turning this off applies to future alerts and retries.
                  End an active session to disable a link already sent.
                </Text>
              </>
            )}
            {error ? (
              <Text accessibilityRole="alert" style={styles.error}>
                {error}
              </Text>
            ) : null}
            <View style={styles.modalBtns}>
              <AegisButton
                title="Cancel"
                disabled={saving}
                onPress={() => setModalOpen(false)}
                variant="secondary"
                style={styles.flexBtn}
              />
              <AegisButton
                title={deleting ? 'Remove' : 'Save'}
                variant={deleting ? 'dangerOutline' : 'primary'}
                onPress={deleting ? handleDelete : handleSave}
                loading={saving}
                style={styles.flexBtn}
              />
            </View>
          </ScrollView>
        </View>
      </Modal>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    gap: Spacing.md,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    ...Typography.h1,
  },
  subtitle: {
    ...Typography.caption,
    marginTop: 2,
  },
  addBtn: {
    paddingHorizontal: Spacing.md,
    minHeight: 40,
  },
  emptyCard: {
    alignItems: 'center',
    gap: Spacing.sm,
    paddingVertical: Spacing.xxl,
  },
  emptyTitle: {
    ...Typography.h3,
  },
  emptySub: {
    ...Typography.body,
    textAlign: 'center',
  },
  contactCard: {
    gap: Spacing.xs,
  },
  contactTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  contactInfo: {
    flex: 1,
    gap: 4,
  },
  nameRow: {
    flexWrap: 'wrap',
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  contactName: {
    flexShrink: 1,
    ...Typography.h3,
  },
  contactPhone: {
    color: Colors.aiCyan,
    fontSize: 14,
    fontWeight: '600',
  },
  contactMeta: {
    ...Typography.caption,
  },
  iconActions: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(32,28,66,0.38)',
    justifyContent: 'flex-end',
  },
  error: { ...Typography.body, color: Colors.danger },
  modalSheet: {
    alignSelf: 'center',
    width: '100%',
    flexGrow: 0,
    maxHeight: '94%',
    maxWidth: 520,
    backgroundColor: Colors.backgroundElevated,
    borderTopLeftRadius: Radii.xxl,
    borderTopRightRadius: Radii.xxl,

    borderTopWidth: 1,
    borderColor: Colors.borderStrong,
  },
  modalContent: {
    padding: Spacing.xl,
    paddingBottom: Spacing.section,
    gap: Spacing.md,
  },
  modalTitle: {
    ...Typography.h2,
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  switchLabel: {
    flex: 1,
    color: Colors.textPrimary,
    fontSize: 14,
    fontWeight: '500',
  },
  modalBtns: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginTop: Spacing.sm,
  },
  flexBtn: {
    flex: 1,
  },
});
