import AsyncStorage from '@react-native-async-storage/async-storage';
import { logger } from './logger';
import type { User, Property, Booking } from '@vacation-rental/shared-types';

/**
 * Test data patterns based on the web app's mock-auth.ts structure
 */
export interface TestUser {
  id: string;
  email: string;
  password: string;
  profile: Omit<User, 'id' | 'email'>;
}

export interface TestProperty extends Omit<Property, 'id' | 'host_id'> {
  id: string;
  host_id: string;
}

export interface TestBooking
  extends Omit<Booking, 'id' | 'property_id' | 'guest_id'> {
  id: string;
  property_id: string;
  guest_id: string;
}

/**
 * Mock test data following the established patterns
 */
const TEST_USERS: Record<string, TestUser> = {
  'admin@privatestays.com': {
    id: 'admin-test-001',
    email: 'admin@privatestays.com',
    password: 'demo123',
    profile: {
      full_name: 'Admin User',
      is_admin: true,
      is_host: true,
      bio: 'Test admin user for E2E testing',
      avatar_url: null,
      phone: '+1234567890',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    },
  },
  'host@privatestays.com': {
    id: 'host-test-001',
    email: 'host@privatestays.com',
    password: 'demo123',
    profile: {
      full_name: 'Host User',
      is_admin: false,
      is_host: true,
      bio: 'Test host user for E2E testing',
      avatar_url: null,
      phone: '+1234567891',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    },
  },
  'guest@privatestays.com': {
    id: 'guest-test-001',
    email: 'guest@privatestays.com',
    password: 'demo123',
    profile: {
      full_name: 'Guest User',
      is_admin: false,
      is_host: false,
      bio: 'Test guest user for E2E testing',
      avatar_url: null,
      phone: '+1234567892',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    },
  },
};

const TEST_PROPERTIES: TestProperty[] = [
  {
    id: 'property-test-001',
    host_id: 'host-test-001',
    title: 'Luxury Beach House E2E Test',
    description: 'Beautiful beachfront property for E2E testing',
    address: '123 Beach Drive',
    city: 'Malibu',
    state: 'CA',
    country: 'USA',
    postal_code: '90265',
    latitude: 34.0259,
    longitude: -118.7798,
    price_per_night: 450,
    max_guests: 8,
    bedrooms: 4,
    bathrooms: 3,
    amenities: ['WiFi', 'Kitchen', 'Pool', 'Beach Access'],
    images: [
      'https://images.pexels.com/photos/1438832/pexels-photo-1438832.jpeg',
      'https://images.pexels.com/photos/2029667/pexels-photo-2029667.jpeg',
    ],
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'property-test-002',
    host_id: 'host-test-001',
    title: 'Mountain Cabin E2E Test',
    description: 'Cozy mountain retreat for E2E testing',
    address: '456 Mountain Road',
    city: 'Aspen',
    state: 'CO',
    country: 'USA',
    postal_code: '81611',
    latitude: 39.1911,
    longitude: -106.8175,
    price_per_night: 320,
    max_guests: 6,
    bedrooms: 3,
    bathrooms: 2,
    amenities: ['WiFi', 'Fireplace', 'Ski Access', 'Mountain View'],
    images: [
      'https://images.pexels.com/photos/2082087/pexels-photo-2082087.jpeg',
    ],
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
];

const TEST_BOOKINGS: TestBooking[] = [
  {
    id: 'booking-test-001',
    property_id: 'property-test-001',
    guest_id: 'guest-test-001',
    check_in: new Date(Date.now() + 86400000 * 7).toISOString(), // 7 days from now
    check_out: new Date(Date.now() + 86400000 * 10).toISOString(), // 10 days from now
    guests: 2,
    total_price: 1350, // 3 nights * $450
    status: 'confirmed',
    payment_status: 'paid',
    payment_intent_id: 'pi_test_123',
    special_requests: 'Late check-in requested',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
];

/**
 * Test data manager for E2E tests
 * Manages mock data lifecycle and provides utilities for test scenarios
 */
export class TestDataManager {
  private testDataPrefix = 'e2e_test_data_';
  private activeTestData: Set<string> = new Set();

  /**
   * Initialize test data manager
   */
  async initialize(): Promise<void> {
    try {
      logger.info('🔄 Initializing Test Data Manager');

      // Clear any existing test data
      await this.clearAllTestData();

      // Set up base test data
      await this.setupBaseTestData();

      logger.info('✅ Test Data Manager initialized successfully');
    } catch (error) {
      logger.error('❌ Failed to initialize Test Data Manager', { error });
      throw error;
    }
  }

  /**
   * Set up base test data (users, properties, bookings)
   */
  private async setupBaseTestData(): Promise<void> {
    try {
      // Store test users
      for (const [user] of Object.entries(TEST_USERS)) {
        await this.storeTestData(`user_${user.id}`, user);
      }

      // Store test properties
      for (const property of TEST_PROPERTIES) {
        await this.storeTestData(`property_${property.id}`, property);
      }

      // Store test bookings
      for (const booking of TEST_BOOKINGS) {
        await this.storeTestData(`booking_${booking.id}`, booking);
      }

      logger.info('📦 Base test data setup complete', {
        users: Object.keys(TEST_USERS).length,
        properties: TEST_PROPERTIES.length,
        bookings: TEST_BOOKINGS.length,
      });
    } catch (error) {
      logger.error('❌ Failed to setup base test data', { error });
      throw error;
    }
  }

  /**
   * Store test data with tracking
   */
  private async storeTestData(key: string, data: unknown): Promise<void> {
    const fullKey = this.testDataPrefix + key;
    await AsyncStorage.setItem(fullKey, JSON.stringify(data));
    this.activeTestData.add(fullKey);
  }

  /**
   * Get test user by email
   */
  async getTestUser(email: string): Promise<TestUser | null> {
    try {
      const user = TEST_USERS[email];
      if (!user) {
        logger.warn(`Test user not found: ${email}`);
        return null;
      }
      return user;
    } catch (error) {
      logger.error('Failed to get test user', { error, email });
      return null;
    }
  }

  /**
   * Get all test users
   */
  getTestUsers(): TestUser[] {
    return Object.values(TEST_USERS);
  }

  /**
   * Get test property by ID
   */
  async getTestProperty(propertyId: string): Promise<TestProperty | null> {
    try {
      const key = `property_${propertyId}`;
      const stored = await AsyncStorage.getItem(this.testDataPrefix + key);
      return stored ? JSON.parse(stored) : null;
    } catch (error) {
      logger.error('Failed to get test property', { error, propertyId });
      return null;
    }
  }

  /**
   * Get all test properties
   */
  async getTestProperties(): Promise<TestProperty[]> {
    try {
      const properties: TestProperty[] = [];
      for (const property of TEST_PROPERTIES) {
        const stored = await this.getTestProperty(property.id);
        if (stored) {
          properties.push(stored);
        }
      }
      return properties;
    } catch (error) {
      logger.error('Failed to get test properties', { error });
      return [];
    }
  }

  /**
   * Create test booking
   */
  async createTestBooking(
    bookingData: Partial<TestBooking>
  ): Promise<TestBooking> {
    try {
      const booking: TestBooking = {
        id: `booking-test-${Date.now()}`,
        property_id: bookingData.property_id || 'property-test-001',
        guest_id: bookingData.guest_id || 'guest-test-001',
        check_in:
          bookingData.check_in || new Date(Date.now() + 86400000).toISOString(),
        check_out:
          bookingData.check_out ||
          new Date(Date.now() + 86400000 * 3).toISOString(),
        guests: bookingData.guests || 2,
        total_price: bookingData.total_price || 900,
        status: bookingData.status || 'pending',
        payment_status: bookingData.payment_status || 'unpaid',
        payment_intent_id: bookingData.payment_intent_id || null,
        special_requests: bookingData.special_requests || null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      await this.storeTestData(`booking_${booking.id}`, booking);

      logger.info('🆕 Test booking created', { bookingId: booking.id });
      return booking;
    } catch (error) {
      logger.error('Failed to create test booking', { error });
      throw error;
    }
  }

  /**
   * Update test booking
   */
  async updateTestBooking(
    bookingId: string,
    updates: Partial<TestBooking>
  ): Promise<TestBooking> {
    try {
      const existing = await this.getTestBooking(bookingId);
      if (!existing) {
        throw new Error(`Booking not found: ${bookingId}`);
      }

      const updated: TestBooking = {
        ...existing,
        ...updates,
        updated_at: new Date().toISOString(),
      };

      await this.storeTestData(`booking_${bookingId}`, updated);

      logger.info('📝 Test booking updated', { bookingId, updates });
      return updated;
    } catch (error) {
      logger.error('Failed to update test booking', { error, bookingId });
      throw error;
    }
  }

  /**
   * Get test booking by ID
   */
  async getTestBooking(bookingId: string): Promise<TestBooking | null> {
    try {
      const key = `booking_${bookingId}`;
      const stored = await AsyncStorage.getItem(this.testDataPrefix + key);
      return stored ? JSON.parse(stored) : null;
    } catch (error) {
      logger.error('Failed to get test booking', { error, bookingId });
      return null;
    }
  }

  /**
   * Set up test data for offline scenarios
   */
  async setupOfflineTestData(): Promise<void> {
    try {
      logger.info('📱 Setting up offline test data');

      // Create offline queue entries
      const offlineActions = [
        {
          id: 'offline-action-001',
          type: 'CREATE_BOOKING',
          data: {
            property_id: 'property-test-001',
            guest_id: 'guest-test-001',
            check_in: new Date(Date.now() + 86400000 * 14).toISOString(),
            check_out: new Date(Date.now() + 86400000 * 17).toISOString(),
            guests: 4,
          },
          timestamp: Date.now(),
          retries: 0,
        },
      ];

      await this.storeTestData('offline_queue', offlineActions);

      logger.info('✅ Offline test data setup complete');
    } catch (error) {
      logger.error('Failed to setup offline test data', { error });
      throw error;
    }
  }

  /**
   * Clean up test data for specific test
   */
  async cleanupTestData(testName: string): Promise<void> {
    try {
      logger.debug(`🧹 Cleaning up test data for: ${testName}`);

      // Remove test-specific data (bookings created during test)
      const keys = await AsyncStorage.getAllKeys();
      const testKeys = keys.filter(
        key =>
          key.startsWith(this.testDataPrefix) &&
          key.includes(testName.toLowerCase())
      );

      if (testKeys.length > 0) {
        await AsyncStorage.multiRemove(testKeys);
        testKeys.forEach(key => this.activeTestData.delete(key));

        logger.debug(`Removed ${testKeys.length} test-specific data items`);
      }
    } catch (error) {
      logger.error('Failed to cleanup test data', { error, testName });
    }
  }

  /**
   * Clear all test data
   */
  private async clearAllTestData(): Promise<void> {
    try {
      const keys = await AsyncStorage.getAllKeys();
      const testKeys = keys.filter(key => key.startsWith(this.testDataPrefix));

      if (testKeys.length > 0) {
        await AsyncStorage.multiRemove(testKeys);
        this.activeTestData.clear();

        logger.debug(`Cleared ${testKeys.length} test data items`);
      }
    } catch (error) {
      logger.error('Failed to clear test data', { error });
      throw error;
    }
  }

  /**
   * Get invite codes for testing
   */
  getTestInviteCodes(): string[] {
    return ['ADMIN2024', 'HOST2024', 'DEMO2024', 'UNLIMITED'];
  }

  /**
   * Cleanup all test data (called during teardown)
   */
  async cleanup(): Promise<void> {
    try {
      logger.info('🧹 Cleaning up Test Data Manager');
      await this.clearAllTestData();
      logger.info('✅ Test Data Manager cleanup complete');
    } catch (error) {
      logger.error('Failed to cleanup Test Data Manager', { error });
    }
  }

  /**
   * Create test data snapshot for debugging
   */
  async createDataSnapshot(testName: string): Promise<void> {
    try {
      const snapshot = {
        testName,
        timestamp: new Date().toISOString(),
        users: await Promise.all(
          Object.keys(TEST_USERS).map(email => this.getTestUser(email))
        ),
        properties: await this.getTestProperties(),
        activeDataKeys: Array.from(this.activeTestData),
      };

      await this.storeTestData(`snapshot_${testName}_${Date.now()}`, snapshot);

      logger.info('📸 Test data snapshot created', { testName });
    } catch (error) {
      logger.error('Failed to create data snapshot', { error, testName });
    }
  }
}
