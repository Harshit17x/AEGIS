import { Ionicons } from '@expo/vector-icons';
import { Link, router } from 'expo-router';
import React, { useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { Colors, Fonts, Radii, Spacing } from '../../constants/theme';
import { Brand } from '../brand';

const sections = {
  features: 'Features',
  guide: 'How it works',
  privacy: 'Privacy',
  faq: 'FAQ',
};
export type Section = keyof typeof sections;
type Jump = (section: Section | 'top') => void;
export const publicWidth = 1280;
export function usePageLayout() {
  const { width, fontScale } = useWindowDimensions();
  const compact = width / fontScale < 860;
  const inset = width < 480 ? 22 : width < 860 ? 36 : Math.round(width * 0.07);
  return {
    width,
    compact,
    inset,
    column: {
      width: '100%' as const,
      paddingHorizontal: inset,
      maxWidth: publicWidth + inset * 2,
      alignSelf: 'center' as const,
    },
  };
}

function NavLinks({
  jump,
  vertical = false,
}: {
  jump: Jump;
  vertical?: boolean;
}) {
  const { width, fontScale } = useWindowDimensions();
  const twoColumns = !vertical && width / fontScale < 385;
  return (
    <View
      style={
        vertical
          ? styles.menuLinks
          : [styles.links, twoColumns && styles.linkGrid]
      }
    >
      {(Object.keys(sections) as Section[]).map((section) => (
        <Pressable
          key={section}
          accessibilityRole="link"
          onPress={() => jump(section)}
          style={[styles.linkHit, twoColumns && styles.gridCell]}
        >
          {({ pressed, hovered }) => (
            <Text
              style={[styles.link, (hovered || pressed) && styles.highlight]}
            >
              {sections[section]}
            </Text>
          )}
        </Pressable>
      ))}
    </View>
  );
}

export function SiteHeader({ jump }: { jump?: Jump }) {
  const { compact, column } = usePageLayout();
  const [open, setOpen] = useState(false);
  const visit: Jump = (section) => {
    setOpen(false);
    if (jump) jump(section);
    else
      router.navigate(
        section === 'top' ? '/' : { pathname: '/', params: { section } },
      );
  };
  return (
    <View style={styles.header}>
      <View style={[column, styles.row, { minHeight: compact ? 70 : 86 }]}>
        <Pressable
          accessibilityLabel="Aegis home"
          accessibilityRole="link"
          onPress={() => visit('top')}
        >
          <Brand compact={compact} animate />
        </Pressable>
        {!compact && <NavLinks jump={visit} />}
        <View style={[styles.actions, compact && { gap: Spacing.lg }]}>
          <Link
            href="/(auth)/login"
            onPress={() => setOpen(false)}
            style={styles.signIn}
          >
            Sign in
          </Link>
          {compact ? (
            <Pressable
              accessibilityLabel={open ? 'Close menu' : 'Open menu'}
              accessibilityRole="button"
              accessibilityState={{ expanded: open }}
              onPress={() => setOpen(!open)}
              style={styles.menuButton}
            >
              <Ionicons
                name={open ? 'close' : 'menu'}
                size={24}
                color={Colors.textPrimary}
              />
            </Pressable>
          ) : (
            <Link href="/(auth)/register" asChild>
              <Pressable accessibilityLabel="Get started">
                {({ pressed, hovered }) => (
                  <View
                    style={[
                      styles.signup,
                      (pressed || hovered) && styles.signupHover,
                    ]}
                  >
                    <Text style={styles.signupText}>Get started</Text>
                    <Ionicons
                      name="arrow-forward"
                      color={Colors.onAccent}
                      size={17}
                    />
                  </View>
                )}
              </Pressable>
            </Link>
          )}
        </View>
      </View>
      {compact && open && (
        <View style={[column, styles.drawer]}>
          <NavLinks jump={visit} vertical />
          <Link
            href="/(auth)/register"
            onPress={() => setOpen(false)}
            style={styles.mobileSignup}
          >
            Get started →
          </Link>
        </View>
      )}
    </View>
  );
}

export function SiteFooter({ jump }: { jump?: Jump }) {
  const { column, compact } = usePageLayout();
  const visit: Jump = (section) => {
    if (jump) jump(section);
    else
      router.navigate(
        section === 'top' ? '/' : { pathname: '/', params: { section } },
      );
  };
  return (
    <View style={styles.footer}>
      <View
        style={[
          column,
          styles.row,
          styles.footerInner,
          compact && styles.stacked,
        ]}
      >
        <View style={styles.footerBrand}>
          <Pressable
            accessibilityRole="link"
            accessibilityLabel="Aegis home"
            onPress={() => visit('top')}
          >
            <Brand compact />
          </Pressable>
          <Text style={styles.copyright}>
            © {new Date().getFullYear()} Aegis
          </Text>
        </View>
        <NavLinks jump={visit} />
        {jump && (
          <Pressable
            accessibilityRole="button"
            onPress={() => jump('top')}
            style={styles.toTop}
          >
            <Text style={styles.link}>Back to top</Text>
            <Ionicons name="arrow-up" size={16} color={Colors.textPrimary} />
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { backgroundColor: Colors.surface, zIndex: 2 },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 16,
  },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 26 },
  links: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    justifyContent: 'center',
    columnGap: 32,
  },
  linkHit: { minHeight: 44, justifyContent: 'center' },
  linkGrid: { width: '100%', columnGap: 0 },
  gridCell: { width: '50%', alignItems: 'center' },
  link: {
    color: Colors.textSecondary,
    fontFamily: Fonts.semiBold,
    fontSize: 14,
  },
  highlight: { color: Colors.aiPurple },
  signIn: {
    fontFamily: Fonts.bold,
    fontSize: 14,
    color: Colors.textPrimary,
    paddingVertical: 12,
  },
  signup: {
    minHeight: 44,
    paddingHorizontal: 21,
    backgroundColor: Colors.textPrimary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    borderRadius: Radii.full,
  },
  signupHover: { backgroundColor: Colors.aiPurple },
  signupText: { color: Colors.onAccent, fontFamily: Fonts.bold, fontSize: 14 },
  drawer: {
    paddingBottom: Spacing.lg,
    borderBottomColor: Colors.border,
    borderBottomWidth: 1,
  },
  menuLinks: { alignItems: 'flex-start' },
  menuButton: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 44,
    height: 44,
    marginRight: -8,
  },
  mobileSignup: {
    fontSize: 16,
    color: Colors.aiPurple,
    fontFamily: Fonts.bold,
    paddingVertical: 12,
  },
  footer: {
    backgroundColor: Colors.surface,
    borderTopWidth: 1,
    borderColor: Colors.border,
  },
  footerInner: { paddingVertical: Spacing.xxxl, flexWrap: 'wrap' },
  footerBrand: { flexDirection: 'row', alignItems: 'center', gap: 18 },
  copyright: {
    fontSize: 12,
    color: Colors.textMuted,
    fontFamily: Fonts.medium,
  },
  stacked: { flexDirection: 'column', gap: 8, paddingVertical: Spacing.xxl },
  toTop: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44 },
});
