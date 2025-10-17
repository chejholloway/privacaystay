import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
} from 'react-native';
import { useSelector } from 'react-redux';
import { Ionicons } from '@expo/vector-icons';
import {
  selectIsOnline,
  selectQueuedActionsCount,
} from '../../store/slices/offlineSlice';

interface OfflineBannerProps {
  message?: string;
  showActions?: boolean;
  onSyncPress?: () => void;
  onDismiss?: () => void;
  style?: Record<string, unknown>;
}

export const OfflineBanner: React.FC<OfflineBannerProps> = ({
  message,
  showActions = true,
  onSyncPress,
  onDismiss,
  style,
}) => {
  const isOnline = useSelector(selectIsOnline);
  const queuedActionsCount = useSelector(selectQueuedActionsCount);

  const [slideAnim] = React.useState(new Animated.Value(-100));
  const [dismissed, setDismissed] = React.useState(false);

  React.useEffect(() => {
    if (!isOnline && !dismissed) {
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }).start();
    } else {
      Animated.timing(slideAnim, {
        toValue: -100,
        duration: 300,
        useNativeDriver: true,
      }).start();
    }
  }, [isOnline, dismissed, slideAnim]);

  const handleDismiss = () => {
    setDismissed(true);
    if (onDismiss) {
      onDismiss();
    }
  };

  const getDefaultMessage = () => {
    if (!isOnline) {
      return queuedActionsCount > 0
        ? `You're offline. ${queuedActionsCount} actions will sync when connected.`
        : "You're offline. Some features may be limited.";
    }
    return '';
  };

  if (isOnline || dismissed) {
    return null;
  }

  return (
    <Animated.View
      style={[
        styles.container,
        {
          transform: [{ translateY: slideAnim }],
        },
        style,
      ]}
    >
      <View style={styles.content}>
        <Ionicons
          name="cloud-offline"
          size={20}
          color="#FF6B6B"
          style={styles.icon}
        />

        <Text style={styles.message}>{message || getDefaultMessage()}</Text>

        {showActions && (
          <View style={styles.actions}>
            {queuedActionsCount > 0 && onSyncPress && (
              <TouchableOpacity
                style={styles.actionButton}
                onPress={onSyncPress}
              >
                <Text style={styles.actionButtonText}>Sync</Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity
              style={styles.dismissButton}
              onPress={handleDismiss}
            >
              <Ionicons name="close" size={16} color="#666" />
            </TouchableOpacity>
          </View>
        )}
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFF3CD',
    borderBottomWidth: 1,
    borderBottomColor: '#FFEAA7',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  icon: {
    marginRight: 12,
  },
  message: {
    flex: 1,
    fontSize: 14,
    color: '#856404',
    lineHeight: 20,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 12,
  },
  actionButton: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 4,
    marginRight: 8,
  },
  actionButtonText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
  },
  dismissButton: {
    padding: 4,
  },
});
