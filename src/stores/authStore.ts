import { create } from "zustand";

interface AuthState {
  isLoggedIn: boolean;
  username: string;
  encryptionKey: string | null;
  login: (username: string, key: string) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  isLoggedIn: false,
  username: "",
  encryptionKey: null,
  login: (username, key) => set({ isLoggedIn: true, username, encryptionKey: key }),
  logout: () => set({ isLoggedIn: false, username: "", encryptionKey: null }),
}));
