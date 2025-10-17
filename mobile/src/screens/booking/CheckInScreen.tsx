import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Linking,
  Clipboard,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { Booking } from '@vacation-rental/shared-types';
import { ApiClient } from '@vacation-rental/api-client';
import { QRCodeDisplay } from '../../components/booking/QRCodeDisplay';
import { CheckInInfo } from '../../components/booking/CheckInInfo';
import { HostContactCard } from '../../components/booking/HostContactCard';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { EmptyState } from '../../components/common/EmptyState';
import log from '../../utils/logger';

type CheckInRouteProp = RouteProp<
  { CheckIn: { bookingId: string } },
  'CheckIn'
>;

interface CheckInData {
  accessCode?: string;
  qrCode?: string;
  instructions: string;
  emergencyContact?: string;
  wifiCredentials?: {
    network: string;
    password: string;
  };
  keyLocation?: string;
  checkInTime: string;
  checkOutTime: string;
  propertyRules?: string[];
  emergencyInfo?: {
    police: string;
    fire: string;
    medical: string;
    propertyManager: string;
  };
}

export const CheckInScreen: React.FC = () => {
  const navigation = useNavigation();
  const route = useRoute<CheckInRouteProp>();
  const { bookingId } = route.params;

  const [booking, setBooking] = useState<Booking | null>(null);
  const [checkInData, setCheckInData] = useState<CheckInData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isCheckingIn, setIsCheckingIn] = useState(false);
  const [hasCheckedIn, setHasCheckedIn] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Initialize API client
  const apiClient = new ApiClient({
    baseUrl: __DEV__ ? 'http://localhost:3000' : 'https://your-api-domain.com',
    getAuthToken: async () => {
      return 'your-auth-token';
    },
  });

  const loadCheckInData = async () => {
    setIsLoading(true);
    setError(null);

    try {
      // Load booking details
      const bookingData = (await apiClient.getBooking(bookingId)) as Booking;
      setBooking(bookingData);

      // Check if already checked in
      const now = new Date();
      const checkInDate = new Date(bookingData.check_in);
      const checkOutDate = new Date(bookingData.check_out);

      const isCurrentStay = now >= checkInDate && now <= checkOutDate;
      setHasCheckedIn(isCurrentStay && bookingData.status === 'confirmed');

      // Load check-in instructions (mock data for now)
      const mockCheckInData: CheckInData = {
        accessCode: '1234#',
        qrCode: `checkin-${bookingId}`,
        instructions: `Welcome to ${bookingData.property?.title}!\n\nYour check-in is available after 3:00 PM. Please follow the instructions below to access your accommodation.`,
        emergencyContact: '+1 (555) 123-4567',
        wifiCredentials: {
          network: 'PropertyWiFi_Guest',
          password: 'Welcome2023!',
        },
        keyLocation:
          'Lockbox located next to the front door. Use access code to open.',
        checkInTime: '3:00 PM',
        checkOutTime: '11:00 AM',
        propertyRules: [
          'No smoking inside the property',
          'Quiet hours: 10 PM - 8 AM',
          'Maximum occupancy: ' + bookingData.guests + ' guests',
          'No pets allowed (unless pre-approved)',
          'Please keep the property clean and tidy',
        ],
        emergencyInfo: {
          police: '911',
          fire: '911',
          medical: '911',
          propertyManager: '+1 (555) 123-4567',
        },
      };

      setCheckInData(mockCheckInData);
    } catch (error) {
      log.error('Failed to load check-in data:', error);
      setError(
        error instanceof Error
          ? error.message
          : 'Failed to load check-in information'
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleCheckIn = async () => {
    if (!booking) return;

    setIsCheckingIn(true);

    try {
      // Perform check-in API call
      const result = await (
        apiClient as unknown as {
          checkIn: (id: string, data: unknown) => Promise<unknown>;
        }
      ).checkIn(booking.id, {
        checkInTime: new Date().toISOString(),
        deviceInfo: {
          platform: 'mobile',
          timestamp: Date.now(),
        },
      });

      setHasCheckedIn(true);

      Alert.alert(
        'Check-in Successful!',
        'Welcome to your accommodation. Enjoy your stay!',
        [{ text: 'OK' }]
      );

      log.info('Check-in successful:', result);
    } catch (error) {
      log.error('Check-in failed:', error);
      Alert.alert(
        'Check-in Failed',
        error instanceof Error
          ? error.message
          : 'Unable to complete check-in. Please try again or contact the host.'
      );
    } finally {
      setIsCheckingIn(false);
    }
  };

  const handleCopyAccessCode = async () => {
    if (checkInData?.accessCode) {
      await Clipboard.setString(checkInData.accessCode);
      Alert.alert('Copied', 'Access code copied to clipboard');
    }
  };

  const handleCopyWiFiPassword = async () => {
    if (checkInData?.wifiCredentials?.password) {
      await Clipboard.setString(checkInData.wifiCredentials.password);
      Alert.alert('Copied', 'WiFi password copied to clipboard');
    }
  };

  const handleCallEmergency = (number: string) => {
    Linking.openURL(`tel:${number}`);
  };

  const handleContactHost = () => {
    (
      navigation as unknown as {
        navigate: (screen: string, params?: unknown) => void;
      }
    ).navigate('Messages', {
      conversationId: `booking-${booking?.id}`,
      recipientId: booking?.property?.host_id,
    });
  };

  const handleGetDirections = () => {
    if (!booking?.property?.latitude || !booking?.property?.longitude) return;

    const url = `https://maps.google.com/?q=${booking.property.latitude},${booking.property.longitude}`;
    Linking.openURL(url);
  };

  const canCheckIn = () => {
    if (!booking || !checkInData) return false;

    const now = new Date();
    const checkInDate = new Date(booking.check_in);
    const checkInTime = new Date(checkInDate);
    checkInTime.setHours(15, 0, 0, 0); // 3:00 PM

    return now >= checkInTime && !hasCheckedIn;
  };

  const getCheckInStatus = () => {
    if (hasCheckedIn) return 'checked_in';
    if (canCheckIn()) return 'available';

    const now = new Date();
    const checkInDate = new Date(booking?.check_in || '');
    const checkInTime = new Date(checkInDate);
    checkInTime.setHours(15, 0, 0, 0);

    if (now < checkInTime) return 'too_early';
    return 'unavailable';
  };

  if (isLoading) {
    return <LoadingSpinner message="Loading check-in information..." />;
  }

  if (error || !booking || !checkInData) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
          >
            <Ionicons name="arrow-back" size={24} color="#333" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Check-in</Text>
          <View style={styles.placeholder} />
        </View>
        <EmptyState
          icon="alert-circle"
          title="Unable to Load Check-in Info"
          message={error || 'Check-in information not available'}
          actionText="Try Again"
          onAction={loadCheckInData}
        />
      </SafeAreaView>
    );
  }

  const checkInStatus = getCheckInStatus();

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Ionicons name="arrow-back" size={24} color="#333" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Check-in</Text>
        <TouchableOpacity
          style={styles.directionsButton}
          onPress={handleGetDirections}
        >
          <Ionicons name="navigate-outline" size={24} color="#007AFF" />
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Status Banner */}
        <View
          style={[
            styles.statusBanner,
            checkInStatus === 'checked_in' && styles.statusBannerSuccess,
            checkInStatus === 'available' && styles.statusBannerReady,
            checkInStatus === 'too_early' && styles.statusBannerWaiting,
          ]}
        >
          <Ionicons
            name={
              checkInStatus === 'checked_in'
                ? 'checkmark-circle'
                : checkInStatus === 'available'
                  ? 'key'
                  : 'time'
            }
            size={24}
            color="#fff"
          />
          <Text style={styles.statusText}>
            {checkInStatus === 'checked_in' && 'Checked In Successfully'}
            {checkInStatus === 'available' && 'Ready for Check-in'}
            {checkInStatus === 'too_early' && 'Check-in Available at 3:00 PM'}
            {checkInStatus === 'unavailable' && 'Check-in Not Available'}
          </Text>
        </View>

        {/* Property Info */}
        <View style={styles.section}>
          <Text style={styles.propertyTitle}>
            {booking.property?.title || 'Property'}
          </Text>
          <View style={styles.propertyLocation}>
            <Ionicons name="location-outline" size={16} color="#666" />
            <Text style={styles.locationText}>
              {booking.property?.city}, {booking.property?.state}
            </Text>
          </View>
          <View style={styles.checkInTimes}>
            <Text style={styles.timeText}>
              Check-in: After {checkInData.checkInTime} • Check-out: Before{' '}
              {checkInData.checkOutTime}
            </Text>
          </View>
        </View>

        {/* Access Information */}
        {(checkInStatus === 'available' || checkInStatus === 'checked_in') && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Access Information</Text>

            {/* Access Code */}
            {checkInData.accessCode && (
              <View style={styles.accessItem}>
                <View style={styles.accessHeader}>
                  <Ionicons name="key-outline" size={20} color="#007AFF" />
                  <Text style={styles.accessLabel}>Access Code</Text>
                </View>
                <View style={styles.accessCodeContainer}>
                  <Text style={styles.accessCode}>
                    {checkInData.accessCode}
                  </Text>
                  <TouchableOpacity
                    style={styles.copyButton}
                    onPress={handleCopyAccessCode}
                  >
                    <Ionicons name="copy-outline" size={16} color="#007AFF" />
                  </TouchableOpacity>
                </View>
                <Text style={styles.accessDescription}>
                  {checkInData.keyLocation}
                </Text>
              </View>
            )}

            {/* QR Code */}
            {checkInData.qrCode && (
              <View style={styles.accessItem}>
                <View style={styles.accessHeader}>
                  <Ionicons name="qr-code-outline" size={20} color="#007AFF" />
                  <Text style={styles.accessLabel}>Digital Key</Text>
                </View>
                <QRCodeDisplay value={checkInData.qrCode} />
                <Text style={styles.accessDescription}>
                  Scan this QR code at the property entrance
                </Text>
              </View>
            )}
          </View>
        )}

        {/* Check-in Instructions */}
        <CheckInInfo
          instructions={checkInData.instructions}
          rules={checkInData.propertyRules}
        />

        {/* WiFi Information */}
        {checkInData.wifiCredentials && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>WiFi Access</Text>
            <View style={styles.wifiContainer}>
              <View style={styles.wifiItem}>
                <Text style={styles.wifiLabel}>Network</Text>
                <Text style={styles.wifiValue}>
                  {checkInData.wifiCredentials.network}
                </Text>
              </View>
              <View style={styles.wifiItem}>
                <Text style={styles.wifiLabel}>Password</Text>
                <View style={styles.wifiPasswordContainer}>
                  <Text style={styles.wifiValue}>
                    {checkInData.wifiCredentials.password}
                  </Text>
                  <TouchableOpacity
                    style={styles.copyButton}
                    onPress={handleCopyWiFiPassword}
                  >
                    <Ionicons name="copy-outline" size={16} color="#007AFF" />
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          </View>
        )}

        {/* Host Contact */}
        <HostContactCard
          onMessage={handleContactHost}
          onCall={() => handleCallEmergency(checkInData.emergencyContact || '')}
          emergencyContact={checkInData.emergencyContact}
        />

        {/* Emergency Information */}
        {checkInData.emergencyInfo && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Emergency Contacts</Text>
            <View style={styles.emergencyGrid}>
              <TouchableOpacity
                style={styles.emergencyButton}
                onPress={() =>
                  handleCallEmergency(checkInData.emergencyInfo!.police)
                }
              >
                <Ionicons name="shield-outline" size={24} color="#FF3B30" />
                <Text style={styles.emergencyLabel}>Police</Text>
                <Text style={styles.emergencyNumber}>
                  {checkInData.emergencyInfo.police}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.emergencyButton}
                onPress={() =>
                  handleCallEmergency(checkInData.emergencyInfo!.medical)
                }
              >
                <Ionicons name="medical-outline" size={24} color="#FF3B30" />
                <Text style={styles.emergencyLabel}>Medical</Text>
                <Text style={styles.emergencyNumber}>
                  {checkInData.emergencyInfo.medical}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.emergencyButton}
                onPress={() =>
                  handleCallEmergency(
                    checkInData.emergencyInfo!.propertyManager
                  )
                }
              >
                <Ionicons name="person-outline" size={24} color="#007AFF" />
                <Text style={styles.emergencyLabel}>Property Manager</Text>
                <Text style={styles.emergencyNumber}>
                  {checkInData.emergencyInfo.propertyManager}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Check-in Button */}
        {checkInStatus === 'available' && (
          <View style={styles.checkInButtonContainer}>
            <TouchableOpacity
              style={styles.checkInButton}
              onPress={handleCheckIn}
              disabled={isCheckingIn}
            >
              {isCheckingIn ? (
                <LoadingSpinner size="small" color="#fff" />
              ) : (
                <>
                  <Ionicons
                    name="checkmark-circle-outline"
                    size={20}
                    color="#fff"
                  />
                  <Text style={styles.checkInButtonText}>
                    Complete Check-in
                  </Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        )}

        {/* Bottom spacing */}
        <View style={styles.bottomSpacing} />
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f8f8',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#f8f8f8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
  },
  directionsButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#f8f8f8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholder: {
    width: 40,
  },
  content: {
    flex: 1,
  },
  statusBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    paddingHorizontal: 20,
    backgroundColor: '#666',
  },
  statusBannerSuccess: {
    backgroundColor: '#34C759',
  },
  statusBannerReady: {
    backgroundColor: '#007AFF',
  },
  statusBannerWaiting: {
    backgroundColor: '#FF9500',
  },
  statusText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
    marginLeft: 8,
  },
  section: {
    backgroundColor: '#fff',
    marginTop: 8,
    paddingHorizontal: 16,
    paddingVertical: 20,
  },
  propertyTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#333',
    marginBottom: 8,
  },
  propertyLocation: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  locationText: {
    fontSize: 16,
    color: '#666',
    marginLeft: 4,
  },
  checkInTimes: {
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  timeText: {
    fontSize: 14,
    color: '#666',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginBottom: 16,
  },
  accessItem: {
    marginBottom: 24,
  },
  accessHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  accessLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginLeft: 8,
  },
  accessCodeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8f8f8',
    borderRadius: 8,
    padding: 16,
    marginBottom: 8,
  },
  accessCode: {
    flex: 1,
    fontSize: 24,
    fontWeight: '700',
    color: '#333',
    fontFamily: 'monospace',
  },
  copyButton: {
    padding: 8,
  },
  accessDescription: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
  },
  wifiContainer: {
    backgroundColor: '#f8f8f8',
    borderRadius: 8,
    padding: 16,
  },
  wifiItem: {
    marginBottom: 12,
  },
  wifiLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
    marginBottom: 4,
  },
  wifiValue: {
    fontSize: 16,
    color: '#333',
    fontFamily: 'monospace',
  },
  wifiPasswordContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  emergencyGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  emergencyButton: {
    flex: 1,
    minWidth: '45%',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 12,
    backgroundColor: '#f8f8f8',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  emergencyLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginTop: 8,
    marginBottom: 4,
  },
  emergencyNumber: {
    fontSize: 12,
    color: '#666',
  },
  checkInButtonContainer: {
    backgroundColor: '#fff',
    marginTop: 8,
    paddingHorizontal: 16,
    paddingVertical: 20,
  },
  checkInButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#34C759',
    borderRadius: 12,
    paddingVertical: 16,
    paddingHorizontal: 20,
  },
  checkInButtonText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#fff',
    marginLeft: 8,
  },
  bottomSpacing: {
    height: 20,
  },
});
