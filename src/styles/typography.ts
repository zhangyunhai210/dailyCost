import { Platform } from 'react-native';

const fontFamily = Platform.select({
  ios: 'System',
  android: 'Roboto',
  default: 'System',
});

export const Typography = {
  h1: { fontFamily, fontSize: 28, fontWeight: '700' as const, lineHeight: 36 },
  h2: { fontFamily, fontSize: 22, fontWeight: '700' as const, lineHeight: 28 },
  h3: { fontFamily, fontSize: 18, fontWeight: '600' as const, lineHeight: 24 },
  h4: { fontFamily, fontSize: 16, fontWeight: '600' as const, lineHeight: 22 },
  body: { fontFamily, fontSize: 15, fontWeight: '400' as const, lineHeight: 22 },
  bodySmall: { fontFamily, fontSize: 13, fontWeight: '400' as const, lineHeight: 18 },
  caption: { fontFamily, fontSize: 11, fontWeight: '400' as const, lineHeight: 16 },
  label: { fontFamily, fontSize: 13, fontWeight: '500' as const, lineHeight: 18 },
  button: { fontFamily, fontSize: 15, fontWeight: '600' as const, lineHeight: 20 },
  mono: { fontFamily: Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' }), fontSize: 13, lineHeight: 18 },
} as const;
