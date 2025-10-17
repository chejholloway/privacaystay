import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  TouchableOpacity,
} from 'react-native';
import { useSelector } from 'react-redux';
import { Ionicons } from '@expo/vector-icons';
import {
  selectIsOnline,
  selectQueuedActionsCount,
} from '../../store/slices/offlineSlice';
import { useOfflineActions } from '../../hooks/useOfflineActions';

interface OfflineIndicatorProps {
  style?: Record<string, unknown>;
  showQueueCount?: boolean;
  onPress?: () => void;
}

export const OfflineIndicator: React.FC<OfflineIndicatorProps> = ({
  style,
  showQueueCount = true,
  onPress,
}) => {
  const isOnline = useSelector(selectIsOnline);
  const queuedActionsCount = useSelector(selectQueuedActionsCount);
  const { triggerSync } = useOfflineActions();

  const [fadeAnim] = React.useState(new Animated.Value(0));
  const [pulseAnim] = React.useState(new Animated.Value(1));

  React.useEffect(() => {
    if (!isOnline) {
      // Fade in when going offline
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }).start();

      // Start pulsing animation
      const pulseAnimation = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 0.7,
            duration: 1000,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 1000,
            useNativeDriver: true,
          }),
        ])
      );
      pulseAnimation.start();

      return () => pulseAnimation.stop();
    } else {
      // Fade out when going online
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }).start();
    }
  }, [isOnline, fadeAnim, pulseAnim]);

  const handlePress = () => {
    if (onPress) {
      onPress();
    } else if (isOnline && queuedActionsCount > 0) {
      triggerSync();
    }
  };

  if (isOnline && queuedActionsCount === 0) {
    return null;
  }

  return (
    <Animated.View
      style={[
        styles.container,
        {
          opacity: fadeAnim,
          transform: [{ scale: pulseAnim }],
        },
        style,
      ]}
    >
      <TouchableOpacity
        style={[
          styles.indicator,
          isOnline ? styles.onlineWithQueue : styles.offline,
        ]}
        onPress={handlePress}
        activeOpacity={0.7}
      >
        <Ionicons
          name={isOnline ? 'cloud-upload-outline' : 'cloud-offline-outline'}
          size={16}
          color="white"
          style={styles.icon}
        />
        <Text style={styles.text}>{isOnline ? 'Sync pending' : 'Offline'}</Text>
        {showQueueCount && queuedActionsCount > 0 && (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>
              {queuedActionsCount > 99 ? '99+' : queuedActionsCount}
            </Text>
          </View>
        )}
      </TouchableOpacity>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 50,
    left: 16,
    right: 16,
    zIndex: 1000,
  },
  indicator: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  offline: {
    backgroundColor: '#FF6B6B',
  },
  onlineWithQueue: {
    backgroundColor: '#4ECDC4',
  },
  icon: {
    marginRight: 6,
  },
  text: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
    flex: 1,
  },
  badge: {
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8,
  },
  badgeText: {
    color: 'white',
    fontSize: 12,
    fontWeight: 'bold',
  },
});
