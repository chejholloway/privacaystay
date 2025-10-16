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
  Host: undefined;
  Profile: undefined;
};

export type ProfileStackParamList = {
  ProfileHome: undefined;
  BiometricSettings: undefined;
};

export type RootStackParamList = {
  Auth: undefined;
  Main: undefined;
  PropertyDetails: { propertyId: string };
  Booking: { property: any };
  BookingPayment: { bookingData: any };
  BookingConfirmation: { booking: any };
  BookingDetails: { bookingId: string };
};
