import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.adityaburi.indiansidewalkrunner',
  appName: 'Indian Sidewalk Runner',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
  android: {
    backgroundColor: '#1a0f2e',
  },
};

export default config;
