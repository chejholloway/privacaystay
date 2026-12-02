import React from "react";
import { render, fireEvent, waitFor } from "@testing-library/react-native";
import { Provider } from "react-redux";
import { configureStore } from "@reduxjs/toolkit";
import { NavigationContainer } from "@react-navigation/native";
import AuthForm from "../auth/AuthForm";

// Mock the useAuth hook
jest.mock("../../hooks/useAuth", () => ({
  useAuth: () => ({
    login: jest.fn(),
    register: jest.fn(),
    isLoading: false,
    error: null,
    clearError: jest.fn(),
  }),
}));

// Mock react-navigation
jest.mock("@react-navigation/native", () => ({
  ...jest.requireActual("@react-navigation/native"),
  useNavigation: () => ({
    navigate: jest.fn(),
    goBack: jest.fn(),
  }),
}));

const createMockStore = () => {
  return configureStore({
    reducer: {
      auth: () => ({
        user: null,
        isAuthenticated: false,
        isLoading: false,
        error: null,
      }),
    },
  });
};

const renderWithProviders = (component: React.ReactElement) => {
  const store = createMockStore();
  return render(
    <Provider store={store}>
      <NavigationContainer>{component}</NavigationContainer>
    </Provider>
  );
};

describe("AuthForm", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("Login Form", () => {
    it("should render login form by default", () => {
      const { getByText, getByPlaceholderText } = renderWithProviders(
        <AuthForm />
      );

      expect(getByText("Welcome Back")).toBeTruthy();
      expect(getByPlaceholderText("Email")).toBeTruthy();
      expect(getByPlaceholderText("Password")).toBeTruthy();
      expect(getByText("Sign In")).toBeTruthy();
    });

    it("should validate email format", async () => {
      const { getByPlaceholderText, getByText, queryByText } =
        renderWithProviders(<AuthForm />);

      const emailInput = getByPlaceholderText("Email");
      const signInButton = getByText("Sign In");

      fireEvent.changeText(emailInput, "invalid-email");
      fireEvent.press(signInButton);

      await waitFor(() => {
        expect(queryByText("Please enter a valid email address")).toBeTruthy();
      });
    });

    it("should validate password length", async () => {
      const { getByPlaceholderText, getByText, queryByText } =
        renderWithProviders(<AuthForm />);

      const passwordInput = getByPlaceholderText("Password");
      const signInButton = getByText("Sign In");

      fireEvent.changeText(passwordInput, "123");
      fireEvent.press(signInButton);

      await waitFor(() => {
        expect(
          queryByText("Password must be at least 6 characters")
        ).toBeTruthy();
      });
    });

    it("should call login with valid credentials", async () => {
      const mockLogin = jest.fn().mockResolvedValue({});
      const { useAuth } = require("../../hooks/useAuth");
      useAuth.mockReturnValue({
        login: mockLogin,
        register: jest.fn(),
        isLoading: false,
        error: null,
        clearError: jest.fn(),
      });

      const { getByPlaceholderText, getByText } = renderWithProviders(
        <AuthForm />
      );

      const emailInput = getByPlaceholderText("Email");
      const passwordInput = getByPlaceholderText("Password");
      const signInButton = getByText("Sign In");

      fireEvent.changeText(emailInput, "test@example.com");
      fireEvent.changeText(passwordInput, "password123");
      fireEvent.press(signInButton);

      await waitFor(() => {
        expect(mockLogin).toHaveBeenCalledWith({
          email: "test@example.com",
          password: "password123",
        });
      });
    });

    it("should display loading state during login", () => {
      const { useAuth } = require("../../hooks/useAuth");
      useAuth.mockReturnValue({
        login: jest.fn(),
        register: jest.fn(),
        isLoading: true,
        error: null,
        clearError: jest.fn(),
      });

      const { getByText } = renderWithProviders(<AuthForm />);

      expect(getByText("Signing In...")).toBeTruthy();
    });

    it("should display error message on login failure", () => {
      const { useAuth } = require("../../hooks/useAuth");
      useAuth.mockReturnValue({
        login: jest.fn(),
        register: jest.fn(),
        isLoading: false,
        error: "Invalid credentials",
        clearError: jest.fn(),
      });

      const { getByText } = renderWithProviders(<AuthForm />);

      expect(getByText("Invalid credentials")).toBeTruthy();
    });

    it("should clear error when switching between forms", () => {
      const mockClearError = jest.fn();
      const { useAuth } = require("../../hooks/useAuth");
      useAuth.mockReturnValue({
        login: jest.fn(),
        register: jest.fn(),
        isLoading: false,
        error: "Some error",
        clearError: mockClearError,
      });

      const { getByText } = renderWithProviders(<AuthForm />);

      const switchToRegisterButton = getByText(
        "Don't have an account? Sign Up"
      );
      fireEvent.press(switchToRegisterButton);

      expect(mockClearError).toHaveBeenCalled();
    });
  });

  describe("Registration Form", () => {
    it("should render registration form when switched", () => {
      const { getByText, getByPlaceholderText } = renderWithProviders(
        <AuthForm />
      );

      const switchToRegisterButton = getByText(
        "Don't have an account? Sign Up"
      );
      fireEvent.press(switchToRegisterButton);

      expect(getByText("Create Account")).toBeTruthy();
      expect(getByPlaceholderText("First Name")).toBeTruthy();
      expect(getByPlaceholderText("Last Name")).toBeTruthy();
      expect(getByPlaceholderText("Email")).toBeTruthy();
      expect(getByPlaceholderText("Password")).toBeTruthy();
      expect(getByPlaceholderText("Confirm Password")).toBeTruthy();
      expect(getByText("Sign Up")).toBeTruthy();
    });

    it("should validate required fields in registration", async () => {
      const { getByText, queryByText } = renderWithProviders(<AuthForm />);

      // Switch to registration form
      const switchToRegisterButton = getByText(
        "Don't have an account? Sign Up"
      );
      fireEvent.press(switchToRegisterButton);

      const signUpButton = getByText("Sign Up");
      fireEvent.press(signUpButton);

      await waitFor(() => {
        expect(queryByText("First name is required")).toBeTruthy();
        expect(queryByText("Last name is required")).toBeTruthy();
        expect(queryByText("Email is required")).toBeTruthy();
        expect(queryByText("Password is required")).toBeTruthy();
      });
    });

    it("should validate password confirmation", async () => {
      const { getByText, getByPlaceholderText, queryByText } =
        renderWithProviders(<AuthForm />);

      // Switch to registration form
      const switchToRegisterButton = getByText(
        "Don't have an account? Sign Up"
      );
      fireEvent.press(switchToRegisterButton);

      const passwordInput = getByPlaceholderText("Password");
      const confirmPasswordInput = getByPlaceholderText("Confirm Password");
      const signUpButton = getByText("Sign Up");

      fireEvent.changeText(passwordInput, "password123");
      fireEvent.changeText(confirmPasswordInput, "different123");
      fireEvent.press(signUpButton);

      await waitFor(() => {
        expect(queryByText("Passwords do not match")).toBeTruthy();
      });
    });

    it("should call register with valid data", async () => {
      const mockRegister = jest.fn().mockResolvedValue({});
      const { useAuth } = require("../../hooks/useAuth");
      useAuth.mockReturnValue({
        login: jest.fn(),
        register: mockRegister,
        isLoading: false,
        error: null,
        clearError: jest.fn(),
      });

      const { getByText, getByPlaceholderText } = renderWithProviders(
        <AuthForm />
      );

      // Switch to registration form
      const switchToRegisterButton = getByText(
        "Don't have an account? Sign Up"
      );
      fireEvent.press(switchToRegisterButton);

      const firstNameInput = getByPlaceholderText("First Name");
      const lastNameInput = getByPlaceholderText("Last Name");
      const emailInput = getByPlaceholderText("Email");
      const passwordInput = getByPlaceholderText("Password");
      const confirmPasswordInput = getByPlaceholderText("Confirm Password");
      const signUpButton = getByText("Sign Up");

      fireEvent.changeText(firstNameInput, "John");
      fireEvent.changeText(lastNameInput, "Doe");
      fireEvent.changeText(emailInput, "john@example.com");
      fireEvent.changeText(passwordInput, "password123");
      fireEvent.changeText(confirmPasswordInput, "password123");
      fireEvent.press(signUpButton);

      await waitFor(() => {
        expect(mockRegister).toHaveBeenCalledWith({
          firstName: "John",
          lastName: "Doe",
          email: "john@example.com",
          password: "password123",
        });
      });
    });
  });

  describe("Form Switching", () => {
    it("should switch between login and registration forms", () => {
      const { getByText, queryByText } = renderWithProviders(<AuthForm />);

      // Initially on login form
      expect(getByText("Welcome Back")).toBeTruthy();
      expect(queryByText("Create Account")).toBeFalsy();

      // Switch to registration
      const switchToRegisterButton = getByText(
        "Don't have an account? Sign Up"
      );
      fireEvent.press(switchToRegisterButton);

      expect(getByText("Create Account")).toBeTruthy();
      expect(queryByText("Welcome Back")).toBeFalsy();

      // Switch back to login
      const switchToLoginButton = getByText("Already have an account? Sign In");
      fireEvent.press(switchToLoginButton);

      expect(getByText("Welcome Back")).toBeTruthy();
      expect(queryByText("Create Account")).toBeFalsy();
    });

    it("should clear form data when switching forms", () => {
      const { getByText, getByPlaceholderText } = renderWithProviders(
        <AuthForm />
      );

      // Fill login form
      const emailInput = getByPlaceholderText("Email");
      const passwordInput = getByPlaceholderText("Password");
      fireEvent.changeText(emailInput, "test@example.com");
      fireEvent.changeText(passwordInput, "password123");

      // Switch to registration
      const switchToRegisterButton = getByText(
        "Don't have an account? Sign Up"
      );
      fireEvent.press(switchToRegisterButton);

      // Switch back to login
      const switchToLoginButton = getByText("Already have an account? Sign In");
      fireEvent.press(switchToLoginButton);

      // Form should be cleared
      const newEmailInput = getByPlaceholderText("Email");
      const newPasswordInput = getByPlaceholderText("Password");
      expect(newEmailInput.props.value).toBe("");
      expect(newPasswordInput.props.value).toBe("");
    });
  });

  describe("Accessibility", () => {
    it("should have proper accessibility labels", () => {
      const { getByLabelText } = renderWithProviders(<AuthForm />);

      expect(getByLabelText("Email input")).toBeTruthy();
      expect(getByLabelText("Password input")).toBeTruthy();
      expect(getByLabelText("Sign in button")).toBeTruthy();
    });

    it("should have proper accessibility labels for registration form", () => {
      const { getByText, getByLabelText } = renderWithProviders(<AuthForm />);

      // Switch to registration form
      const switchToRegisterButton = getByText(
        "Don't have an account? Sign Up"
      );
      fireEvent.press(switchToRegisterButton);

      expect(getByLabelText("First name input")).toBeTruthy();
      expect(getByLabelText("Last name input")).toBeTruthy();
      expect(getByLabelText("Email input")).toBeTruthy();
      expect(getByLabelText("Password input")).toBeTruthy();
      expect(getByLabelText("Confirm password input")).toBeTruthy();
      expect(getByLabelText("Sign up button")).toBeTruthy();
    });
  });

  describe("Password Visibility Toggle", () => {
    it("should toggle password visibility", () => {
      const { getByPlaceholderText, getByTestId } = renderWithProviders(
        <AuthForm />
      );

      const passwordInput = getByPlaceholderText("Password");
      const toggleButton = getByTestId("password-visibility-toggle");

      // Initially password should be hidden
      expect(passwordInput.props.secureTextEntry).toBe(true);

      // Toggle to show password
      fireEvent.press(toggleButton);
      expect(passwordInput.props.secureTextEntry).toBe(false);

      // Toggle back to hide password
      fireEvent.press(toggleButton);
      expect(passwordInput.props.secureTextEntry).toBe(true);
    });
  });

  describe("Forgot Password", () => {
    it("should navigate to forgot password screen", () => {
      const mockNavigate = jest.fn();
      const { useNavigation } = require("@react-navigation/native");
      useNavigation.mockReturnValue({
        navigate: mockNavigate,
        goBack: jest.fn(),
      });

      const { getByText } = renderWithProviders(<AuthForm />);

      const forgotPasswordButton = getByText("Forgot Password?");
      fireEvent.press(forgotPasswordButton);

      expect(mockNavigate).toHaveBeenCalledWith("ForgotPassword");
    });
  });
});
