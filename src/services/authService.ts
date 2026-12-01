import type { User as SbUser } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

export interface User {
  id: string;
  name: string;
  email: string;
}

export function toUser(u: SbUser): User {
  const meta = u.user_metadata as Record<string, unknown> | undefined;
  const name = typeof meta?.["name"] === "string" ? (meta["name"] as string) : (u.email ?? "").split("@")[0] ?? "";
  return { id: u.id, name, email: u.email ?? "" };
}

/** Turn Supabase Auth errors into messages a farmer can act on. */
export function friendlyAuthError(message: string): string {
  const m = message.toLowerCase();
  if (m.includes("invalid login credentials")) return "Incorrect email or password.";
  if (m.includes("already registered") || m.includes("already been registered")) return "An account with this email already exists.";
  if (m.includes("email not confirmed")) return "Please confirm your email before logging in.";
  if (m.includes("rate limit") || m.includes("too many")) return "Too many attempts. Please wait a minute and try again.";
  if (m.includes("password")) return message;
  if (m.includes("fetch") || m.includes("network")) return "Can't reach the server. Check your internet connection.";
  return "Something went wrong. Please try again.";
}

export const authService = {
  /** Validated with Supabase Auth; null when signed out. */
  async getUser(): Promise<User | null> {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) return null;
    return toUser(data.user);
  },

  /** Kept for older callers; same as getUser(). */
  getCurrentUser(): Promise<User | null> {
    return authService.getUser();
  },

  async register(name: string, email: string, password: string): Promise<User> {
    const { data, error } = await supabase.auth.signUp({
      email: email.trim().toLowerCase(),
      password,
      options: { data: { name: name.trim() }, emailRedirectTo: window.location.origin },
    });
    if (error) throw new Error(friendlyAuthError(error.message));
    // Supabase returns a user with no identities when the email is already taken.
    if (data.user && data.user.identities?.length === 0) throw new Error("An account with this email already exists.");
    if (!data.session || !data.user) throw new Error("Account created, but we couldn't sign you in. Please log in.");
    return toUser(data.user);
  },

  async login(email: string, password: string): Promise<User> {
    const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
    if (error || !data.user) throw new Error(friendlyAuthError(error?.message ?? "Invalid login credentials"));
    return toUser(data.user);
  },

  async logout(): Promise<void> {
    await supabase.auth.signOut();
  },

  /** Subscribe to sign-in / sign-out; returns an unsubscribe function. */
  onAuthStateChange(cb: (user: User | null, event: string) => void): () => void {
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      cb(session?.user ? toUser(session.user) : null, event);
    });
    return () => data.subscription.unsubscribe();
  },

  async requestPasswordReset(email: string): Promise<void> {
    // No reset-password page yet, so no email is sent.
    await new Promise((r) => setTimeout(r, 600));
    void email;
  },
};
