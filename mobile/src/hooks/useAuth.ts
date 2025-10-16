import { useCallback } from "react";
import { useAppDispatch, useAppSelector } from "./redux";
import {
  login as loginAction,
  register as registerAction,
  logout as logoutAction,
  initializeAuth,
  setBiometricEnabled,
  authenticateWithBiometric,
  enableBiometricAuth,
  disableBiometricAuth,
  clearError,
} from "../store/slices/authSlice";
import {
  LoginCredentials,
  RegisterCredentials,
} from "@vacation-rental/shared-types";

export const useAuth = () => {
  const dispatch = useAppDispatch();
  const authState = useAppSelector((state) => state.auth);

  const initialize = useCallback(() => {
    dispatch(initializeAuth());
  }, [dispatch]);

  const login = useCallback(
    async (credentials: LoginCredentials) => {
      const result = await dispatch(loginAction(credentials));
      if (loginAction.fulfilled.match(result)) {
        return result.payload;
      } else {
        throw new Error(result.payload as string);
      }
    },
    [dispatch]
  );

  const register = useCallback(
    async (credentials: RegisterCredentials) => {
      const result = await dispatch(registerAction(credentials));
      if (registerAction.fulfilled.match(result)) {
        return result.payload;
      } else {
        throw new Error(result.payload as string);
      }
    },
    [dispatch]
  );

  const logout = useCallback(async () => {
    const result = await dispatch(logoutAction());
    if (logoutAction.fulfilled.match(result)) {
      return result.payload;
    } else {
      throw new Error(result.payload as string);
    }
  }, [dispatch]);

  const enableBiometric = useCallback(
    async (enabled: boolean) => {
      const result = await dispatch(setBiometricEnabled(enabled));
      if (setBiometricEnabled.fulfilled.match(result)) {
        return result.payload;
      } else {
        throw new Error(result.payload as string);
      }
    },
    [dispatch]
  );

  const loginWithBiometric = useCallback(async () => {
    const result = await dispatch(authenticateWithBiometric());
    if (authenticateWithBiometric.fulfilled.match(result)) {
      return result.payload;
    } else {
      throw new Error(result.payload as string);
    }
  }, [dispatch]);

  const enableBiometricAuthentication = useCallback(
    async (credentials: LoginCredentials) => {
      const result = await dispatch(enableBiometricAuth(credentials));
      if (enableBiometricAuth.fulfilled.match(result)) {
        return result.payload;
      } else {
        throw new Error(result.payload as string);
      }
    },
    [dispatch]
  );

  const disableBiometricAuthentication = useCallback(async () => {
    const result = await dispatch(disableBiometricAuth());
    if (disableBiometricAuth.fulfilled.match(result)) {
      return result.payload;
    } else {
      throw new Error(result.payload as string);
    }
  }, [dispatch]);

  const clearAuthError = useCallback(() => {
    dispatch(clearError());
  }, [dispatch]);

  return {
    // State
    user: authState.user,
    isAuthenticated: authState.isAuthenticated,
    isLoading: authState.isLoading,
    biometricEnabled: authState.biometricEnabled,
    error: authState.error,

    // Actions
    initialize,
    login,
    register,
    logout,
    loginWithBiometric,
    enableBiometric,
    enableBiometricAuth: enableBiometricAuthentication,
    disableBiometricAuth: disableBiometricAuthentication,
    clearError: clearAuthError,
  };
};
