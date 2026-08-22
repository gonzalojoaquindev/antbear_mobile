const IS_DEV = process.env.APP_VARIANT === 'development';

// Package/nombre/scheme distintos para el build de desarrollo, así puede
// convivir instalado junto al build "empaquetado" (preview/production) sin
// que uno sobreescriba al otro ni el QR de `expo start --dev-client` abra
// la app equivocada.
export default {
  expo: {
    name: IS_DEV ? 'AntBear (Dev)' : 'bolt-expo-nativewind',
    slug: 'bolt-expo-nativewind',
    version: '1.0.0',
    orientation: 'portrait',
    scheme: IS_DEV ? 'myapp-dev' : 'myapp',
    userInterfaceStyle: 'automatic',
    newArchEnabled: true,
    ios: {
      supportsTablet: true,
    },
    web: {
      bundler: 'metro',
      output: 'single',
      favicon: './assets/images/favicon.png',
    },
    plugins: [
      'expo-router',
      'expo-font',
      'expo-web-browser',
      'expo-sqlite',
      'expo-notifications',
    ],
    experiments: {
      typedRoutes: true,
    },
    android: {
      package: IS_DEV
        ? 'com.gonzaloaraya.boltexponativewind.dev'
        : 'com.gonzaloaraya.boltexponativewind',
    },
    extra: {
      router: {},
      eas: {
        projectId: '56133a46-1fed-45b0-9e87-2f847a0c6b5c',
      },
    },
  },
};
