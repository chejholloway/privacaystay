import { supabase } from "./supabase";

export async function signUp(
  email: string,
  password: string,
  fullName: string,
  inviteCode: string
) {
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

  if (authError) {
    throw authError;
  }
  if (!authData.user) {
    throw new Error("Failed to create user");
  }

  const { error: profileError } = await supabase.from("profiles").insert({
    id: authData.user.id,
    email,
    full_name: fullName,
  });

  if (profileError) {
    throw profileError;
  }

  const { error: updateInviteError } = await supabase
    .from("invite_codes")
    .update({
      current_uses: invite.current_uses + 1,
      used_by: authData.user.id,
    })
    .eq("id", invite.id);

  if (updateInviteError) {
    throw updateInviteError;
  }

  return authData;
}

export async function signIn(email: string, password: string) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    throw error;
  }
  return data;
}

export async function signOut() {
  const { error } = await supabase.auth.signOut();
  if (error) {
    throw error;
  }
}

export async function getCurrentUser() {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session?.user) {
    return null;
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", session.user.id)
    .maybeSingle();

  return profile;
}
