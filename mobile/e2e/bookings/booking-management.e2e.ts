import { device, element, by, waitFor, expect } from 'detox';
import { createTestLogger, measureExecutionTime } from '../utils/logger';
import {
  TestUser,
  TestBooking,
  TestProperty,
} from '../utils/test-data-manager';

const testLogger = createTestLogger('Booking Management E2E');

describe('📅 Booking Management E2E Tests', () => {
  let testGuest: TestUser;
  let testHost: TestUser;
  let testProperty: TestProperty | null;

  beforeAll(async (): Promise<void> => {
    testLogger.info('Starting Booking Management E2E test suite');

    // Get test users and data
    testGuest = await global.testDataManager.getTestUser(
      'guest@privatestays.com'
    );
    testHost = await global.testDataManager.getTestUser(
      'host@privatestays.com'
    );
    const properties = await global.testDataManager.getTestProperties();
    testProperty = properties[0];

    if (!testGuest || !testHost || !testProperty) {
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
    // Reset app state and login as guest
    await global.deviceManager.resetAppState();
    await performLogin(testGuest);
  });

  afterEach(async (): Promise<void> => {
    // Cleanup and take screenshot on failure
    await global.testDataManager.cleanupTestData('booking_test');

    const testState = expect.getState();
    if (testState.numPassingAsserts === 0) {
      await global.deviceManager.takeScreenshot('booking_test_failed', true);
    }
  });

  describe('Booking Creation Flow', (): void => {
    it('should successfully create a new booking', async (): Promise<void> => {
      testLogger.startGroup('Create Booking Test');

      try {
        const bookingTime = await measureExecutionTime(
          'Complete Booking Creation',
          async () => {
            // Navigate to property details
            await navigateToProperty(testProperty.id);

            // Start booking process
            await element(by.testID('book-now-button')).tap();

            // Wait for booking modal
            await waitFor(element(by.testID('booking-modal')))
              .toBeVisible()
              .withTimeout(5000);

            // Set check-in date (3 days from now)
            const checkInDate = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000);
            await selectDate('checkin-date-picker', checkInDate);

            // Set check-out date (6 days from now)
            const checkOutDate = new Date(Date.now() + 6 * 24 * 60 * 60 * 1000);
            await selectDate('checkout-date-picker', checkOutDate);

            // Set number of guests
            await element(by.testID('guests-input')).clearText();
            await element(by.testID('guests-input')).typeText('2');

            // Review pricing
            await waitFor(element(by.testID('price-breakdown')))
              .toBeVisible()
              .withTimeout(3000);

            // Verify price calculation
            await expect(element(by.testID('total-price'))).toHaveText(
              `$${testProperty.price_per_night * 3}`
            );

            // Add special requests
            await element(by.testID('special-requests-input')).typeText(
              'Please provide late check-in'
            );

            // Proceed to payment
            await element(by.testID('proceed-to-payment-button')).tap();

            // Wait for payment screen
            await waitFor(element(by.testID('payment-form')))
              .toBeVisible()
              .withTimeout(5000);

            // Fill payment details (mock)
            await fillPaymentDetails();

            // Submit booking
            await element(by.testID('submit-booking-button')).tap();

            // Wait for booking confirmation
            await waitFor(element(by.testID('booking-confirmation')))
              .toBeVisible()
              .withTimeout(15000);

            // Verify booking details
            await expect(element(by.testID('booking-id'))).toBeVisible();

            await expect(element(by.text('Booking Confirmed!'))).toBeVisible();
          }
        );

        testLogger.performance('Booking creation completed', { bookingTime });
        testLogger.info('✅ Booking created successfully', {
          property: testProperty.title,
          guest: testGuest.email,
        });

        testLogger.endGroup('Create Booking Test');
      } catch (error) {
        testLogger.error('❌ Booking creation failed', { error });
        throw error;
      }
    });

    it('should validate booking dates and availability', async (): Promise<void> => {
      testLogger.startGroup('Booking Validation Test');

      try {
        await navigateToProperty(testProperty.id);
        await element(by.testID('book-now-button')).tap();

        // Try to set check-out before check-in
        const today = new Date();
        const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000);

        await selectDate('checkin-date-picker', tomorrow);
        await selectDate('checkout-date-picker', today);

        // Should show validation error
        await waitFor(element(by.testID('date-validation-error')))
          .toBeVisible()
          .withTimeout(3000);

        await expect(
          element(by.text('Check-out date must be after check-in date'))
        ).toBeVisible();

        // Try to book in the past
        const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000);
        await selectDate('checkin-date-picker', yesterday);

        await expect(
          element(by.text('Check-in date cannot be in the past'))
        ).toBeVisible();

        // Try to exceed maximum guests
        await selectDate(
          'checkin-date-picker',
          new Date(Date.now() + 24 * 60 * 60 * 1000)
        );
        await selectDate(
          'checkout-date-picker',
          new Date(Date.now() + 48 * 60 * 60 * 1000)
        );

        await element(by.testID('guests-input')).clearText();
        await element(by.testID('guests-input')).typeText('50');

        await expect(
          element(by.text(`Maximum ${testProperty.max_guests} guests allowed`))
        ).toBeVisible();

        testLogger.info('✅ Booking validation working correctly');
        testLogger.endGroup('Booking Validation Test');
      } catch (error) {
        testLogger.error('❌ Booking validation test failed', { error });
        throw error;
      }
    });

    it('should handle booking with insufficient availability', async (): Promise<void> => {
      testLogger.startGroup('Insufficient Availability Test');

      try {
        await navigateToProperty(testProperty.id);
        await element(by.testID('book-now-button')).tap();

        // Try to book dates that are already taken (simulate by API response)
        const bookedStartDate = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);
        const bookedEndDate = new Date(Date.now() + 16 * 24 * 60 * 60 * 1000);

        await selectDate('checkin-date-picker', bookedStartDate);
        await selectDate('checkout-date-picker', bookedEndDate);

        await element(by.testID('guests-input')).typeText('2');
        await element(by.testID('proceed-to-payment-button')).tap();

        // Should show availability error
        await waitFor(element(by.testID('availability-error')))
          .toBeVisible()
          .withTimeout(8000);

        await expect(
          element(by.text('Selected dates are no longer available'))
        ).toBeVisible();

        // Should suggest alternative dates
        await expect(
          element(by.testID('alternative-dates-suggestions'))
        ).toBeVisible();

        testLogger.info('✅ Availability handling working correctly');
        testLogger.endGroup('Insufficient Availability Test');
      } catch (error) {
        testLogger.error('❌ Availability test failed', { error });
        throw error;
      }
    });
  });

  describe('Booking Modification Flow', (): void => {
    let testBooking: TestBooking;

    beforeEach(async (): Promise<void> => {
      // Create a test booking first
      testBooking = await global.testDataManager.createTestBooking({
        property_id: testProperty.id,
        guest_id: testGuest.id,
        check_in: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
        check_out: new Date(
          Date.now() + 10 * 24 * 60 * 60 * 1000
        ).toISOString(),
        guests: 2,
        status: 'confirmed',
      });
    });

    it('should successfully modify booking dates', async (): Promise<void> => {
      testLogger.startGroup('Modify Booking Dates');

      try {
        // Navigate to bookings
        await navigateToBookings();

        // Find and tap on the test booking
        await waitFor(element(by.testID(`booking-item-${testBooking.id}`)))
          .toBeVisible()
          .withTimeout(5000);

        await element(by.testID(`booking-item-${testBooking.id}`)).tap();

        // Wait for booking details
        await waitFor(element(by.testID('booking-details')))
          .toBeVisible()
          .withTimeout(5000);

        // Tap modify button
        await element(by.testID('modify-booking-button')).tap();

        // Wait for modification modal
        await waitFor(element(by.testID('booking-modification-modal')))
          .toBeVisible()
          .withTimeout(5000);

        // Change dates
        const newCheckIn = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);
        const newCheckOut = new Date(Date.now() + 17 * 24 * 60 * 60 * 1000);

        await selectDate('modify-checkin-date-picker', newCheckIn);
        await selectDate('modify-checkout-date-picker', newCheckOut);

        // Review price change
        await waitFor(element(by.testID('price-difference')))
          .toBeVisible()
          .withTimeout(3000);

        // Submit modification
        await element(by.testID('submit-modification-button')).tap();

        // Wait for confirmation
        await waitFor(element(by.testID('modification-confirmation')))
          .toBeVisible()
          .withTimeout(10000);

        await expect(
          element(by.text('Booking modified successfully!'))
        ).toBeVisible();

        // Verify updated booking shows new dates
        const formattedNewCheckIn = newCheckIn.toLocaleDateString();
        await expect(element(by.text(formattedNewCheckIn))).toBeVisible();

        testLogger.info('✅ Booking modification successful', {
          bookingId: testBooking.id,
          newDates: { checkIn: newCheckIn, checkOut: newCheckOut },
        });

        testLogger.endGroup('Modify Booking Dates');
      } catch (error) {
        testLogger.error('❌ Booking modification failed', { error });
        throw error;
      }
    });

    it('should allow guest count modification', async (): Promise<void> => {
      testLogger.startGroup('Modify Guest Count');

      try {
        await navigateToBookings();
        await element(by.testID(`booking-item-${testBooking.id}`)).tap();
        await element(by.testID('modify-booking-button')).tap();

        // Wait for modification form
        await waitFor(element(by.testID('booking-modification-modal')))
          .toBeVisible()
          .withTimeout(5000);

        // Change guest count
        await element(by.testID('modify-guests-input')).clearText();
        await element(by.testID('modify-guests-input')).typeText('4');

        // Should update price
        await waitFor(element(by.testID('updated-total-price')))
          .toBeVisible()
          .withTimeout(3000);

        // Submit change
        await element(by.testID('submit-modification-button')).tap();

        await waitFor(element(by.testID('modification-confirmation')))
          .toBeVisible()
          .withTimeout(10000);

        // Verify guest count updated
        await expect(element(by.text('4 Guests'))).toBeVisible();

        testLogger.info('✅ Guest count modification successful');
        testLogger.endGroup('Modify Guest Count');
      } catch (error) {
        testLogger.error('❌ Guest count modification failed', { error });
        throw error;
      }
    });
  });

  describe('Booking Cancellation Flow', (): void => {
    let testBooking: TestBooking;

    beforeEach(async (): Promise<void> => {
      testBooking = await global.testDataManager.createTestBooking({
        property_id: testProperty.id,
        guest_id: testGuest.id,
        check_in: new Date(Date.now() + 21 * 24 * 60 * 60 * 1000).toISOString(),
        check_out: new Date(
          Date.now() + 24 * 24 * 60 * 60 * 1000
        ).toISOString(),
        guests: 2,
        status: 'confirmed',
      });
    });

    it('should successfully cancel booking with full refund', async (): Promise<void> => {
      testLogger.startGroup('Cancel Booking - Full Refund');

      try {
        await navigateToBookings();
        await element(by.testID(`booking-item-${testBooking.id}`)).tap();

        // Access cancellation
        await element(by.testID('cancel-booking-button')).tap();

        // Wait for cancellation modal
        await waitFor(element(by.testID('cancellation-modal')))
          .toBeVisible()
          .withTimeout(5000);

        // Should show full refund (booking is far enough in advance)
        await expect(element(by.testID('refund-amount-full'))).toBeVisible();

        // Confirm cancellation
        await element(by.testID('confirm-cancellation-button')).tap();

        // Wait for confirmation
        await waitFor(element(by.testID('cancellation-confirmation')))
          .toBeVisible()
          .withTimeout(10000);

        await expect(
          element(by.text('Booking cancelled successfully'))
        ).toBeVisible();

        // Verify booking status updated
        await expect(element(by.text('Cancelled'))).toBeVisible();

        testLogger.info('✅ Booking cancellation successful', {
          bookingId: testBooking.id,
          refundType: 'full',
        });

        testLogger.endGroup('Cancel Booking - Full Refund');
      } catch (error) {
        testLogger.error('❌ Booking cancellation failed', { error });
        throw error;
      }
    });

    it('should handle cancellation with partial refund', async (): Promise<void> => {
      testLogger.startGroup('Cancel Booking - Partial Refund');

      try {
        // Create booking with closer check-in date (partial refund scenario)
        const closeBooking = await global.testDataManager.createTestBooking({
          property_id: testProperty.id,
          guest_id: testGuest.id,
          check_in: new Date(
            Date.now() + 3 * 24 * 60 * 60 * 1000
          ).toISOString(),
          check_out: new Date(
            Date.now() + 5 * 24 * 60 * 60 * 1000
          ).toISOString(),
          guests: 2,
          status: 'confirmed',
        });

        await navigateToBookings();
        await element(by.testID(`booking-item-${closeBooking.id}`)).tap();
        await element(by.testID('cancel-booking-button')).tap();

        // Should show partial refund
        await waitFor(element(by.testID('refund-amount-partial')))
          .toBeVisible()
          .withTimeout(5000);

        // Show refund breakdown
        await expect(element(by.testID('refund-breakdown'))).toBeVisible();

        await element(by.testID('confirm-cancellation-button')).tap();

        await waitFor(element(by.testID('cancellation-confirmation')))
          .toBeVisible()
          .withTimeout(10000);

        testLogger.info('✅ Partial refund cancellation successful');
        testLogger.endGroup('Cancel Booking - Partial Refund');
      } catch (error) {
        testLogger.error('❌ Partial refund cancellation failed', { error });
        throw error;
      }
    });

    it('should allow cancellation with reason', async (): Promise<void> => {
      testLogger.startGroup('Cancel Booking with Reason');

      try {
        await navigateToBookings();
        await element(by.testID(`booking-item-${testBooking.id}`)).tap();
        await element(by.testID('cancel-booking-button')).tap();

        // Add cancellation reason
        await element(by.testID('cancellation-reason-input')).typeText(
          'Emergency travel cancellation due to family situation'
        );

        // Submit with reason
        await element(by.testID('confirm-cancellation-button')).tap();

        await waitFor(element(by.testID('cancellation-confirmation')))
          .toBeVisible()
          .withTimeout(10000);

        // Should acknowledge reason was provided
        await expect(
          element(by.text('Your cancellation reason has been noted'))
        ).toBeVisible();

        testLogger.info('✅ Cancellation with reason successful');
        testLogger.endGroup('Cancel Booking with Reason');
      } catch (error) {
        testLogger.error('❌ Cancellation with reason failed', { error });
        throw error;
      }
    });
  });

  describe('Offline Booking Management', (): void => {
    it('should queue booking creation when offline', async (): Promise<void> => {
      testLogger.startGroup('Offline Booking Creation');

      try {
        // Set up offline test data
        await global.testDataManager.setupOfflineTestData();

        // Go offline
        await global.deviceManager.setNetworkConditions('offline');

        // Attempt to create booking
        await navigateToProperty(testProperty.id);
        await element(by.testID('book-now-button')).tap();

        // Fill booking details
        const checkInDate = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000);
        const checkOutDate = new Date(Date.now() + 8 * 24 * 60 * 60 * 1000);

        await selectDate('checkin-date-picker', checkInDate);
        await selectDate('checkout-date-picker', checkOutDate);
        await element(by.testID('guests-input')).typeText('2');

        // Proceed to payment
        await element(by.testID('proceed-to-payment-button')).tap();
        await fillPaymentDetails();

        // Submit booking while offline
        await element(by.testID('submit-booking-button')).tap();

        // Should show offline message
        await waitFor(element(by.testID('offline-booking-queued')))
          .toBeVisible()
          .withTimeout(5000);

        await expect(
          element(by.text('Booking saved. Will be submitted when online.'))
        ).toBeVisible();

        // Go back online
        await global.deviceManager.setNetworkConditions('wifi');

        // Wait for sync to complete
        await waitFor(element(by.testID('sync-completed-notification')))
          .toBeVisible()
          .withTimeout(15000);

        // Verify booking was created
        await navigateToBookings();
        await waitFor(element(by.testID('user-bookings-list')))
          .toBeVisible()
          .withTimeout(5000);

        testLogger.info('✅ Offline booking creation and sync successful');
        testLogger.endGroup('Offline Booking Creation');
      } catch (error) {
        testLogger.error('❌ Offline booking test failed', { error });
        throw error;
      }
    });

    it('should sync booking modifications when back online', async (): Promise<void> => {
      testLogger.startGroup('Offline Booking Sync');

      try {
        // Create initial booking
        const testBooking = await global.testDataManager.createTestBooking({
          property_id: testProperty.id,
          guest_id: testGuest.id,
          status: 'confirmed',
        });

        // Go offline
        await global.deviceManager.setNetworkConditions('offline');

        // Modify booking while offline
        await navigateToBookings();
        await element(by.testID(`booking-item-${testBooking.id}`)).tap();
        await element(by.testID('modify-booking-button')).tap();

        // Change guest count
        await element(by.testID('modify-guests-input')).clearText();
        await element(by.testID('modify-guests-input')).typeText('3');

        await element(by.testID('submit-modification-button')).tap();

        // Should show queued for sync
        await waitFor(element(by.testID('modification-queued')))
          .toBeVisible()
          .withTimeout(5000);

        // Go back online
        await global.deviceManager.setNetworkConditions('wifi');

        // Wait for sync
        await waitFor(element(by.testID('sync-completed-notification')))
          .toBeVisible()
          .withTimeout(15000);

        // Verify modification was synced
        await expect(element(by.text('3 Guests'))).toBeVisible();

        testLogger.info('✅ Offline booking sync successful');
        testLogger.endGroup('Offline Booking Sync');
      } catch (error) {
        testLogger.error('❌ Offline sync test failed', { error });
        throw error;
      }
    });
  });
});

/**
 * Helper function to perform login
 */
async function performLogin(user: TestUser): Promise<void> {
  try {
    await waitFor(element(by.testID('login-button')))
      .toBeVisible()
      .withTimeout(5000);

    await element(by.testID('login-button')).tap();

    await waitFor(element(by.testID('login-form')))
      .toBeVisible()
      .withTimeout(5000);

    await element(by.testID('email-input')).typeText(user.email);
    await element(by.testID('password-input')).typeText(user.password);
    await element(by.testID('login-submit-button')).tap();

    await waitFor(element(by.testID('main-screen')))
      .toBeVisible()
      .withTimeout(10000);
  } catch (error) {
    testLogger.error('Failed to login', { error, email: user.email });
    throw error;
  }
}

/**
 * Helper function to navigate to property
 */
async function navigateToProperty(propertyId: string): Promise<void> {
  try {
    // Navigate to properties tab
    await element(by.testID('properties-tab')).tap();

    // Wait for properties list
    await waitFor(element(by.testID('properties-list')))
      .toBeVisible()
      .withTimeout(5000);

    // Find and tap on specific property
    await element(by.testID(`property-card-${propertyId}`)).tap();

    // Wait for property details
    await waitFor(element(by.testID('property-details')))
      .toBeVisible()
      .withTimeout(5000);
  } catch (error) {
    testLogger.error('Failed to navigate to property', { error, propertyId });
    throw error;
  }
}

/**
 * Helper function to navigate to bookings
 */
async function navigateToBookings(): Promise<void> {
  try {
    await element(by.testID('bookings-tab')).tap();

    await waitFor(element(by.testID('user-bookings-list')))
      .toBeVisible()
      .withTimeout(5000);
  } catch (error) {
    testLogger.error('Failed to navigate to bookings', { error });
    throw error;
  }
}

/**
 * Helper function to select date in date picker
 */
async function selectDate(datePickerTestId: string, date: Date): Promise<void> {
  try {
    await element(by.testID(datePickerTestId)).tap();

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
    testLogger.error('Failed to select date', {
      error,
      datePickerTestId,
      date,
    });
    throw error;
  }
}

/**
 * Helper function to fill payment details (mock)
 */
async function fillPaymentDetails(): Promise<void> {
  try {
    await waitFor(element(by.testID('payment-form')))
      .toBeVisible()
      .withTimeout(5000);

    // Fill credit card details
    await element(by.testID('card-number-input')).typeText('4111111111111111');
    await element(by.testID('expiry-input')).typeText('12/25');
    await element(by.testID('cvv-input')).typeText('123');
    await element(by.testID('cardholder-name-input')).typeText('Test User');

    // Fill billing address
    await element(by.testID('billing-address-input')).typeText(
      '123 Test Street'
    );
    await element(by.testID('billing-city-input')).typeText('Test City');
    await element(by.testID('billing-zip-input')).typeText('12345');
  } catch (error) {
    testLogger.error('Failed to fill payment details', { error });
    throw error;
  }
}
