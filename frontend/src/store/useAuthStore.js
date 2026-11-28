import { create } from 'zustand';

const savedUser = localStorage.getItem('user');

export const useAuthStore = create((set) => ({
  user: savedUser ? JSON.parse(savedUser) : null,
  token: localStorage.getItem('token') || null,

  login: (userData, token) => {
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(userData));
    set({ user: userData, token });
  },

  updateUser: (updatedFields) =>
    set((state) => {
      const mergedUser = { ...state.user, ...updatedFields };
      localStorage.setItem('user', JSON.stringify(mergedUser));
      return { user: mergedUser };
    }),

  logout: () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    set({ user: null, token: null });
  },
}));