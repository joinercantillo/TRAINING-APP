import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.fitbody.app',
  appName: 'FITBODY AI',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
};

export default config;
