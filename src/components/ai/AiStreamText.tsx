import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import { Colors } from '@/styles/colors';
import { Typography } from '@/styles/typography';
import { Spacing } from '@/styles/spacing';

interface Props {
  text: string;
  isStreaming: boolean;
}

export function AiStreamText({ text, isStreaming }: Props) {
  const cursorOpacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (!isStreaming) {
      cursorOpacity.setValue(0);
      return;
    }
    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(cursorOpacity, { toValue: 0, duration: 500, useNativeDriver: true }),
        Animated.timing(cursorOpacity, { toValue: 1, duration: 500, useNativeDriver: true }),
      ]),
    );
    anim.start();
    return () => anim.stop();
  }, [isStreaming, cursorOpacity]);

  return (
    <View style={styles.container}>
      <Text style={styles.text}>
        {text}
        {isStreaming && (
          <Animated.Text style={[styles.cursor, { opacity: cursorOpacity }]}>|</Animated.Text>
        )}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: Spacing.base },
  text: { ...Typography.body, color: Colors.textPrimary, lineHeight: 24 },
  cursor: { color: Colors.primary, fontWeight: '700' },
});
