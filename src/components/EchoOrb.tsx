import { useEffect, useRef } from 'react';
import { Animated, Easing, Pressable, StyleSheet, View } from 'react-native';
import { colors } from '../theme';
import type { Phase } from '../types';

const RINGS = [{ n: 12, r: 42, size: 7 }, { n: 22, r: 78, size: 6 }, { n: 32, r: 114, size: 4 }];
const BOX = 270;

export function EchoOrb({ phase, volume, onPress }: { phase: Phase; volume: number; onPress: () => void }) {
  const spin = useRef(new Animated.Value(0)).current;
  const beat = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    spin.setValue(0);
    beat.setValue(0);
    const fast = phase === 'thinking' || phase === 'loading';
    const rotate = Animated.loop(Animated.timing(spin, {
      toValue: 1, duration: fast ? 4000 : 18000, easing: Easing.linear, useNativeDriver: true
    }));
    const half = phase === 'speaking' ? 360 : 1400;
    const pulse = Animated.loop(Animated.sequence([
      Animated.timing(beat, { toValue: 1, duration: half, useNativeDriver: true }),
      Animated.timing(beat, { toValue: 0, duration: half, useNativeDriver: true })
    ]));
    rotate.start();
    pulse.start();
    return () => { rotate.stop(); pulse.stop(); };
  }, [phase, spin, beat]);

  const color = phase === 'listening' ? colors.warm : colors.accent;

  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={styles.box}
      accessibilityLabel={phase === 'idle' ? 'Konuşmak için dokun' : 'Durdurmak için dokun'}>
      {RINGS.map((ring, i) => (
        <Animated.View key={ring.r} pointerEvents="none" style={[StyleSheet.absoluteFill, {
          transform: [
            { rotate: spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', i % 2 ? '-360deg' : '360deg'] }) },
            { scale: beat.interpolate({ inputRange: [0, 1], outputRange: [1 + volume * 0.12 * i, 1.04 + i * 0.03 + volume * 0.12 * i] }) }
          ]
        }]}>
          {Array.from({ length: ring.n }, (_, k) => {
            const a = (k / ring.n) * Math.PI * 2;
            const r = ring.r + Math.sin(a * 3 + i) * 7;
            const s = ring.size + (k % 3);
            return <View key={k} style={{
              position: 'absolute', width: s, height: s, borderRadius: s / 2, backgroundColor: color,
              opacity: 1 - i * 0.25, left: BOX / 2 + Math.cos(a) * r - s / 2, top: BOX / 2 + Math.sin(a) * r - s / 2
            }} />;
          })}
        </Animated.View>
      ))}
      <View style={[styles.core, { borderColor: color }]} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  box: { width: BOX, height: BOX, alignItems: 'center', justifyContent: 'center' },
  core: { width: 40, height: 40, borderRadius: 20, borderWidth: 3, backgroundColor: colors.panel }
});
