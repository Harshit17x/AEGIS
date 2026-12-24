import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import {
  Alert,
  Modal,
  Pressable,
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
import { isValidPhoneNumber, normalizePhoneNumber } from '../../utils/validation';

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
  const [shareLiveLocation, setShareLiveLocation] = useState(true);
  const [saving, setSaving] = useState(false);

  const openCreate = () => {
    setEditing(null);
    setName('');
    setPhone('');
    setRelationship('Family');
    setIsPrimary(contacts.length === 0);
    setNotifySms(true);
    setNotifyPush(true);
    setShareLiveLocation(true);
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
    setShareLiveLocation(contact.shareLiveLocation);
    setModalOpen(true);
  };

  const handleSave = async () => {
    if (!user) {
      Alert.alert('Sign In Required', 'Please sign in to manage emergency contacts.');
      return;
    }
    if (name.trim().length < 2) {
      Alert.alert('Invalid Name', 'Enter a contact name.');
      return;
    }
    if (!isValidPhoneNumber(phone)) {
      Alert.alert('Invalid Phone', 'Enter a valid phone number (7-15 digits).');
      return;
    }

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
      const msg = err instanceof Error ? err.message : 'Failed to save contact.';
      Alert.alert('Error', msg);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (contact: EmergencyContact) => {
    Alert.alert(
      'Delete Contact',
      `Remove ${contact.name} from your emergency contacts?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => deleteEmergencyContact(contact.id).catch(() => null),
        },
      ]
    );
  };

  return (
    <ScreenContainer>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Emergency Contacts</Text>
          <Text style={styles.subtitle}>
            Trusted people notified when you trigger SOS
          </Text>
        </View>
        <AegisButton
          title="Add"
          onPress={openCreate}
          icon="add"
          style={styles.addBtn}
        />
      </View>

      {contacts.length === 0 ? (
        <GlassCard style={styles.emptyCard}>
          <Ionicons name="people-outline" size={38} color={Colors.textMuted} />
          <Text style={styles.emptyTitle}>No Trusted Contacts Yet</Text>
          <Text style={styles.emptySub}>
            Add at least one trusted contact so SOS alerts and live location links have a recipient.
          </Text>
          <AegisButton title="Add First Contact" onPress={openCreate} icon="person-add" />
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
                  {contact.isPrimary ? <StatusBadge label="Primary" tone="ai" /> : null}
                </View>
                <Text style={styles.contactPhone}>{contact.phone}</Text>
                <Text style={styles.contactMeta}>
                  {contact.relationship} •{' '}
                  {[
                    contact.notifyPush ? 'Push' : null,
                    contact.notifySms ? 'SMS' : null,
                    contact.shareLiveLocation ? 'Live GPS' : null,
                  ]
                    .filter(Boolean)
                    .join(' • ')}
                </Text>
              </View>
              <View style={styles.iconActions}>
                <Pressable onPress={() => openEdit(contact)} hitSlop={8}>
                  <Ionicons name="create-outline" size={20} color={Colors.aiCyan} />
                </Pressable>
                <Pressable onPress={() => handleDelete(contact)} hitSlop={8}>
                  <Ionicons name="trash-outline" size={20} color={Colors.sosRed} />
                </Pressable>
              </View>
            </View>
          </GlassCard>
        ))
      )}

      <Modal visible={modalOpen} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <Text style={styles.modalTitle}>
              {editing ? 'Edit Contact' : 'Add Trusted Contact'}
            </Text>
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
              <Text style={styles.switchLabel}>Primary Emergency Contact</Text>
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
              <Text style={styles.switchLabel}>Share Live Location Link</Text>
              <Switch value={shareLiveLocation} onValueChange={setShareLiveLocation} />
            </View>

            <View style={styles.modalBtns}>
              <AegisButton
                title="Cancel"
                onPress={() => setModalOpen(false)}
                variant="secondary"
                style={styles.flexBtn}
              />
              <AegisButton
                title="Save"
                onPress={handleSave}
                loading={saving}
                style={styles.flexBtn}
              />
            </View>
          </View>
        </View>
      </Modal>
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
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  contactName: {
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
    backgroundColor: 'rgba(0,0,0,0.72)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: Colors.backgroundElevated,
    borderTopLeftRadius: Radii.xxl,
    borderTopRightRadius: Radii.xxl,
    padding: Spacing.xl,
    gap: Spacing.md,
    borderTopWidth: 1,
    borderColor: Colors.borderStrong,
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
