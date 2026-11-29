import { create } from 'zustand';

const getSavedUser = () => {
  try {
    const raw = localStorage.getItem('user');
    if (!raw || raw === 'undefined') return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
};

const getSavedToken = () => {
  const token = localStorage.getItem('token');
  return token && token !== 'undefined' ? token : null;
};

export const useAuthStore = create((set) => ({
  user: getSavedUser(),
  token: getSavedToken(),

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