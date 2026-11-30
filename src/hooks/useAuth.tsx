import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { authService, type User } from "@/services/authService";

interface AuthCtx {
  user: User | null;
  ready: boolean;
  setUser: (u: User | null) => void;
  logout: () => void;
}

const Ctx = createContext<AuthCtx | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    setUser(authService.getCurrentUser());
    setReady(true);
  }, []);
  return (
    <Ctx.Provider value={{ user, ready, setUser, logout: () => { authService.logout(); setUser(null); } }}>
      {children}
    </Ctx.Provider>
  );
}

export function useAuth() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useAuth must be used inside AuthProvider");
  return c;
}
