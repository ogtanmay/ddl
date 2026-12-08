import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.devgarh.beyondthepalace',
  appName: 'Beyond the Palace',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
  android: {
    allowMixedContent: false,
    backgroundColor: '#F5EFE2',
    captureInput: true,
    webContentsDebuggingEnabled: false,
  },
};

export default config;
