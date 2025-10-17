import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  ActivityIndicator,
  TouchableOpacity,
} from 'react-native';
import { useSelector } from 'react-redux';
import { Ionicons } from '@expo/vector-icons';
import { selectSyncStatus } from '../../store/slices/offlineSlice';
import { useOfflineActions } from '../../hooks/useOfflineActions';

interface SyncProgressProps {
  visible?: boolean;
  onClose?: () => void;
}

export const SyncProgress: React.FC<SyncProgressProps> = ({
  visible,
  onClose,
}) => {
  const syncStatus = useSelector(selectSyncStatus);
  const { triggerSync } = useOfflineActions();

  const isVisible = visible !== undefined ? visible : syncStatus.isActive;

  const handleRetrySync = async () => {
    await triggerSync();
  };

  if (!isVisible) {
    return null;
  }

  return (
    <Modal
      visible={isVisible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.container}>
          <View style={styles.header}>
            <Text style={styles.title}>Syncing Data</Text>
            {onClose && (
              <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                <Ionicons name="close" size={24} color="#666" />
              </TouchableOpacity>
            )}
          </View>

          <View style={styles.content}>
            {syncStatus.isActive ? (
              <>
                <ActivityIndicator
                  size="large"
                  color="#007AFF"
                  style={styles.spinner}
                />

                <View style={styles.progressContainer}>
                  <View style={styles.progressBar}>
                    <View
                      style={[
                        styles.progressFill,
                        { width: `${syncStatus.progress}%` },
                      ]}
                    />
                  </View>
                  <Text style={styles.progressText}>
                    {Math.round(syncStatus.progress)}%
                  </Text>
                </View>

                {syncStatus.currentAction && (
                  <Text style={styles.currentAction}>
                    {syncStatus.currentAction}
                  </Text>
                )}
              </>
            ) : (
              <View style={styles.completedContainer}>
                <Ionicons
                  name="checkmark-circle"
                  size={48}
                  color="#4CAF50"
                  style={styles.completedIcon}
                />
                <Text style={styles.completedText}>Sync Complete</Text>
                {syncStatus.lastSyncTime && (
                  <Text style={styles.lastSyncText}>
                    Last synced:{' '}
                    {new Date(syncStatus.lastSyncTime).toLocaleTimeString()}
                  </Text>
                )}
              </View>
            )}

            {syncStatus.errors.length > 0 && (
              <View style={styles.errorsContainer}>
                <Text style={styles.errorsTitle}>Sync Errors:</Text>
                {syncStatus.errors.slice(0, 3).map((error, index) => (
                  <Text key={index} style={styles.errorText}>
                    • {error}
                  </Text>
                ))}
                {syncStatus.errors.length > 3 && (
                  <Text style={styles.moreErrorsText}>
                    +{syncStatus.errors.length - 3} more errors
                  </Text>
                )}

                <TouchableOpacity
                  style={styles.retryButton}
                  onPress={handleRetrySync}
                >
                  <Ionicons name="refresh" size={16} color="white" />
                  <Text style={styles.retryButtonText}>Retry Sync</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  container: {
    backgroundColor: 'white',
    borderRadius: 12,
    margin: 20,
    minWidth: 300,
    maxWidth: '90%',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
  },
  closeButton: {
    padding: 4,
  },
  content: {
    padding: 20,
  },
  spinner: {
    marginBottom: 20,
  },
  progressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  progressBar: {
    flex: 1,
    height: 8,
    backgroundColor: '#E0E0E0',
    borderRadius: 4,
    marginRight: 12,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#007AFF',
    borderRadius: 4,
  },
  progressText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    minWidth: 40,
    textAlign: 'right',
  },
  currentAction: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    fontStyle: 'italic',
  },
  completedContainer: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  completedIcon: {
    marginBottom: 12,
  },
  completedText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#4CAF50',
    marginBottom: 8,
  },
  lastSyncText: {
    fontSize: 14,
    color: '#666',
  },
  errorsContainer: {
    marginTop: 16,
    padding: 16,
    backgroundColor: '#FFF5F5',
    borderRadius: 8,
    borderLeftWidth: 4,
    borderLeftColor: '#FF6B6B',
  },
  errorsTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#D32F2F',
    marginBottom: 8,
  },
  errorText: {
    fontSize: 13,
    color: '#D32F2F',
    marginBottom: 4,
  },
  moreErrorsText: {
    fontSize: 13,
    color: '#D32F2F',
    fontStyle: 'italic',
    marginTop: 4,
  },
  retryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FF6B6B',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
    marginTop: 12,
  },
  retryButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 6,
  },
});
