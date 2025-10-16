export type AuthStackParamList = {
  Login: undefined;
  Register: undefined;
  ForgotPassword: undefined;
  BiometricSetup: {
    credentials: {
      email: string;
      password: string;
    };
  };
};

export type MainTabParamList = {
  Search: undefined;
  Bookings: undefined;
  Messages: undefined;
  Profile: undefined;
};

export type ProfileStackParamList = {
  ProfileHome: undefined;
  BiometricSettings: undefined;
};

export type RootStackParamList = {
  Auth: undefined;
  Main: undefined;
  Host: undefined;
  PropertyDetails: { propertyId: string };
  Booking: { property: unknown };
  BookingPayment: { bookingData: unknown };
  BookingConfirmation: { booking: unknown };
  BookingDetails: { bookingId: string };
  CheckIn: { bookingId: string };
  Messages: {
    conversationId: string;
    recipientId: string;
    bookingId?: string;
  };
  BookingRequests: undefined;
  BookingRequestDetails: { requestId: string };
  HostProperties: undefined;
  PropertyEdit: { propertyId: string };
  PropertyCalendar: { propertyId: string };
  PropertyPhotos: { propertyId: string };
  PropertyCreate: undefined;
  HostCalendar: undefined;
};
