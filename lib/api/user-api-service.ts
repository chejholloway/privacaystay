/**
 * User API Service for TanStack Query integration
 * Handles user authentication, profile management, and user-related operations
 */

import { BaseAPIService, APIError, APIResponse } from "./base-api-service";
import { supabase } from "@/lib/supabase";
import type { AuthUser } from "@supabase/supabase-js";
import { User } from "@/types";

// User profile update parameters
export interface UserProfileUpdateParams {
  full_name?: string;
  bio?: string;
  phone?: string;
  avatar_url?: string;
}

// User authentication parameters
export interface SignInParams {
  email: string;
  password: string;
}

export interface SignUpParams {
  email: string;
  password: string;
  full_name: string;
}

// Password reset parameters
export interface PasswordResetParams {
  email: string;
}

export interface PasswordUpdateParams {
  password: string;
}

/**
 * User API Service class
 * Extends BaseAPIService with user-specific functionality
 */
export class UserAPIService extends BaseAPIService {
  /**
   * Get current user profile
   */
  static async getCurrentUser(): Promise<APIResponse<User | null>> {
    try {
      const session = await this.getCurrentSession();

      if (!session?.user) {
        return {
          data: null,
          status: 200,
          meta: {
            timestamp: new Date().toISOString(),
          },
        };
      }

      const { data, error } = await supabase
        .from("users")
        .select("*")
        .eq("id", session.user.id)
        .single();

      if (error) {
        if (error.code === "PGRST116") {
          // User not found in database, create from auth user
          const newUser = await this.createUserFromAuth(session.user);
          return {
            data: newUser,
            status: 200,
            meta: {
              timestamp: new Date().toISOString(),
            },
          };
        }
        throw APIError.fromSupabaseError(error);
      }

      return {
        data,
        status: 200,
        meta: {
          timestamp: new Date().toISOString(),
        },
      };
    } catch (error) {
      if (error instanceof APIError) {
        throw error;
      }
      throw APIError.fromSupabaseError(error);
    }
  }

  /**
   * Get user profile by ID
   */
  static async getUserProfile(userId: string): Promise<APIResponse<User>> {
    if (!userId) {
      throw new APIError("User ID is required", 400, "MISSING_USER_ID");
    }

    try {
      const { data, error } = await supabase
        .from("users")
        .select("*")
        .eq("id", userId)
        .single();

      if (error) {
        if (error.code === "PGRST116") {
          throw new APIError("User not found", 404, "USER_NOT_FOUND");
        }
        throw APIError.fromSupabaseError(error);
      }

      return {
        data,
        status: 200,
        meta: {
          timestamp: new Date().toISOString(),
        },
      };
    } catch (error) {
      if (error instanceof APIError) {
        throw error;
      }
      throw APIError.fromSupabaseError(error);
    }
  }

  /**
   * Update user profile
   */
  static async updateUserProfile(
    userId: string,
    updates: UserProfileUpdateParams
  ): Promise<APIResponse<User>> {
    if (!userId) {
      throw new APIError("User ID is required", 400, "MISSING_USER_ID");
    }

    // Validate updates
    this.validateProfileUpdates(updates);

    try {
      // Ensure user can only update their own profile
      const session = await this.getCurrentSession();
      if (!session?.user || session.user.id !== userId) {
        throw new APIError(
          "Unauthorized to update this profile",
          403,
          "UNAUTHORIZED"
        );
      }

      const { data, error } = await supabase
        .from("users")
        .update({
          ...updates,
          updated_at: new Date().toISOString(),
        })
        .eq("id", userId)
        .select()
        .single();

      if (error) {
        throw APIError.fromSupabaseError(error);
      }

      return {
        data,
        status: 200,
        meta: {
          timestamp: new Date().toISOString(),
        },
      };
    } catch (error) {
      if (error instanceof APIError) {
        throw error;
      }
      throw APIError.fromSupabaseError(error);
    }
  }

  /**
   * Sign in user
   */
  static async signIn(
    params: SignInParams
  ): Promise<APIResponse<{ user: User; session: unknown }>> {
    const { email, password } = params;

    if (!email || !password) {
      throw new APIError(
        "Email and password are required",
        400,
        "MISSING_CREDENTIALS"
      );
    }

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        throw APIError.fromSupabaseError(error);
      }

      if (!data.user || !data.session) {
        throw new APIError("Authentication failed", 401, "AUTH_FAILED");
      }

      // Get user profile
      const userProfile = await this.getUserProfile(data.user.id);

      return {
        data: {
          user: userProfile.data,
          session: data.session,
        },
        status: 200,
        meta: {
          timestamp: new Date().toISOString(),
        },
      };
    } catch (error) {
      if (error instanceof APIError) {
        throw error;
      }
      throw APIError.fromSupabaseError(error);
    }
  }

  /**
   * Sign up new user
   */
  static async signUp(
    params: SignUpParams
  ): Promise<APIResponse<{ user: User; session: unknown }>> {
    const { email, password, full_name } = params;

    if (!email || !password || !full_name) {
      throw new APIError(
        "Email, password, and full name are required",
        400,
        "MISSING_REQUIRED_FIELDS"
      );
    }

    // Validate email format
    if (!this.isValidEmail(email)) {
      throw new APIError("Invalid email format", 400, "INVALID_EMAIL");
    }

    // Validate password strength
    if (!this.isValidPassword(password)) {
      throw new APIError(
        "Password must be at least 8 characters long",
        400,
        "WEAK_PASSWORD"
      );
    }

    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name,
          },
        },
      });

      if (error) {
        throw APIError.fromSupabaseError(error);
      }

      if (!data.user) {
        throw new APIError("User creation failed", 500, "USER_CREATION_FAILED");
      }

      // Create user profile in database
      const userProfile = await this.createUserProfile(data.user.id, {
        email,
        full_name,
      });

      return {
        data: {
          user: userProfile,
          session: data.session,
        },
        status: 201,
        meta: {
          timestamp: new Date().toISOString(),
        },
      };
    } catch (error) {
      if (error instanceof APIError) {
        throw error;
      }
      throw APIError.fromSupabaseError(error);
    }
  }

  /**
   * Sign out user
   */
  static async signOut(): Promise<APIResponse<null>> {
    try {
      const { error } = await supabase.auth.signOut();

      if (error) {
        throw APIError.fromSupabaseError(error);
      }

      return {
        data: null,
        status: 200,
        meta: {
          timestamp: new Date().toISOString(),
        },
      };
    } catch (error) {
      if (error instanceof APIError) {
        throw error;
      }
      throw APIError.fromSupabaseError(error);
    }
  }

  /**
   * Request password reset
   */
  static async requestPasswordReset(
    params: PasswordResetParams
  ): Promise<APIResponse<null>> {
    const { email } = params;

    if (!email) {
      throw new APIError("Email is required", 400, "MISSING_EMAIL");
    }

    if (!this.isValidEmail(email)) {
      throw new APIError("Invalid email format", 400, "INVALID_EMAIL");
    }

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
      });

      if (error) {
        throw APIError.fromSupabaseError(error);
      }

      return {
        data: null,
        status: 200,
        meta: {
          timestamp: new Date().toISOString(),
        },
      };
    } catch (error) {
      if (error instanceof APIError) {
        throw error;
      }
      throw APIError.fromSupabaseError(error);
    }
  }

  /**
   * Update password
   */
  static async updatePassword(
    params: PasswordUpdateParams
  ): Promise<APIResponse<null>> {
    const { password } = params;

    if (!password) {
      throw new APIError("Password is required", 400, "MISSING_PASSWORD");
    }

    if (!this.isValidPassword(password)) {
      throw new APIError(
        "Password must be at least 8 characters long",
        400,
        "WEAK_PASSWORD"
      );
    }

    try {
      const { error } = await supabase.auth.updateUser({
        password,
      });

      if (error) {
        throw APIError.fromSupabaseError(error);
      }

      return {
        data: null,
        status: 200,
        meta: {
          timestamp: new Date().toISOString(),
        },
      };
    } catch (error) {
      if (error instanceof APIError) {
        throw error;
      }
      throw APIError.fromSupabaseError(error);
    }
  }

  // Private helper methods

  /**
   * Create user profile in database
   */
  private static async createUserProfile(
    userId: string,
    userData: { email: string; full_name: string }
  ): Promise<User> {
    const { data, error } = await supabase
      .from("users")
      .insert({
        id: userId,
        email: userData.email,
        full_name: userData.full_name,
        is_admin: false,
        is_host: false,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (error) {
      throw APIError.fromSupabaseError(error);
    }

    return data;
  }

  /**
   * Create user from auth user (for existing auth users without profile)
   */
  private static async createUserFromAuth(authUser: AuthUser): Promise<User> {
    return this.createUserProfile(authUser.id, {
      email: authUser.email ?? "",
      full_name:
        authUser.user_metadata?.full_name ||
        authUser.email?.split("@")[0] ||
        "",
    });
  }

  /**
   * Validate profile updates
   */
  private static validateProfileUpdates(
    updates: UserProfileUpdateParams
  ): void {
    if (
      updates.full_name !== undefined &&
      (!updates.full_name || updates.full_name.trim().length < 2)
    ) {
      throw new APIError(
        "Full name must be at least 2 characters long",
        400,
        "INVALID_FULL_NAME"
      );
    }

    if (updates.bio !== undefined && updates.bio.length > 500) {
      throw new APIError(
        "Bio must be less than 500 characters",
        400,
        "BIO_TOO_LONG"
      );
    }

    if (
      updates.phone !== undefined &&
      updates.phone &&
      !this.isValidPhone(updates.phone)
    ) {
      throw new APIError("Invalid phone number format", 400, "INVALID_PHONE");
    }
  }

  /**
   * Validate email format
   */
  private static isValidEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  /**
   * Validate password strength
   */
  private static isValidPassword(password: string): boolean {
    return password.length >= 8;
  }

  /**
   * Validate phone number format
   */
  private static isValidPhone(phone: string): boolean {
    const phoneRegex = /^\+?[\d\s\-\(\)]{10,}$/;
    return phoneRegex.test(phone);
  }
}
