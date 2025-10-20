import { device, element, by, waitFor, expect } from 'detox';
import { createTestLogger, measureExecutionTime } from '../utils/logger';
import { TestUser, TestProperty } from '../utils/test-data-manager';

const testLogger = createTestLogger('Host Property Management E2E');

describe('🏠 Host Property Management E2E Tests', () => {
  let testHost: TestUser | null;
  let testProperty: TestProperty | null;

  beforeAll(async (): Promise<void> => {
    testLogger.info('Starting Host Property Management E2E test suite');

    // Get test host and property data
    testHost = await global.testDataManager.getTestUser(
      'host@privatestays.com'
    );
    const properties = await global.testDataManager.getTestProperties();
    testProperty = properties[0];

    if (!testHost || !testProperty) {
      throw new Error('Required test data not found');
    }

    // Ensure app is launched fresh
    await device.launchApp({
      newInstance: true,
      permissions: {
        notifications: 'YES',
        location: 'inuse',
      },
    });
  });

  beforeEach(async (): Promise<void> => {
    // Reset app state and login as host
    await global.deviceManager.resetAppState();
    await performHostLogin(testHost);
  });

  afterEach(async (): Promise<void> => {
    // Cleanup and take screenshot on failure
    await global.testDataManager.cleanupTestData('host_test');

    const testState = expect.getState();
    if (testState.numPassingAsserts === 0) {
      await global.deviceManager.takeScreenshot('host_test_failed', true);
    }
  });

  describe('Property Listing Management', (): void => {
    it('should successfully create a new property listing', async (): Promise<void> => {
      testLogger.startGroup('Create Property Listing Test');

      try {
        const propertyCreationTime = await measureExecutionTime(
          'Complete Property Creation',
          async () => {
            // Navigate to host dashboard
            await navigateToHostDashboard();

            // Tap "Add Property" button
            await element(by.testID('add-property-button')).tap();

            // Wait for property creation form
            await waitFor(element(by.testID('property-form')))
              .toBeVisible()
              .withTimeout(5000);

            // Fill basic property information
            await element(by.testID('property-title-input')).typeText(
              'Beautiful Beachfront Villa'
            );
            await element(by.testID('property-description-input')).typeText(
              'Stunning 3-bedroom villa with ocean views'
            );
            await element(by.testID('property-address-input')).typeText(
              '123 Ocean Drive, Miami, FL 33139'
            );

            // Set property type
            await element(by.testID('property-type-dropdown')).tap();
            await element(by.text('Villa')).tap();

            // Set number of bedrooms
            await element(by.testID('bedrooms-input')).clearText();
            await element(by.testID('bedrooms-input')).typeText('3');

            // Set number of bathrooms
            await element(by.testID('bathrooms-input')).clearText();
            await element(by.testID('bathrooms-input')).typeText('2');

            // Set maximum guests
            await element(by.testID('max-guests-input')).clearText();
            await element(by.testID('max-guests-input')).typeText('6');

            // Set nightly price
            await element(by.testID('price-input')).clearText();
            await element(by.testID('price-input')).typeText('250');

            // Add amenities
            await scrollToAmenities();
            await element(by.testID('amenity-pool')).tap();
            await element(by.testID('amenity-wifi')).tap();
            await element(by.testID('amenity-parking')).tap();

            // Add photos (simulated)
            await element(by.testID('add-photos-button')).tap();
            await global.deviceManager.simulatePhotoSelection(3);

            // Set availability calendar
            await element(by.testID('availability-tab')).tap();
            await element(by.testID('set-available-button')).tap();

            // Review and submit
            await element(by.testID('review-listing-button')).tap();

            // Confirm submission
            await element(by.testID('submit-listing-button')).tap();

            // Wait for success confirmation
            await waitFor(element(by.testID('listing-success-message')))
              .toBeVisible()
              .withTimeout(10000);

            testLogger.info('✅ Property listing created successfully');
          }
        );

        // Performance assertion
        if (propertyCreationTime > 15000) {
          testLogger.warn('Property creation took longer than expected', {
            propertyCreationTime,
          });
        }

        testLogger.endGroup('Create Property Listing Test');
      } catch (error) {
        testLogger.error('❌ Property creation test failed', { error });
        throw error;
      }
    });

    it('should successfully update property details', async (): Promise<void> => {
      testLogger.startGroup('Update Property Details Test');

      try {
        // Navigate to host dashboard
        await navigateToHostDashboard();

        // Navigate to property management
        await element(by.testID('manage-properties-button')).tap();

        // Select the test property
        await waitFor(element(by.testID(`property-card-${testProperty.id}`)))
          .toBeVisible()
          .withTimeout(5000);

        await element(by.testID(`property-card-${testProperty.id}`)).tap();

        // Navigate to edit mode
        await element(by.testID('edit-property-button')).tap();

        // Update property price
        await element(by.testID('price-input')).clearText();
        await element(by.testID('price-input')).typeText('275');

        // Update description
        await element(by.testID('property-description-input')).clearText();
        await element(by.testID('property-description-input')).typeText(
          'Updated: Stunning 3-bedroom villa with ocean views and private pool'
        );

        // Save changes
        await element(by.testID('save-changes-button')).tap();

        // Verify success message
        await waitFor(element(by.testID('update-success-message')))
          .toBeVisible()
          .withTimeout(5000);

        // Verify updated price is displayed
        await expect(element(by.testID('property-price-display'))).toHaveText(
          '$275'
        );

        testLogger.info('✅ Property details updated successfully');

        testLogger.endGroup('Update Property Details Test');
      } catch (error) {
        testLogger.error('❌ Property update test failed', { error });
        throw error;
      }
    });

    it('should manage property availability calendar', async (): Promise<void> => {
      testLogger.startGroup('Manage Availability Calendar Test');

      try {
        // Navigate to host dashboard
        await navigateToHostDashboard();

        // Navigate to property management
        await element(by.testID('manage-properties-button')).tap();

        // Select the test property
        await waitFor(element(by.testID(`property-card-${testProperty.id}`)))
          .toBeVisible()
          .withTimeout(5000);

        await element(by.testID(`property-card-${testProperty.id}`)).tap();

        // Navigate to calendar management
        await element(by.testID('manage-calendar-button')).tap();

        // Wait for calendar view
        await waitFor(element(by.testID('availability-calendar')))
          .toBeVisible()
          .withTimeout(5000);

        // Block specific dates
        await element(by.testID('block-dates-button')).tap();

        // Select date range (next week)
        const startDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
        const endDate = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);

        await selectDateRange(startDate, endDate);

        // Add reason for blocking
        await element(by.testID('block-reason-input')).typeText('Personal use');

        // Confirm blocking
        await element(by.testID('confirm-block-dates-button')).tap();

        // Verify dates are blocked
        await expect(
          element(by.testID('blocked-dates-indicator'))
        ).toBeVisible();

        // Unblock dates
        await element(by.testID('unblock-dates-button')).tap();
        await element(by.testID('confirm-unblock-button')).tap();

        // Verify dates are available again
        await expect(
          element(by.testID('available-dates-indicator'))
        ).toBeVisible();

        testLogger.info(
          '✅ Property availability calendar managed successfully'
        );

        testLogger.endGroup('Manage Availability Calendar Test');
      } catch (error) {
        testLogger.error('❌ Calendar management test failed', { error });
        throw error;
      }
    });
  });

  describe('Booking Management for Hosts', (): void => {
    it('should view and manage incoming booking requests', async (): Promise<void> => {
      testLogger.startGroup('View Booking Requests Test');

      try {
        // Navigate to host dashboard
        await navigateToHostDashboard();

        // Navigate to booking requests
        await element(by.testID('booking-requests-tab')).tap();

        // Wait for booking requests list
        await waitFor(element(by.testID('booking-requests-list')))
          .toBeVisible()
          .withTimeout(5000);

        // Select a booking request
        await element(by.testID('booking-request-card')).tap();

        // View booking details
        await waitFor(element(by.testID('booking-details-modal')))
          .toBeVisible()
          .withTimeout(3000);

        // Verify guest information is displayed
        await expect(element(by.testID('guest-info-section'))).toBeVisible();

        // Verify property information is displayed
        await expect(element(by.testID('property-info-section'))).toBeVisible();

        // Verify dates and pricing
        await expect(element(by.testID('booking-dates-pricing'))).toBeVisible();

        testLogger.info('✅ Booking requests viewed successfully');

        testLogger.endGroup('View Booking Requests Test');
      } catch (error) {
        testLogger.error('❌ View booking requests test failed', { error });
        throw error;
      }
    });

    it('should accept a booking request', async (): Promise<void> => {
      testLogger.startGroup('Accept Booking Request Test');

      try {
        // Navigate to booking requests
        await element(by.testID('booking-requests-tab')).tap();

        // Select a booking request
        await element(by.testID('booking-request-card')).tap();

        // Accept the booking
        await element(by.testID('accept-booking-button')).tap();

        // Confirm acceptance
        await element(by.testID('confirm-accept-button')).tap();

        // Wait for success message
        await waitFor(element(by.testID('booking-accepted-message')))
          .toBeVisible()
          .withTimeout(5000);

        // Verify booking status changed to "Confirmed"
        await expect(
          element(by.testID('booking-status-confirmed'))
        ).toBeVisible();

        testLogger.info('✅ Booking request accepted successfully');

        testLogger.endGroup('Accept Booking Request Test');
      } catch (error) {
        testLogger.error('❌ Accept booking test failed', { error });
        throw error;
      }
    });

    it('should decline a booking request with reason', async (): Promise<void> => {
      testLogger.startGroup('Decline Booking Request Test');

      try {
        // Navigate to booking requests
        await element(by.testID('booking-requests-tab')).tap();

        // Select a booking request
        await element(by.testID('booking-request-card')).tap();

        // Decline the booking
        await element(by.testID('decline-booking-button')).tap();

        // Select decline reason
        await element(by.testID('decline-reason-dropdown')).tap();
        await element(by.text('Property unavailable')).tap();

        // Add additional message
        await element(by.testID('decline-message-input')).typeText(
          'Unfortunately, we have maintenance scheduled for those dates.'
        );

        // Confirm decline
        await element(by.testID('confirm-decline-button')).tap();

        // Wait for success message
        await waitFor(element(by.testID('booking-declined-message')))
          .toBeVisible()
          .withTimeout(5000);

        // Verify booking status changed to "Declined"
        await expect(
          element(by.testID('booking-status-declined'))
        ).toBeVisible();

        testLogger.info('✅ Booking request declined successfully');

        testLogger.endGroup('Decline Booking Request Test');
      } catch (error) {
        testLogger.error('❌ Decline booking test failed', { error });
        throw error;
      }
    });
  });

  describe('Host Dashboard Analytics', (): void => {
    it('should display property performance metrics', async (): Promise<void> => {
      testLogger.startGroup('Property Performance Metrics Test');

      try {
        // Navigate to host dashboard
        await navigateToHostDashboard();

        // Navigate to analytics section
        await element(by.testID('analytics-tab')).tap();

        // Wait for analytics to load
        await waitFor(element(by.testID('analytics-dashboard')))
          .toBeVisible()
          .withTimeout(5000);

        // Verify key metrics are displayed
        await expect(element(by.testID('occupancy-rate-metric'))).toBeVisible();

        await expect(element(by.testID('total-earnings-metric'))).toBeVisible();

        await expect(element(by.testID('average-rating-metric'))).toBeVisible();

        await expect(
          element(by.testID('upcoming-bookings-metric'))
        ).toBeVisible();

        testLogger.info(
          '✅ Property performance metrics displayed successfully'
        );

        testLogger.endGroup('Property Performance Metrics Test');
      } catch (error) {
        testLogger.error('❌ Analytics display test failed', { error });
        throw error;
      }
    });

    it('should display earnings and payout information', async (): Promise<void> => {
      testLogger.startGroup('Earnings and Payouts Test');

      try {
        // Navigate to host dashboard
        await navigateToHostDashboard();

        // Navigate to earnings section
        await element(by.testID('earnings-tab')).tap();

        // Wait for earnings data to load
        await waitFor(element(by.testID('earnings-dashboard')))
          .toBeVisible()
          .withTimeout(5000);

        // Verify earnings breakdown
        await expect(element(by.testID('total-earnings-amount'))).toBeVisible();

        await expect(
          element(by.testID('pending-payouts-amount'))
        ).toBeVisible();

        await expect(
          element(by.testID('completed-payouts-amount'))
        ).toBeVisible();

        // Verify payout schedule information
        await expect(element(by.testID('payout-schedule-info'))).toBeVisible();

        testLogger.info(
          '✅ Earnings and payout information displayed successfully'
        );

        testLogger.endGroup('Earnings and Payouts Test');
      } catch (error) {
        testLogger.error('❌ Earnings display test failed', { error });
        throw error;
      }
    });
  });

  describe('Host Communication Features', (): void => {
    it('should send message to guest', async (): Promise<void> => {
      testLogger.startGroup('Host-Guest Communication Test');

      try {
        // Navigate to host dashboard
        await navigateToHostDashboard();

        // Navigate to messages
        await element(by.testID('messages-tab')).tap();

        // Wait for messages list
        await waitFor(element(by.testID('messages-list')))
          .toBeVisible()
          .withTimeout(5000);

        // Select a conversation
        await element(by.testID('message-thread')).tap();

        // Wait for message composer
        await waitFor(element(by.testID('message-composer')))
          .toBeVisible()
          .withTimeout(3000);

        // Type and send message
        await element(by.testID('message-input')).typeText(
          'Hello! Welcome to our property. Please let me know if you need anything.'
        );
        await element(by.testID('send-message-button')).tap();

        // Verify message was sent
        await waitFor(element(by.testID('sent-message-indicator')))
          .toBeVisible()
          .withTimeout(3000);

        testLogger.info('✅ Message sent to guest successfully');

        testLogger.endGroup('Host-Guest Communication Test');
      } catch (error) {
        testLogger.error('❌ Communication test failed', { error });
        throw error;
      }
    });

    it('should handle guest inquiry responses', async (): Promise<void> => {
      testLogger.startGroup('Guest Inquiry Response Test');

      try {
        // Navigate to host dashboard
        await navigateToHostDashboard();

        // Navigate to inquiries
        await element(by.testID('inquiries-tab')).tap();

        // Wait for inquiries list
        await waitFor(element(by.testID('inquiries-list')))
          .toBeVisible()
          .withTimeout(5000);

        // Select an inquiry
        await element(by.testID('inquiry-card')).tap();

        // Wait for inquiry details
        await waitFor(element(by.testID('inquiry-details')))
          .toBeVisible()
          .withTimeout(3000);

        // Respond to inquiry
        await element(by.testID('inquiry-response-input')).typeText(
          "Thank you for your inquiry! The property is available for your dates and I'd be happy to host you."
        );

        await element(by.testID('send-response-button')).tap();

        // Verify response was sent
        await waitFor(element(by.testID('response-sent-indicator')))
          .toBeVisible()
          .withTimeout(3000);

        // Verify inquiry status changed to "Responded"
        await expect(
          element(by.testID('inquiry-status-responded'))
        ).toBeVisible();

        testLogger.info('✅ Guest inquiry responded to successfully');

        testLogger.endGroup('Guest Inquiry Response Test');
      } catch (error) {
        testLogger.error('❌ Inquiry response test failed', { error });
        throw error;
      }
    });
  });
});

/**
 * Helper function to perform host login
 */
async function performHostLogin(testHost: TestUser): Promise<void> {
  try {
    // Navigate to login if not already there
    try {
      await waitFor(element(by.testID('login-button')))
        .toBeVisible()
        .withTimeout(3000);

      await element(by.testID('login-button')).tap();
    } catch {
      // Already on login screen or logged in, check which
      const isLoggedIn = await element(by.testID('main-screen')).isVisible();
      if (isLoggedIn) {
        return; // Already logged in
      }
    }

    // Fill in host credentials
    await waitFor(element(by.testID('login-form')))
      .toBeVisible()
      .withTimeout(5000);

    await element(by.testID('email-input')).typeText(testHost.email);
    await element(by.testID('password-input')).typeText(testHost.password);
    await element(by.testID('login-submit-button')).tap();

    // Wait for successful login
    await waitFor(element(by.testID('main-screen')))
      .toBeVisible()
      .withTimeout(10000);

    // Verify we're in host mode
    await waitFor(element(by.testID('host-dashboard')))
      .toBeVisible()
      .withTimeout(5000);
  } catch (error) {
    testLogger.error('Failed to perform host login', {
      error,
      email: testHost.email,
    });
    throw error;
  }
}

/**
 * Helper function to navigate to host dashboard
 */
async function navigateToHostDashboard(): Promise<void> {
  try {
    // If on main screen, navigate to host dashboard
    try {
      await waitFor(element(by.testID('main-screen')))
        .toBeVisible()
        .withTimeout(3000);

      await element(by.testID('host-dashboard-button')).tap();
    } catch {
      // Already on host dashboard
    }

    await waitFor(element(by.testID('host-dashboard')))
      .toBeVisible()
      .withTimeout(5000);
  } catch (error) {
    testLogger.error('Failed to navigate to host dashboard', { error });
    throw error;
  }
}

/**
 * Helper function to scroll to amenities section
 */
async function scrollToAmenities(): Promise<void> {
  try {
    // Scroll down to amenities section
    await element(by.testID('property-form-scroll')).scrollTo('bottom');

    await waitFor(element(by.testID('amenities-section')))
      .toBeVisible()
      .withTimeout(3000);
  } catch (error) {
    testLogger.error('Failed to scroll to amenities', { error });
    throw error;
  }
}

/**
 * Helper function to select date range for availability blocking
 */
async function selectDateRange(startDate: Date, endDate: Date): Promise<void> {
  try {
    // Select start date
    await element(by.testID('start-date-input')).tap();
    await selectDateInPicker(startDate);

    // Select end date
    await element(by.testID('end-date-input')).tap();
    await selectDateInPicker(endDate);
  } catch (error) {
    testLogger.error('Failed to select date range', {
      error,
      startDate,
      endDate,
    });
    throw error;
  }
}

/**
 * Helper function to select date in date picker
 */
async function selectDateInPicker(date: Date): Promise<void> {
  try {
    // Wait for date picker modal
    await waitFor(element(by.testID('date-picker-modal')))
      .toBeVisible()
      .withTimeout(3000);

    // Navigate to correct month/year if needed
    const targetMonth = date.toLocaleDateString('en', {
      month: 'long',
      year: 'numeric',
    });
    await element(by.text(targetMonth)).tap();

    // Select specific day
    const targetDay = date.getDate().toString();
    await element(by.text(targetDay)).tap();

    // Confirm selection
    await element(by.testID('confirm-date-button')).tap();
  } catch (error) {
    testLogger.error('Failed to select date in picker', { error, date });
    throw error;
  }
}
