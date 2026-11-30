/**
 * Mock auth backed by localStorage.
 * TODO: replace with a real backend (e.g. POST /api/auth/login) — keep these function signatures.
 */
export interface User {
  id: string;
  name: string;
  email: string;
}

interface StoredUser extends User {
  passwordHash: string;
}

const USERS = "ks_users";
const SESSION = "ks_session";

async function hash(pw: string) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(pw));
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function users(): StoredUser[] {
  try {
    return JSON.parse(localStorage.getItem(USERS) ?? "[]") as StoredUser[];
  } catch {
    return [];
  }
}

export const authService = {
  getCurrentUser(): User | null {
    if (typeof localStorage === "undefined") return null;
    try {
      const raw = localStorage.getItem(SESSION);
      return raw ? (JSON.parse(raw) as User) : null;
    } catch {
      return null;
    }
  },

  async register(name: string, email: string, password: string): Promise<User> {
    const all = users();
    const e = email.trim().toLowerCase();
    if (all.some((u) => u.email === e)) throw new Error("An account with this email already exists.");
    const user: StoredUser = { id: crypto.randomUUID(), name: name.trim(), email: e, passwordHash: await hash(password) };
    localStorage.setItem(USERS, JSON.stringify([...all, user]));
    const pub: User = { id: user.id, name: user.name, email: user.email };
    localStorage.setItem(SESSION, JSON.stringify(pub));
    return pub;
  },

  async login(email: string, password: string): Promise<User> {
    const e = email.trim().toLowerCase();
    const u = users().find((x) => x.email === e);
    if (!u || u.passwordHash !== (await hash(password))) throw new Error("Incorrect email or password.");
    const pub: User = { id: u.id, name: u.name, email: u.email };
    localStorage.setItem(SESSION, JSON.stringify(pub));
    return pub;
  },

  logout() {
    localStorage.removeItem(SESSION);
  },

  async requestPasswordReset(email: string): Promise<void> {
    // Mock: a real backend would email a reset link.
    await new Promise((r) => setTimeout(r, 600));
    void email;
  },
};
