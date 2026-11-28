import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api, getToken, setToken, User } from "@/src/api";

type Ctx = {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (data: Record<string, any>) => Promise<User>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
};

const AuthContext = createContext<Ctx>({} as Ctx);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      setUser(await api<User>("/auth/me"));
    } catch {
      setUser(null);
    }
  }, []);

  useEffect(() => {
    (async () => {
      const t = await getToken();
      if (t) {
        try {
          setUser(await api<User>("/auth/me"));
        } catch {
          await setToken(null);
        }
      }
      setLoading(false);
    })();
  }, []);

  const login = async (email: string, password: string) => {
    const r = await api<{ token: string; user: User }>("/auth/login", { body: { email, password } });
    await setToken(r.token);
    setUser(r.user);
    return r.user;
  };

  const register = async (data: any) => {
    if (process.env.EXPO_PUBLIC_UI_PREVIEW === "true") {
      const sample: User = {id:"preview-client",email:"demo@example.invalid",name:data.name || "Cliente demo",role:"client",points:0,skin_type:data.skin_type,concerns:data.concerns || [],goals:data.goals || [],sensitivity:data.sensitivity};
      setUser(sample);
      return sample;
    }
    const r = await api<{ token: string; user: User }>("/auth/register", { body: data });
    await setToken(r.token);
    setUser(r.user);
    return r.user;
  };

  const logout = async () => {
    await setToken(null);
    setUser(null);
  };

  return <AuthContext.Provider value={{ user, loading, login, register, logout, refresh }}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
