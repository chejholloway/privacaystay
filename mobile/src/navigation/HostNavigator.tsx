import React from "react";
import { createStackNavigator } from "@react-navigation/stack";
import { HostDashboardScreen } from "../screens/host/HostDashboardScreen";
import { BookingRequestsScreen } from "../screens/host/BookingRequestsScreen";
import { BookingRequestDetailsScreen } from "../screens/host/BookingRequestDetailsScreen";
import { HostPropertiesScreen } from "../screens/host/HostPropertiesScreen";
import { PropertyEditScreen } from "../screens/host/PropertyEditScreen";
import { PropertyCalendarScreen } from "../screens/host/PropertyCalendarScreen";
import { PropertyPhotosScreen } from "../screens/host/PropertyPhotosScreen";

export type HostStackParamList = {
  HostDashboard: undefined;
  BookingRequests: undefined;
  BookingRequestDetails: { requestId: string };
  HostProperties: undefined;
  PropertyEdit: { propertyId: string };
  PropertyCalendar: { propertyId: string };
  PropertyPhotos: { propertyId: string };
  PropertyCreate: undefined;
  HostCalendar: undefined;
};

const Stack = createStackNavigator<HostStackParamList>();

export const HostNavigator: React.FC = () => {
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: {
          backgroundColor: "#007AFF",
        },
        headerTintColor: "#FFFFFF",
        headerTitleStyle: {
          fontWeight: "bold",
        },
      }}
    >
      <Stack.Screen
        name="HostDashboard"
        component={HostDashboardScreen}
        options={{ title: "Host Dashboard" }}
      />
      <Stack.Screen
        name="BookingRequests"
        component={BookingRequestsScreen}
        options={{ title: "Booking Requests" }}
      />
      <Stack.Screen
        name="BookingRequestDetails"
        component={BookingRequestDetailsScreen}
        options={{ title: "Request Details" }}
      />
      <Stack.Screen
        name="HostProperties"
        component={HostPropertiesScreen}
        options={{ title: "My Properties" }}
      />
      <Stack.Screen
        name="PropertyEdit"
        component={PropertyEditScreen}
        options={{ title: "Edit Property" }}
      />
      <Stack.Screen
        name="PropertyCalendar"
        component={PropertyCalendarScreen}
        options={{ title: "Calendar & Availability" }}
      />
      <Stack.Screen
        name="PropertyPhotos"
        component={PropertyPhotosScreen}
        options={{ title: "Property Photos" }}
      />
    </Stack.Navigator>
  );
};
