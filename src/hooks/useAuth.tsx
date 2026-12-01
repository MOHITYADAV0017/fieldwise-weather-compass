import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate, useRouter } from "@tanstack/react-router";
import { authService, type User } from "@/services/authService";
import { settingsService } from "@/services/settingsService";
import { locationsService } from "@/services/locationsService";
import { setActiveLocation } from "@/lib/locationStore";

interface AuthCtx {
  user: User | null;
  ready: boolean;
  setUser: (u: User | null) => void;
  logout: () => Promise<void>;
}

const Ctx = createContext<AuthCtx | null>(null);

async function onSignedIn(u: User) {
  await settingsService.ensureDefaults(u.id);
  try {
    const def = (await locationsService.list()).find((l) => l.is_default);
    if (def) setActiveLocation({ id: def.id, name: def.name, latitude: def.latitude, longitude: def.longitude });
  } catch { /* keep current place */ }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  const router = useRouter();
  const navigate = useNavigate();
  const qc = useQueryClient();

  useEffect(() => {
    // Single app-wide listener; INITIAL_SESSION restores the session after refresh.
    return authService.onAuthStateChange((u, event) => {
      setUser(u);
      setReady(true);
      if (event === "SIGNED_IN" && u) void onSignedIn(u);
      if (event === "SIGNED_IN" || event === "SIGNED_OUT" || event === "USER_UPDATED") void router.invalidate();
    });
  }, [router]);

  const logout = async () => {
    await qc.cancelQueries();
    qc.clear();
    await authService.logout();
    setUser(null);
    await navigate({ to: "/login", replace: true });
  };

  return <Ctx.Provider value={{ user, ready, setUser, logout }}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useAuth must be used inside AuthProvider");
  return c;
}
