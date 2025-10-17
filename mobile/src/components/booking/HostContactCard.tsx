import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface HostContactCardProps {
  onMessage: () => void;
  onCall: () => void;
  emergencyContact?: string;
  hostName?: string;
  hostAvatar?: string;
  responseTime?: string;
}

export const HostContactCard: React.FC<HostContactCardProps> = ({
  onMessage,
  onCall,
  emergencyContact,
  hostName = 'Your Host',
  responseTime = 'Usually responds within an hour',
}) => {
  return (
    <View style={styles.container}>
      <Text style={styles.sectionTitle}>Need Help?</Text>

      <View style={styles.hostCard}>
        <View style={styles.hostInfo}>
          <View style={styles.hostAvatar}>
            <Ionicons name="person" size={24} color="#007AFF" />
          </View>
          <View style={styles.hostDetails}>
            <Text style={styles.hostName}>{hostName}</Text>
            <Text style={styles.responseTime}>{responseTime}</Text>
            {emergencyContact && (
              <Text style={styles.emergencyContact}>
                Emergency: {emergencyContact}
              </Text>
            )}
          </View>
        </View>

        <View style={styles.contactButtons}>
          <TouchableOpacity style={styles.contactButton} onPress={onMessage}>
            <Ionicons name="chatbubble-outline" size={20} color="#007AFF" />
            <Text style={styles.contactButtonText}>Message</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.contactButton} onPress={onCall}>
            <Ionicons name="call-outline" size={20} color="#007AFF" />
            <Text style={styles.contactButtonText}>Call</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Quick Help Topics */}
      <View style={styles.helpTopics}>
        <Text style={styles.helpTopicsTitle}>Common Questions</Text>
        <View style={styles.helpTopicsList}>
          <TouchableOpacity style={styles.helpTopic} onPress={onMessage}>
            <Ionicons name="key-outline" size={16} color="#666" />
            <Text style={styles.helpTopicText}>Access issues</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.helpTopic} onPress={onMessage}>
            <Ionicons name="wifi-outline" size={16} color="#666" />
            <Text style={styles.helpTopicText}>WiFi problems</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.helpTopic} onPress={onMessage}>
            <Ionicons name="bulb-outline" size={16} color="#666" />
            <Text style={styles.helpTopicText}>Utilities</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.helpTopic} onPress={onMessage}>
            <Ionicons name="help-circle-outline" size={16} color="#666" />
            <Text style={styles.helpTopicText}>Other questions</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#fff',
    marginTop: 8,
    paddingHorizontal: 16,
    paddingVertical: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginBottom: 16,
  },
  hostCard: {
    backgroundColor: '#f8f8f8',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  hostInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  hostAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#e3f2fd',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  hostDetails: {
    flex: 1,
  },
  hostName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 2,
  },
  responseTime: {
    fontSize: 14,
    color: '#666',
    marginBottom: 2,
  },
  emergencyContact: {
    fontSize: 12,
    color: '#FF3B30',
    fontWeight: '500',
  },
  contactButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  contactButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: '#fff',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#007AFF',
  },
  contactButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#007AFF',
    marginLeft: 6,
  },
  helpTopics: {
    marginTop: 8,
  },
  helpTopicsTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 12,
  },
  helpTopicsList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  helpTopic: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: '#f8f8f8',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  helpTopicText: {
    fontSize: 12,
    color: '#666',
    marginLeft: 4,
  },
});
