"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import {
  get,
  getToken,
  post,
  setToken,
  type User,
  type Workspace,
} from "./api";

interface AuthState {
  user: User | null;
  workspaces: Workspace[];
  workspace: Workspace | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (
    name: string,
    email: string,
    password: string,
  ) => Promise<void>;
  logout: () => void;
  refresh: () => Promise<void>;
  setWorkspace: (ws: Workspace | null) => void;
}

const AuthContext = createContext<AuthState | null>(null);
const LAST_WS_KEY = "timeshift_workspace";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [workspace, setWorkspaceState] = useState<Workspace | null>(
    null,
  );
  const [loading, setLoading] = useState(true);

  const applySession = useCallback(
    (u: User, ws: Workspace[]) => {
      setUser(u);
      setWorkspaces(ws);
      const lastId = window.localStorage.getItem(LAST_WS_KEY);
      const selected =
        ws.find((w) => w.id === lastId) ?? ws[0] ?? null;
      setWorkspaceState(selected);
    },
    [],
  );

  const refresh = useCallback(async () => {
    if (!getToken()) {
      setLoading(false);
      return;
    }
    try {
      const me = await get<{ user: User; workspaces: Workspace[] }>(
        "/api/auth/me",
      );
      applySession(me.user, me.workspaces);
    } catch {
      setToken(null);
      setUser(null);
      setWorkspaces([]);
      setWorkspaceState(null);
    } finally {
      setLoading(false);
    }
  }, [applySession]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const login = useCallback(
    async (email: string, password: string) => {
      const res = await post<{
        token: string;
        user: User;
        workspaces: Workspace[];
        workspace: Workspace | null;
      }>("/api/auth/login", { email, password });
      setToken(res.token);
      applySession(res.user, res.workspaces ?? (res.workspace ? [res.workspace] : []));
    },
    [applySession],
  );

  const register = useCallback(
    async (name: string, email: string, password: string) => {
      const res = await post<{
        token: string;
        user: User;
        workspace: Workspace;
      }>("/api/auth/register", { name, email, password });
      setToken(res.token);
      applySession(res.user, [res.workspace]);
    },
    [applySession],
  );

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
    setWorkspaces([]);
    setWorkspaceState(null);
  }, []);

  const setWorkspace = useCallback((ws: Workspace | null) => {
    setWorkspaceState(ws);
    if (ws) window.localStorage.setItem(LAST_WS_KEY, ws.id);
    else window.localStorage.removeItem(LAST_WS_KEY);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        workspaces,
        workspace,
        loading,
        login,
        register,
        logout,
        refresh,
        setWorkspace,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
