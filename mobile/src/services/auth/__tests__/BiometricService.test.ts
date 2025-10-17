import { BiometricService } from '../BiometricService';
import * as LocalAuthentication from 'expo-local-authentication';

// Mock expo-local-authentication
jest.mock('expo-local-authentication', () => ({
  hasHardwareAsync: jest.fn(),
  isEnrolledAsync: jest.fn(),
  supportedAuthenticationTypesAsync: jest.fn(),
  authenticateAsync: jest.fn(),
  AuthenticationType: {
    FINGERPRINT: 1,
    FACIAL_RECOGNITION: 2,
    IRIS: 3,
  },
  SecurityLevel: {
    NONE: 0,
    SECRET: 1,
    BIOMETRIC_WEAK: 2,
    BIOMETRIC_STRONG: 3,
  },
  getEnrolledLevelAsync: jest.fn(),
}));

const mockLocalAuth = LocalAuthentication as jest.Mocked<
  typeof LocalAuthentication
>;

describe('BiometricService', () => {
  let biometricService: BiometricService;

  beforeEach(() => {
    biometricService = BiometricService.getInstance();
    jest.clearAllMocks();
  });

  describe('isAvailable', () => {
    it('should return true when hardware is available and biometrics are enrolled', async () => {
      mockLocalAuth.hasHardwareAsync.mockResolvedValue(true);
      mockLocalAuth.isEnrolledAsync.mockResolvedValue(true);

      const result = await biometricService.isAvailable();

      expect(result).toBe(true);
      expect(mockLocalAuth.hasHardwareAsync).toHaveBeenCalled();
      expect(mockLocalAuth.isEnrolledAsync).toHaveBeenCalled();
    });

    it('should return false when hardware is not available', async () => {
      mockLocalAuth.hasHardwareAsync.mockResolvedValue(false);
      mockLocalAuth.isEnrolledAsync.mockResolvedValue(true);

      const result = await biometricService.isAvailable();

      expect(result).toBe(false);
    });

    it('should return false when biometrics are not enrolled', async () => {
      mockLocalAuth.hasHardwareAsync.mockResolvedValue(true);
      mockLocalAuth.isEnrolledAsync.mockResolvedValue(false);

      const result = await biometricService.isAvailable();

      expect(result).toBe(false);
    });

    it('should return false when an error occurs', async () => {
      mockLocalAuth.hasHardwareAsync.mockRejectedValue(
        new Error('Hardware check failed')
      );

      const result = await biometricService.isAvailable();

      expect(result).toBe(false);
    });
  });

  describe('getBiometricTypeDescription', () => {
    it('should return "Face ID" for facial recognition', async () => {
      mockLocalAuth.supportedAuthenticationTypesAsync.mockResolvedValue([
        LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION,
      ]);

      const result = await biometricService.getBiometricTypeDescription();

      expect(result).toBe('Face ID');
    });

    it('should return "Touch ID" for fingerprint', async () => {
      mockLocalAuth.supportedAuthenticationTypesAsync.mockResolvedValue([
        LocalAuthentication.AuthenticationType.FINGERPRINT,
      ]);

      const result = await biometricService.getBiometricTypeDescription();

      expect(result).toBe('Touch ID');
    });

    it('should return "Iris Recognition" for iris', async () => {
      mockLocalAuth.supportedAuthenticationTypesAsync.mockResolvedValue([
        LocalAuthentication.AuthenticationType.IRIS,
      ]);

      const result = await biometricService.getBiometricTypeDescription();

      expect(result).toBe('Iris Recognition');
    });

    it('should return default description for unknown types', async () => {
      mockLocalAuth.supportedAuthenticationTypesAsync.mockResolvedValue([]);

      const result = await biometricService.getBiometricTypeDescription();

      expect(result).toBe('Biometric Authentication');
    });
  });

  describe('authenticate', () => {
    it('should return success when authentication succeeds', async () => {
      mockLocalAuth.hasHardwareAsync.mockResolvedValue(true);
      mockLocalAuth.isEnrolledAsync.mockResolvedValue(true);
      mockLocalAuth.authenticateAsync.mockResolvedValue({
        success: true,
      });

      const result = await biometricService.authenticate('Test reason');

      expect(result).toEqual({ success: true });
      expect(mockLocalAuth.authenticateAsync).toHaveBeenCalledWith({
        promptMessage: 'Test reason',
        cancelLabel: 'Cancel',
        fallbackLabel: 'Use Password',
        disableDeviceFallback: false,
      });
    });

    it('should return error when biometric is not available', async () => {
      mockLocalAuth.hasHardwareAsync.mockResolvedValue(false);
      mockLocalAuth.isEnrolledAsync.mockResolvedValue(false);

      const result = await biometricService.authenticate();

      expect(result).toEqual({
        success: false,
        error: 'Biometric authentication is not available on this device',
      });
    });

    it('should handle user cancellation', async () => {
      mockLocalAuth.hasHardwareAsync.mockResolvedValue(true);
      mockLocalAuth.isEnrolledAsync.mockResolvedValue(true);
      mockLocalAuth.authenticateAsync.mockResolvedValue({
        success: false,
        error: 'user_cancel',
      });

      const result = await biometricService.authenticate();

      expect(result).toEqual({
        success: false,
        error: 'Authentication was cancelled',
      });
    });

    it('should handle biometric lockout', async () => {
      mockLocalAuth.hasHardwareAsync.mockResolvedValue(true);
      mockLocalAuth.isEnrolledAsync.mockResolvedValue(true);
      mockLocalAuth.authenticateAsync.mockResolvedValue({
        success: false,
        error: 'biometric_locked_out',
      });

      const result = await biometricService.authenticate();

      expect(result).toEqual({
        success: false,
        error: 'Biometric authentication is temporarily locked',
        warning:
          'Too many failed attempts. Please try again later or use your passcode',
      });
    });

    it('should handle unexpected errors', async () => {
      mockLocalAuth.hasHardwareAsync.mockResolvedValue(true);
      mockLocalAuth.isEnrolledAsync.mockResolvedValue(true);
      mockLocalAuth.authenticateAsync.mockRejectedValue(
        new Error('Unexpected error')
      );

      const result = await biometricService.authenticate();

      expect(result).toEqual({
        success: false,
        error: 'An unexpected error occurred during authentication',
      });
    });
  });

  describe('singleton pattern', () => {
    it('should return the same instance', () => {
      const instance1 = BiometricService.getInstance();
      const instance2 = BiometricService.getInstance();

      expect(instance1).toBe(instance2);
    });
  });
});
