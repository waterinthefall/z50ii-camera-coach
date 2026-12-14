// Capacitor native mobile packaging config (for optional Android APK / iOS IPA build)
const config = {
  appId: 'com.z50iicoach.camera',
  appName: 'Z50 II 拍景导师',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
  android: {
    backgroundColor: '#0B0D10',
  },
  ios: {
    backgroundColor: '#0B0D10',
    contentInset: 'automatic',
  },
};

export default config;
