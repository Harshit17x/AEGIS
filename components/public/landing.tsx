import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useRef, useState } from 'react';
import {
  LayoutChangeEvent,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors, Fonts, Spacing, Typography } from '../../constants/theme';
import { Shield } from '../brand';
import { Section, SiteFooter, SiteHeader, usePageLayout } from './chrome';
import { Hero, StartLink } from './hero';
import { FeatureList, Tour } from './tour';

const questions = [
  [
    'Who can see my live location?',
    'Anyone with your active link can open it. Aegis only includes location in SOS alerts for contacts you allow. Only add people you trust as emergency contacts.',
  ],
  [
    'What happens when I hold SOS?',
    'A countdown starts. If you keep holding until it finishes, Aegis attempts to alert your configured contacts. Delivery depends on connectivity and the channels you set up. Aegis does not call emergency services automatically.',
  ],
  [
    'Can I use Aegis without my microphone?',
    'Yes. Audio Guard is optional. Other tools, including live sharing and the SOS button, work without microphone access.',
  ],
  [
    'How does Aegis suggest routes?',
    'Aegis compares walking directions, distances and travel times. It flags missing local incident data. No route can be guaranteed safe.',
  ],
];

function FAQ() {
  const [expanded, setExpanded] = useState<number | null>(null);
  const { column, compact } = usePageLayout();
  return (
    <View style={[column, styles.faq, compact && styles.stack]}>
      <Text
        accessibilityRole="header"
        style={[styles.heading, !compact && { flex: 1 }]}
      >
        Common questions
      </Text>
      <View style={!compact && { flex: 1.55 }}>
        {questions.map(([title, answer], i) => (
          <View key={title} style={styles.question}>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ expanded: expanded === i }}
              onPress={() => setExpanded(expanded === i ? null : i)}
              style={({ pressed }) => [
                styles.toggle,
                pressed && { opacity: 0.6 },
              ]}
            >
              <Text style={styles.questionText}>{title}</Text>
              <Ionicons
                name={expanded === i ? 'remove' : 'add'}
                size={22}
                color={Colors.aiPurple}
              />
            </Pressable>
            {expanded === i && <Text style={styles.answer}>{answer}</Text>}
          </View>
        ))}
      </View>
    </View>
  );
}

export function Landing({ section }: { section?: string }) {
  const { column, compact } = usePageLayout();
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const offsets = useRef<Partial<Record<Section, number>>>({});
  const [index, setIndex] = useState(0);
  const reduced = useReducedMotion();
  const jump = (name: Section | 'top') => {
    const y = name === 'top' ? 0 : offsets.current[name];
    if (y !== undefined) scroll.current?.scrollTo({ y, animated: !reduced });
  };
  const locate = (name: Section, event: LayoutChangeEvent) => {
    const y = event.nativeEvent.layout.y;
    const first = offsets.current[name] === undefined;
    offsets.current[name] = y;
    if (first && name === section)
      scroll.current?.scrollTo({ y, animated: false });
  };
  return (
    <SafeAreaView style={styles.root}>
      <SiteHeader jump={jump} />
      <ScrollView
        ref={scroll}
        style={styles.content}
        contentInsetAdjustmentBehavior="never"
        showsVerticalScrollIndicator={false}
      >
        <Hero onTour={() => jump('guide')} />
        <View onLayout={(event) => locate('features', event)}>
          <FeatureList
            onSelect={(step) => {
              setIndex(step);
              jump('guide');
            }}
          />
        </View>
        <View onLayout={(event) => locate('guide', event)}>
          <Tour index={index} setIndex={setIndex} />
        </View>
        <View onLayout={(event) => locate('privacy', event)}>
          <LinearGradient
            colors={['#F1ECFF', '#FBEFF7']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            <View
              style={[
                column,
                styles.privacy,
                compact && { paddingVertical: Spacing.section },
              ]}
            >
              <Shield size={56} />
              <Text
                style={[styles.heading, styles.center]}
                accessibilityRole="header"
              >
                Your location. Your call.
              </Text>
              <Text style={styles.body}>
                Choose your trusted contacts and stop trip sharing when you
                arrive. Microphone access and movement detection are optional.
              </Text>
              <StartLink title="Create an account" />
            </View>
          </LinearGradient>
        </View>
        <View onLayout={(event) => locate('faq', event)}>
          <FAQ />
        </View>
        <SiteFooter jump={jump} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.surface },
  content: { flex: 1 },
  privacy: {
    alignItems: 'center',
    gap: Spacing.lg,
    paddingVertical: Spacing.wide,
  },
  heading: { ...Typography.hero, fontSize: 36 },
  center: { textAlign: 'center' },
  body: {
    ...Typography.body,
    fontSize: 17,
    lineHeight: 28,
    maxWidth: 580,
    textAlign: 'center',
    marginBottom: Spacing.md,
  },
  faq: { paddingVertical: 88, flexDirection: 'row', gap: 64 },
  stack: { paddingVertical: 48, flexDirection: 'column', gap: 24 },
  question: { borderBottomWidth: 1, borderColor: Colors.border },
  toggle: {
    paddingVertical: 22,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
  },
  questionText: {
    ...Typography.h3,
    fontFamily: Fonts.semiBold,
    fontSize: 17,
    flex: 1,
  },
  answer: { ...Typography.body, paddingBottom: 24 },
});
