# Host Dashboard and Property Management

This module implements the host dashboard and property management features for the mobile app, allowing hosts to manage their properties, bookings, and guest interactions on the go.

## Features

### 1. Host Dashboard (`HostDashboardScreen.tsx`)
- **Key Metrics Display**: Shows total revenue, monthly revenue, total bookings, upcoming bookings, active listings, average rating, response rate, and occupancy rate
- **Pending Actions**: Displays high-priority tasks requiring host attention
- **Quick Actions**: Provides shortcuts to common host tasks (booking requests, properties, calendar, messages)
- **Recent Activity Feed**: Shows recent bookings, reviews, messages, payments, and cancellations
- **Pull-to-Refresh**: Allows hosts to refresh dashboard data

### 2. Booking Request Management
#### `BookingRequestsScreen.tsx`
- **Filter Tabs**: View pending, accepted, declined, or all booking requests
- **Request Cards**: Display guest information, property details, dates, guest count, and total price
- **Status Indicators**: Visual badges showing request status
- **Guest Verification**: Shows verified guest badge
- **Quick Navigation**: Tap to view full request details

#### `BookingRequestDetailsScreen.tsx`
- **Guest Information**: Detailed guest profile with verification status
- **Booking Details**: Check-in/check-out dates, number of nights, guests, and total amount
- **Guest Message**: Displays message from guest with booking request
- **Response Templates**: Quick access to pre-written response templates
- **Accept/Decline Actions**: Instant booking request approval or decline with optional message
- **Custom Response**: Add personalized message when accepting requests
- **Decline Reason**: Required reason field when declining requests

### 3. Property Listing Management
#### `HostPropertiesScreen.tsx`
- **Property List**: Grid view of all host properties with images
- **Status Badges**: Visual indicators for active, inactive, or draft properties
- **Property Stats**: Quick view of bedrooms, bathrooms, and max guests
- **Pricing Display**: Shows price per night
- **Rating & Reviews**: Displays average rating and review count
- **Quick Actions**: Edit and activate/deactivate buttons for each property
- **Floating Add Button**: Easy access to create new property listings

#### `PropertyEditScreen.tsx`
- **Basic Information**: Edit property title and description
- **Pricing**: Update price per night and instant book settings
- **Property Details**: Modify max guests, bedrooms, and bathrooms
- **Quick Access**: Navigate to calendar and photo management
- **Form Validation**: Ensures all required fields are filled correctly
- **Auto-save**: Saves changes with confirmation

### 4. Calendar & Availability Management (`PropertyCalendarScreen.tsx`)
- **Monthly Calendar View**: Visual calendar showing availability and bookings
- **Month Navigation**: Easy navigation between months
- **Date Status Indicators**:
  - Available dates (white)
  - Booked dates (green)
  - Blocked dates (orange)
  - Unavailable dates (gray)
- **Custom Pricing**: Set custom prices for specific dates
- **Availability Toggle**: Long-press dates to toggle availability
- **Price Modal**: Tap dates to set custom pricing
- **Upcoming Events**: List of upcoming bookings and blocked dates
- **Legend**: Clear explanation of calendar color coding

### 5. Photo Management (`PropertyPhotosScreen.tsx`)
- **Camera Integration**: Take photos directly with device camera using Expo Camera
- **Photo Library Access**: Select multiple photos from device library
- **Image Optimization**: Automatic compression and resizing before upload
  - Resizes to max width of 1920px
  - JPEG compression at 80% quality
- **Photo Reordering**: Move photos up/down to change display order
- **Primary Photo**: First photo is marked as primary listing image
- **Photo Deletion**: Remove unwanted photos with confirmation
- **Upload Progress**: Visual feedback during photo upload
- **Batch Upload**: Support for uploading multiple photos at once
- **Save Order**: Persist photo order changes to server

## Services

### `hostService.ts`
Provides API integration for all host-related functionality:
- Dashboard metrics and activity
- Booking request management
- Property CRUD operations
- Calendar and availability management
- Photo upload and management
- Response templates

## Types

### `host.ts`
Defines TypeScript interfaces for:
- `HostDashboardMetrics`: Dashboard statistics
- `BookingRequest`: Booking request details
- `RecentActivity`: Activity feed items
- `PendingAction`: Action items requiring attention
- `HostProperty`: Property listing details
- `PropertyAvailability`: Date availability and pricing
- `ResponseTemplate`: Pre-written response messages
- `CalendarEvent`: Calendar bookings and blocks

## Hooks

### `useHostDashboard.ts`
Custom React hooks for host functionality:
- `useHostDashboard()`: Manages dashboard data loading and refresh
- `useBookingRequests()`: Handles booking request operations
- `useHostProperties()`: Manages property list and status updates

## Navigation

### `HostNavigator.tsx`
Stack navigator for host screens:
- HostDashboard → Main dashboard
- BookingRequests → List of booking requests
- BookingRequestDetails → Individual request details
- HostProperties → Property list
- PropertyEdit → Edit property details
- PropertyCalendar → Calendar and availability
- PropertyPhotos → Photo management

## Permissions Required

### Camera
- Required for taking property photos
- Requested on first use via `ImagePicker.requestCameraPermissionsAsync()`

### Media Library
- Required for selecting photos from device
- Requested on first use via `ImagePicker.requestMediaLibraryPermissionsAsync()`

## Dependencies

- `expo-image-picker`: Camera and photo library access
- `expo-image-manipulator`: Image optimization and compression
- `@react-navigation/stack`: Navigation between screens
- `axios`: API communication

## Usage Example

```typescript
import { HostNavigator } from './navigation/HostNavigator';

// In your main navigator
<Stack.Screen 
  name="Host" 
  component={HostNavigator}
  options={{ headerShown: false }}
/>
```

## API Endpoints

All endpoints are prefixed with `/api/host/`:

- `GET /dashboard/metrics` - Dashboard statistics
- `GET /dashboard/activity` - Recent activity feed
- `GET /dashboard/pending-actions` - Pending action items
- `GET /booking-requests` - List booking requests
- `GET /booking-requests/:id` - Get request details
- `POST /booking-requests/:id/accept` - Accept request
- `POST /booking-requests/:id/decline` - Decline request
- `GET /properties` - List host properties
- `GET /properties/:id` - Get property details
- `PUT /properties/:id` - Update property
- `PATCH /properties/:id/status` - Update property status
- `GET /properties/:id/availability` - Get availability
- `POST /properties/:id/availability` - Update availability
- `GET /properties/:id/calendar` - Get calendar events
- `POST /properties/:id/photos` - Upload photo
- `DELETE /properties/:id/photos` - Delete photo
- `PUT /properties/:id/photos/order` - Reorder photos
- `GET /response-templates` - Get response templates

## Future Enhancements

- Drag-and-drop photo reordering
- Bulk availability updates
- Revenue analytics charts
- Automated pricing suggestions
- Guest communication templates
- Property performance insights
- Multi-property calendar view
- Booking calendar sync (iCal)
