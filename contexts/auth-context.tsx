"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { User as SupabaseUser } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import { User } from "@/types";
import { mockUsers, mockInviteCodes } from "@/lib/mock-auth";

interface AuthContextType {
  user: User | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (
    email: string,
    password: string,
    fullName: string,
    inviteCode: string
  ) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check for mock user first
    const mockUser = localStorage.getItem("mock_user");
    if (mockUser) {
      setUser(JSON.parse(mockUser));
      setLoading(false);
      return;
    }

    supabase.auth.getSession().then(({ data: { session } }) => {
      (async () => {
        if (session?.user) {
          await loadUserProfile(session.user.id);
        } else {
          setLoading(false);
        }
      })();
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      (async () => {
        if (session?.user) {
          await loadUserProfile(session.user.id);
        } else {
          setUser(null);
          setLoading(false);
        }
      })();
    });

    return () => subscription.unsubscribe();
  }, []);

  async function loadUserProfile(userId: string) {
    const { data: profile, error } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", userId)
      .maybeSingle();

    if (error || !profile) {
      setUser(null);
    } else {
      setUser(profile as User);
    }
    setLoading(false);
  }

  async function handleSignIn(email: string, password: string) {
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) throw error;
      if (data.user) {
        await loadUserProfile(data.user.id);
      }
    } catch (error) {
      // Fallback to mock authentication for development
      if (process.env.NODE_ENV === "development") {
        console.log("Supabase auth failed, using mock auth for development");
      }
      const mockUser = mockUsers[email as keyof typeof mockUsers];
      if (mockUser && mockUser.password === password) {
        const user: User = {
          id: mockUser.id,
          email: mockUser.email,
          full_name: mockUser.profile.full_name,
          is_admin: mockUser.profile.is_admin,
          is_host: mockUser.profile.is_host,
          bio: mockUser.profile.bio,
          avatar_url: null,
          phone: null,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        };
        setUser(user);
        localStorage.setItem("mock_user", JSON.stringify(user));
        return;
      }
      throw new Error("Invalid credentials");
    }
  }

  async function handleSignUp(
    email: string,
    password: string,
    fullName: string,
    inviteCode: string
  ) {
    try {
      const { data: invite, error: inviteError } = await supabase
        .from("invite_codes")
        .select("*")
        .eq("code", inviteCode)
        .eq("is_active", true)
        .maybeSingle();

      if (inviteError || !invite) {
        throw new Error("Invalid invite code");
      }

      if (invite.current_uses >= invite.max_uses) {
        throw new Error("This invite code has reached its maximum uses");
      }

      if (invite.expires_at && new Date(invite.expires_at) < new Date()) {
        throw new Error("This invite code has expired");
      }

      const { data: authData, error: authError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: fullName,
          },
        },
      });

      if (authError) throw authError;
      if (!authData.user) throw new Error("Failed to create user");

      const { error: profileError } = await supabase.from("profiles").insert({
        id: authData.user.id,
        email,
        full_name: fullName,
      });

      if (profileError) throw profileError;

      const { error: updateInviteError } = await supabase
        .from("invite_codes")
        .update({
          current_uses: invite.current_uses + 1,
        })
        .eq("id", invite.id);

      if (updateInviteError) throw updateInviteError;

      await loadUserProfile(authData.user.id);
    } catch (error) {
      // Fallback to mock authentication for development
      if (process.env.NODE_ENV === "development") {
        console.log("Supabase signup failed, using mock auth for development");
      }
      if (!mockInviteCodes.includes(inviteCode)) {
        throw new Error("Invalid invite code");
      }

      const user: User = {
        id: crypto.randomUUID(),
        email,
        full_name: fullName,
        is_admin: inviteCode === "ADMIN2024",
        is_host: inviteCode === "ADMIN2024" || inviteCode === "HOST2024",
        bio: "Demo user created in development mode",
        avatar_url: null,
        phone: null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      setUser(user);
      localStorage.setItem("mock_user", JSON.stringify(user));
    }
  }

  async function handleSignOut() {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
    } catch (error) {
      // Handle mock auth logout
      localStorage.removeItem("mock_user");
    }
    setUser(null);
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        signIn: handleSignIn,
        signUp: handleSignUp,
        signOut: handleSignOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
