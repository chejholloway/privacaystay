import React from "react";
import { createStackNavigator } from "@react-navigation/stack";
import { ProfileHomeScreen } from "../screens/profile/ProfileHomeScreen";
import { BiometricSettingsScreen } from "../screens/settings/BiometricSettingsScreen";
import { ProfileStackParamList } from "./types";

const Stack = createStackNavigator<ProfileStackParamList>();

export const ProfileNavigator: React.FC = () => {
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: {
          backgroundColor: "#F2F2F7",
        },
        headerTintColor: "#007AFF",
        headerTitleStyle: {
          fontWeight: "600",
        },
      }}
    >
      <Stack.Screen
        name="ProfileHome"
        component={ProfileHomeScreen}
        options={{ title: "Profile" }}
      />
      <Stack.Screen
        name="BiometricSettings"
        component={BiometricSettingsScreen}
        options={{ title: "Biometric Authentication" }}
      />
    </Stack.Navigator>
  );
};
