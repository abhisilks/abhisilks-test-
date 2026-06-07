import { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId:   'com.abhisilks.app',
  appName: 'AbhiSilks',
  webDir:  'dist',
  bundledWebRuntime: false,
  server: {
    androidScheme: 'https',
  },
  android: {
    allowMixedContent:           false,
    captureInput:                true,
    webContentsDebuggingEnabled: false,
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 2000,
      launchAutoHide:     true,
      backgroundColor:    '#FFFFFF',
      showSpinner:        false,
    },
    PushNotifications: {
      presentationOptions: ['badge', 'sound', 'alert'],
    },
    StatusBar: {
      style: 'DEFAULT',
    },
    Keyboard: {
      resize:              'body',
      resizeOnFullScreen:  true,
    },
  },
};

export default config;
