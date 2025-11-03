import { create } from 'zustand';
import * as SecureStore from 'expo-secure-store';

export const useAuthStore = create((set, get) => ({
  user: null,
  token: null,
  isLoading: false,

  login: async (userData, authToken) => {
    try {
      await SecureStore.setItemAsync('userToken', authToken);
      await SecureStore.setItemAsync('userData', JSON.stringify(userData));
      set({
        user: userData,
        token: authToken,
      });
    } catch (error) {
      console.error('Error storing auth data:', error);
    }
  },

  logout: async () => {
    try {
      await SecureStore.deleteItemAsync('userToken');
      await SecureStore.deleteItemAsync('userData');
      set({
        user: null,
        token: null,
      });
    } catch (error) {
      console.error('Error clearing auth data:', error);
    }
  },

  updateUser: async (userData) => {
    try {
      const updatedUser = { ...get().user, ...userData };
      await SecureStore.setItemAsync('userData', JSON.stringify(updatedUser));
      set(state => ({
        user: updatedUser
      }));
    } catch (error) {
      console.error('Error updating user data:', error);
    }
  },

  initializeAuth: async () => {
    try {
      set({ isLoading: true });
      const token = await SecureStore.getItemAsync('userToken');
      const userData = await SecureStore.getItemAsync('userData');
      
      if (token && userData) {
        set({
          user: JSON.parse(userData),
          token: token,
        });
      }
    } catch (error) {
      console.error('Error initializing auth:', error);
    } finally {
      set({ isLoading: false });
    }
  },

  setLoading: (loading) => set({ isLoading: loading }),
}));