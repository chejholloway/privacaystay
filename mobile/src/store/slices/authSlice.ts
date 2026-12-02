import { createSlice, createAsyncThunk, PayloadAction } from "@reduxjs/toolkit";
import {
  AuthState,
  LoginCredentials,
  RegisterCredentials,
} from "@vacation-rental/shared-types";
import { AuthService } from "../../services/auth/AuthService";

const authService = AuthService.getInstance();

// Initial state
const initialState: AuthState = {
  user: null,
  isAuthenticated: false,
  isLoading: false,
  biometricEnabled: false,
  error: null,
};

// Async thunks
export const initializeAuth = createAsyncThunk(
  "auth/initialize",
  async (_, { rejectWithValue }) => {
    try {
      const [user, tokens, biometricEnabled] = await Promise.all([
        authService.getUser(),
        authService.getValidTokens(),
        authService.isBiometricEnabled(),
      ]);

      if (user && tokens) {
        return {
          user,
          tokens,
          biometricEnabled,
        };
      }

      return {
        user: null,
        tokens: null,
        biometricEnabled,
      };
    } catch (error) {
      return rejectWithValue(
        error instanceof Error ? error.message : "Failed to initialize auth"
      );
    }
  }
);

export const login = createAsyncThunk(
  "auth/login",
  async (credentials: LoginCredentials, { rejectWithValue }) => {
    try {
      const { user, tokens } = await authService.login(credentials);

      // Store user and tokens
      await Promise.all([
        authService.storeUser(user),
        authService.storeTokens(tokens),
      ]);

      return { user, tokens };
    } catch (error) {
      return rejectWithValue(
        error instanceof Error ? error.message : "Login failed"
      );
    }
  }
);

export const register = createAsyncThunk(
  "auth/register",
  async (credentials: RegisterCredentials, { rejectWithValue }) => {
    try {
      const { user, tokens } = await authService.register(credentials);

      // Store user and tokens
      await Promise.all([
        authService.storeUser(user),
        authService.storeTokens(tokens),
      ]);

      return { user, tokens };
    } catch (error) {
      return rejectWithValue(
        error instanceof Error ? error.message : "Registration failed"
      );
    }
  }
);

export const logout = createAsyncThunk(
  "auth/logout",
  async (_, { rejectWithValue }) => {
    try {
      await authService.logout();
      return null;
    } catch (error) {
      return rejectWithValue(
        error instanceof Error ? error.message : "Logout failed"
      );
    }
  }
);

export const refreshTokens = createAsyncThunk(
  "auth/refreshTokens",
  async (_, { rejectWithValue }) => {
    try {
      const tokens = await authService.getValidTokens();
      if (!tokens) {
        throw new Error("No valid tokens available");
      }
      return tokens;
    } catch (error) {
      return rejectWithValue(
        error instanceof Error ? error.message : "Token refresh failed"
      );
    }
  }
);

export const setBiometricEnabled = createAsyncThunk(
  "auth/setBiometricEnabled",
  async (enabled: boolean, { rejectWithValue }) => {
    try {
      await authService.setBiometricEnabled(enabled);
      return enabled;
    } catch (error) {
      return rejectWithValue(
        error instanceof Error
          ? error.message
          : "Failed to update biometric setting"
      );
    }
  }
);

export const authenticateWithBiometric = createAsyncThunk(
  "auth/authenticateWithBiometric",
  async (_, { rejectWithValue }) => {
    try {
      const result = await authService.authenticateWithBiometric();

      if (!result.success) {
        return rejectWithValue(
          result.error || "Biometric authentication failed"
        );
      }

      if (result.user && result.tokens) {
        // Store user and tokens
        await Promise.all([
          authService.storeUser(result.user),
          authService.storeTokens(result.tokens),
        ]);

        return { user: result.user, tokens: result.tokens };
      }

      return rejectWithValue(
        "Authentication succeeded but no user data received"
      );
    } catch (error) {
      return rejectWithValue(
        error instanceof Error
          ? error.message
          : "Biometric authentication failed"
      );
    }
  }
);

export const enableBiometricAuth = createAsyncThunk(
  "auth/enableBiometricAuth",
  async (credentials: LoginCredentials, { rejectWithValue }) => {
    try {
      const result = await authService.enableBiometricAuth(credentials);

      if (!result.success) {
        return rejectWithValue(
          result.error || "Failed to enable biometric authentication"
        );
      }

      return true;
    } catch (error) {
      return rejectWithValue(
        error instanceof Error
          ? error.message
          : "Failed to enable biometric authentication"
      );
    }
  }
);

export const disableBiometricAuth = createAsyncThunk(
  "auth/disableBiometricAuth",
  async (_, { rejectWithValue }) => {
    try {
      await authService.disableBiometricAuth();
      return false;
    } catch (error) {
      return rejectWithValue(
        error instanceof Error
          ? error.message
          : "Failed to disable biometric authentication"
      );
    }
  }
);

// Auth slice
const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
    setLoading: (state, action: PayloadAction<boolean>) => {
      state.isLoading = action.payload;
    },
  },
  extraReducers: (builder) => {
    // Initialize auth
    builder
      .addCase(initializeAuth.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(initializeAuth.fulfilled, (state, action) => {
        state.isLoading = false;
        state.user = action.payload.user as unknown as AuthState["user"];
        state.isAuthenticated = !!action.payload.user;
        state.biometricEnabled = action.payload.biometricEnabled;
        state.error = null;
      })
      .addCase(initializeAuth.rejected, (state, action) => {
        state.isLoading = false;
        state.user = null;
        state.isAuthenticated = false;
        state.error = action.payload as string;
      });

    // Login
    builder
      .addCase(login.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(login.fulfilled, (state, action) => {
        state.isLoading = false;
        state.user = action.payload.user as unknown as AuthState["user"];
        state.isAuthenticated = true;
        state.error = null;
      })
      .addCase(login.rejected, (state, action) => {
        state.isLoading = false;
        state.user = null;
        state.isAuthenticated = false;
        state.error = action.payload as string;
      });

    // Register
    builder
      .addCase(register.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(register.fulfilled, (state, action) => {
        state.isLoading = false;
        state.user = action.payload.user as unknown as AuthState["user"];
        state.isAuthenticated = true;
        state.error = null;
      })
      .addCase(register.rejected, (state, action) => {
        state.isLoading = false;
        state.user = null;
        state.isAuthenticated = false;
        state.error = action.payload as string;
      });

    // Logout
    builder
      .addCase(logout.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(logout.fulfilled, (state) => {
        state.isLoading = false;
        state.user = null;
        state.isAuthenticated = false;
        state.biometricEnabled = false;
        state.error = null;
      })
      .addCase(logout.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      });

    // Refresh tokens
    builder
      .addCase(refreshTokens.fulfilled, (state) => {
        // Tokens are handled by the service, just clear any errors
        state.error = null;
      })
      .addCase(refreshTokens.rejected, (state, action) => {
        // If token refresh fails, log out the user
        state.user = null;
        state.isAuthenticated = false;
        state.error = action.payload as string;
      });

    // Set biometric enabled
    builder
      .addCase(setBiometricEnabled.fulfilled, (state, action) => {
        state.biometricEnabled = action.payload;
        state.error = null;
      })
      .addCase(setBiometricEnabled.rejected, (state, action) => {
        state.error = action.payload as string;
      });

    // Authenticate with biometric
    builder
      .addCase(authenticateWithBiometric.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(authenticateWithBiometric.fulfilled, (state, action) => {
        state.isLoading = false;
        state.user = action.payload.user as unknown as AuthState["user"];
        state.isAuthenticated = true;
        state.error = null;
      })
      .addCase(authenticateWithBiometric.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      });

    // Enable biometric auth
    builder
      .addCase(enableBiometricAuth.fulfilled, (state) => {
        state.biometricEnabled = true;
        state.error = null;
      })
      .addCase(enableBiometricAuth.rejected, (state, action) => {
        state.error = action.payload as string;
      });

    // Disable biometric auth
    builder
      .addCase(disableBiometricAuth.fulfilled, (state) => {
        state.biometricEnabled = false;
        state.error = null;
      })
      .addCase(disableBiometricAuth.rejected, (state, action) => {
        state.error = action.payload as string;
      });
  },
});

export const { clearError, setLoading } = authSlice.actions;
export default authSlice.reducer;
