import React from 'react';
import { StackNavigationProp } from '@react-navigation/stack';
import { RouteProp } from '@react-navigation/native';
import { BiometricSetupScreen } from './BiometricSetupScreen';
import { AuthStackParamList } from '../../navigation/types';

type BiometricSetupScreenNavigationProp = StackNavigationProp<
  AuthStackParamList,
  'BiometricSetup'
>;

type BiometricSetupScreenRouteProp = RouteProp<
  AuthStackParamList,
  'BiometricSetup'
>;

interface Props {
  navigation: BiometricSetupScreenNavigationProp;
  route: BiometricSetupScreenRouteProp;
}

export const BiometricSetupScreenWrapper: React.FC<Props> = ({
  navigation,
  route,
}) => {
  const { credentials } = route.params;

  const handleComplete = () => {
    // Navigation will be handled by auth state change in RootNavigator
    // The user is already authenticated at this point
  };

  const handleSkip = () => {
    // Navigation will be handled by auth state change in RootNavigator
    // The user is already authenticated at this point
  };

  return (
    <BiometricSetupScreen
      credentials={credentials}
      onComplete={handleComplete}
      onSkip={handleSkip}
    />
  );
};
