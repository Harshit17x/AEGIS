import { Ionicons } from '@expo/vector-icons';
import { Audio } from 'expo-av';
import { useRouter } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { AegisButton } from '../../components/AegisButton';
import { AegisInput } from '../../components/AegisInput';
import { GlassCard } from '../../components/GlassCard';
import { ScreenContainer } from '../../components/ScreenContainer';
import { StatusBadge } from '../../components/StatusBadge';
import { Colors, Spacing, Typography } from '../../constants/theme';
import { useAuth } from '../../context/AuthContext';
import { useSafety } from '../../context/SafetyContext';
import { analyzeAudioDistress } from '../../services/ai/aiService';
import { AudioSensitivity } from '../../types';

export default function AIAudioGuardScreen() {
  const router = useRouter();
  const { settings, updateSettings } = useAuth();
  const { activateSOS } = useSafety();

  const [monitoring, setMonitoring] = useState(false);
  const [micGranted, setMicGranted] = useState(false);
  const [currentDb, setCurrentDb] = useState<number>(-60);
  const [keywordInput, setKeywordInput] = useState('');
  const [lastResult, setLastResult] = useState<string>('');
  const recordingRef = useRef<Audio.Recording | null>(null);
  const promptOpenRef = useRef(false);

  useEffect(() => {
    Audio.getPermissionsAsync()
      .then((res) => setMicGranted(res.status === 'granted'))
      .catch(() => setMicGranted(false));

    return () => {
      if (recordingRef.current) {
        recordingRef.current.stopAndUnloadAsync().catch(() => null);
      }
    };
  }, []);

  const triggerConfirmationPrompt = (reason: string) => {
    if (promptOpenRef.current) return;
    promptOpenRef.current = true;
    Alert.alert(
      'Audio Guard Alert',
      `${reason}\n\nWould you like to activate Emergency SOS?`,
      [
        {
          text: 'Dismiss',
          style: 'cancel',
          onPress: () => {
            promptOpenRef.current = false;
          },
        },
        {
          text: 'Activate SOS',
          style: 'destructive',
          onPress: async () => {
            promptOpenRef.current = false;
            await stopMonitoring();
            await activateSOS('audio_guard');
            router.push('/sos');
          },
        },
      ]
    );
  };

  const startMonitoring = async () => {
    const perm = await Audio.requestPermissionsAsync();
    if (perm.status !== 'granted') {
      setMicGranted(false);
      Alert.alert(
        'Microphone Permission Required',
        'Enable microphone access in Privacy & Permissions to use AI Audio Guard.'
      );
      return;
    }
    setMicGranted(true);

    await Audio.setAudioModeAsync({
      allowsRecordingIOS: true,
      playsInSilentModeIOS: true,
    });

    const recording = new Audio.Recording();
    await recording.prepareToRecordAsync({
      ...Audio.RecordingOptionsPresets.LOW_QUALITY,
      isMeteringEnabled: true,
    });

    recording.setOnRecordingStatusUpdate(async (status) => {
      if (status.isRecording && typeof status.metering === 'number') {
        setCurrentDb(status.metering);
        const analysis = await analyzeAudioDistress({
          rmsDb: status.metering,
          customKeywords: settings.distressKeywords,
          sensitivity: settings.audioSensitivity,
        });
        if (analysis.triggerConfirmation) {
          setLastResult(`${analysis.reason} (Confidence: ${Math.round(analysis.confidence * 100)}%)`);
          triggerConfirmationPrompt(analysis.reason);
        }
      }
    });
    recording.setProgressUpdateInterval(1200);
    await recording.startAsync();
    recordingRef.current = recording;
    setMonitoring(true);
  };

  const stopMonitoring = async () => {
    if (recordingRef.current) {
      await recordingRef.current.stopAndUnloadAsync().catch(() => null);
      recordingRef.current = null;
    }
    setMonitoring(false);
    setCurrentDb(-60);
  };

  const testPhraseDetection = async () => {
    if (!keywordInput.trim()) return;
    const res = await analyzeAudioDistress({
      rmsDb: currentDb,
      transcript: keywordInput,
      customKeywords: settings.distressKeywords,
      sensitivity: settings.audioSensitivity,
    });
    setLastResult(`${res.reason} • Confidence ${Math.round(res.confidence * 100)}%`);
    if (res.triggerConfirmation) {
      triggerConfirmationPrompt(res.reason);
    }
  };

  return (
    <ScreenContainer>
      <View style={styles.header}>
        <Text style={styles.title}>AI Audio Guard</Text>
        <AegisButton
          title="Back"
          onPress={() => router.back()}
          variant="ghost"
          style={styles.backBtn}
        />
      </View>

      <GlassCard accent={monitoring ? 'sos' : 'ai'} style={styles.card}>
        <View style={styles.rowBetween}>
          <Text style={styles.cardTitle}>Microphone Status</Text>
          <StatusBadge
            label={monitoring ? 'Listening (Local)' : 'Stopped'}
            tone={monitoring ? 'danger' : 'neutral'}
          />
        </View>

        <View style={styles.meterBox}>
          <Ionicons
            name={monitoring ? 'mic' : 'mic-off'}
            size={28}
            color={monitoring ? Colors.sosRed : Colors.textMuted}
          />
          <Text style={styles.meterText}>
            {monitoring
              ? `Live Audio Level: ${currentDb.toFixed(1)} dB`
              : micGranted
              ? 'Microphone idle — tap Start to monitor'
              : 'Microphone permission not yet granted'}
          </Text>
        </View>

        <AegisButton
          title={monitoring ? 'Stop Audio Guard Immediately' : 'Start Audio Monitoring'}
          onPress={monitoring ? stopMonitoring : startMonitoring}
          variant={monitoring ? 'dangerOutline' : 'ai'}
          icon={monitoring ? 'stop-circle' : 'mic'}
        />
      </GlassCard>

      <GlassCard style={styles.card}>
        <Text style={styles.sectionTitle}>Detection Sensitivity</Text>
        <View style={styles.chipRow}>
          {(['low', 'medium', 'high'] as AudioSensitivity[]).map((lvl) => (
            <Pressable
              key={lvl}
              onPress={() => updateSettings({ audioSensitivity: lvl })}
              style={[
                styles.chip,
                settings.audioSensitivity === lvl ? styles.chipActive : null,
              ]}
            >
              <Text style={styles.chipText}>{lvl.toUpperCase()}</Text>
            </Pressable>
          ))}
        </View>

        <AegisInput
          label="Test Distress Keyword Detection"
          placeholder={`Keywords: ${settings.distressKeywords.join(', ')}`}
          value={keywordInput}
          onChangeText={setKeywordInput}
        />
        <AegisButton
          title="Analyze Phrase"
          onPress={testPhraseDetection}
          variant="secondary"
        />

        {lastResult ? <Text style={styles.resultText}>{lastResult}</Text> : null}
      </GlassCard>

      <GlassCard style={styles.card}>
        <Text style={styles.privacyTitle}>Privacy & Accuracy Notice</Text>
        <Text style={styles.privacyText}>
          • Audio is only monitored when you explicitly press Start.{'\n'}
          • Raw audio recordings are never uploaded to the cloud without your consent.{'\n'}
          • Audio analysis cannot reliably detect violence from sound alone; AEGIS always asks for your confirmation before triggering SOS.
        </Text>
      </GlassCard>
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
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardTitle: {
    ...Typography.h3,
  },
  meterBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    backgroundColor: Colors.surface,
    padding: Spacing.md,
    borderRadius: 12,
  },
  meterText: {
    ...Typography.body,
    flex: 1,
  },
  sectionTitle: {
    ...Typography.label,
    color: Colors.aiCyan,
  },
  chipRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  chip: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: Spacing.sm,
    borderRadius: 10,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  chipActive: {
    borderColor: Colors.aiPurple,
    backgroundColor: Colors.aiSurface,
  },
  chipText: {
    color: Colors.textPrimary,
    fontWeight: '700',
    fontSize: 12,
  },
  resultText: {
    color: Colors.aiCyan,
    fontSize: 13,
  },
  privacyTitle: {
    ...Typography.h3,
    color: Colors.aiCyan,
  },
  privacyText: {
    ...Typography.caption,
    lineHeight: 18,
  },
});
