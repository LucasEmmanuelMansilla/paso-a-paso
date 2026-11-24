import React from 'react';
import { View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { Display, Footer, IconButton, Muted, Screen } from '../../components/ui';
import { SETUP_STEP_TOTAL } from '../../domain/setupGate';
import { t } from '../../i18n';
import { makeStyles, spacing } from '../../theme';

/** Un paso de la configuración: una pregunta, su respuesta y un botón. */
export function SetupFrame({
  step,
  title,
  body,
  onBack,
  children,
  footer,
  total = SETUP_STEP_TOTAL,
  hero,
}: {
  step: number;
  title: string;
  body?: string;
  onBack?: () => void;
  children?: React.ReactNode;
  footer?: React.ReactNode;
  total?: number;
  /** Elemento visual opcional sobre el título (por ejemplo, el logo en la bienvenida). */
  hero?: React.ReactNode;
}) {
  const styles = useStyles();
  return (
    <Screen safeBottom>
      <View style={styles.root}>
        <View style={styles.bar}>
          {onBack ? (
            <IconButton icon="back" label={t('setup.back')} onPress={onBack} />
          ) : (
            <View style={styles.barSpacer} />
          )}
          <View
            style={styles.progress}
            accessible
            accessibilityRole="progressbar"
            accessibilityLabel={t('setup.step', { current: step, total })}
            accessibilityValue={{ min: 1, max: total, now: step }}>
            {Array.from({ length: total }, (_, index) => (
              <View
                key={index}
                style={[styles.segment, index < step ? styles.segmentOn : null]}
              />
            ))}
          </View>
          <View style={styles.barSpacer} />
        </View>
        <Animated.View
          key={step}
          entering={FadeIn.duration(220)}
          style={[styles.head, hero ? styles.headHero : null]}>
          {hero}
          <Display>{title}</Display>
          {body ? <Muted>{body}</Muted> : null}
        </Animated.View>
        <View style={styles.body}>{children}</View>
        {footer ? <Footer>{footer}</Footer> : null}
      </View>
    </Screen>
  );
}

const useStyles = makeStyles(c => ({
  root: {
    flex: 1,
    gap: spacing.lg,
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginHorizontal: -spacing.sm,
  },
  barSpacer: {
    width: 44,
    height: 44,
  },
  progress: {
    flex: 1,
    flexDirection: 'row',
    gap: 4,
  },
  segment: {
    flex: 1,
    height: 3,
    borderRadius: 2,
    backgroundColor: c.tick,
  },
  segmentOn: {
    backgroundColor: c.ink,
  },
  head: {
    gap: spacing.sm,
  },
  headHero: {
    gap: spacing.lg,
    paddingTop: spacing.xxl,
  },
  body: {
    flex: 1,
  },
}));
