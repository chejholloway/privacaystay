const IS_DEV = process.env.APP_VARIANT === 'development';
const IS_PREVIEW = process.env.APP_VARIANT === 'preview';

const getUniqueIdentifier = () => {
  if (IS_DEV) {
    return 'com.vacationrental.mobile.dev';
  }

  if (IS_PREVIEW) {
    return 'com.vacationrental.mobile.preview';
  }

  return 'com.vacationrental.mobile';
};

const getAppName = () => {
  if (IS_DEV) {
    return 'Vacation Rental (Dev)';
  }

  if (IS_PREVIEW) {
    return 'Vacation Rental (Preview)';
  }

  return 'Vacation Rental';
};

export default {
  expo: {
    name: getAppName(),
    slug: 'vacation-rental-mobile',
    version: '1.0.0',
    orientation: 'portrait',
    icon: './assets/icon.png',
    userInterfaceStyle: 'automatic',
    splash: {
      image: './assets/splash.png',
      resizeMode: 'contain',
      backgroundColor: '#ffffff',
    },
    assetBundlePatterns: ['**/*'],
    ios: {
      supportsTablet: true,
      bundleIdentifier: getUniqueIdentifier(),
      buildNumber: '1',
      infoPlist: {
        NSFaceIDUsageDescription:
          'This app uses Face ID for secure authentication.',
        NSLocationWhenInUseUsageDescription:
          'This app uses location to show nearby properties.',
        NSCameraUsageDescription:
          'This app uses camera to take photos of properties.',
        NSPhotoLibraryUsageDescription:
          'This app accesses photo library to select property images.',
        NSMicrophoneUsageDescription:
          'This app may use microphone for video calls with hosts.',
      },
      associatedDomains: ['applinks:vacationrental.com'],
    },
    android: {
      package: getUniqueIdentifier(),
      versionCode: 1,
      adaptiveIcon: {
        foregroundImage: './assets/adaptive-icon.png',
        backgroundColor: '#FFFFFF',
      },
      permissions: [
        'USE_FINGERPRINT',
        'USE_BIOMETRIC',
        'ACCESS_FINE_LOCATION',
        'ACCESS_COARSE_LOCATION',
        'CAMERA',
        'READ_EXTERNAL_STORAGE',
        'WRITE_EXTERNAL_STORAGE',
        'RECORD_AUDIO',
      ],
      intentFilters: [
        {
          action: 'VIEW',
          autoVerify: true,
          data: [
            {
              scheme: 'https',
              host: 'vacationrental.com',
            },
          ],
          category: ['BROWSABLE', 'DEFAULT'],
        },
      ],
    },
    web: {
      favicon: './assets/favicon.png',
      bundler: 'metro',
    },
    plugins: [
      'expo-secure-store',
      'expo-local-authentication',
      [
        'expo-notifications',
        {
          icon: './assets/notification-icon.png',
          color: '#ffffff',
          sounds: ['./assets/notification-sound.wav'],
        },
      ],
      [
        'expo-image-picker',
        {
          photosPermission:
            'The app accesses your photos to let you share them with property listings.',
          cameraPermission:
            'The app accesses your camera to let you take photos for property listings.',
        },
      ],
      [
        'expo-location',
        {
          locationAlwaysAndWhenInUsePermission:
            'Allow Vacation Rental to use your location to show nearby properties.',
        },
      ],
    ],
    extra: {
      eas: {
        projectId: process.env.EAS_PROJECT_ID || 'your-project-id-here',
      },
      apiUrl: process.env.API_URL || 'https://api.vacationrental.com',
      environment: process.env.APP_VARIANT || 'production',
    },
    updates: {
      url: `https://u.expo.dev/${process.env.EAS_PROJECT_ID || 'your-project-id-here'}`,
    },
    runtimeVersion: {
      policy: 'sdkVersion',
    },
  },
};
