import React from 'react';
import { StyleSheet, View } from 'react-native';
import { colors } from '../../theme';

export function AuthBackdrop() {
  return (
    <View pointerEvents="none" style={styles.backdrop}>
      <View style={[styles.orb, styles.orbOne]} />
      <View style={[styles.orb, styles.orbTwo]} />
      <View style={[styles.orb, styles.orbThree]} />
      <View style={styles.path}>
        <View style={[styles.step, styles.stepFar]} />
        <View style={[styles.step, styles.stepMid]} />
        <View style={[styles.step, styles.stepNear]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFill,
  },
  orb: {
    position: 'absolute',
    borderRadius: 999,
  },
  orbOne: {
    width: 240,
    height: 240,
    top: -70,
    right: -80,
    backgroundColor: colors.accent,
    opacity: 0.12,
  },
  orbTwo: {
    width: 180,
    height: 180,
    top: 120,
    left: -90,
    backgroundColor: colors.gold,
    opacity: 0.08,
  },
  orbThree: {
    width: 280,
    height: 280,
    bottom: 40,
    right: -120,
    backgroundColor: colors.accent,
    opacity: 0.06,
  },
  path: {
    position: 'absolute',
    top: 28,
    left: 22,
    gap: 14,
  },
  step: {
    borderRadius: 999,
    backgroundColor: colors.accent,
  },
  stepFar: {
    width: 10,
    height: 10,
    opacity: 0.2,
    marginLeft: 18,
  },
  stepMid: {
    width: 14,
    height: 14,
    opacity: 0.35,
    marginLeft: 6,
  },
  stepNear: {
    width: 18,
    height: 18,
    opacity: 0.5,
  },
});
