import { defineStore } from 'pinia';
import { api } from '../api/client.js';

const STORAGE_KEY = 'production-orders.token';

export const useAuthStore = defineStore('auth', {
  // sessionStorage survives a refresh but is cleared when the tab closes.
  state: () => ({ token: sessionStorage.getItem(STORAGE_KEY), notice: '' }),

  getters: {
    isSignedIn: (state) => Boolean(state.token),
  },

  actions: {
    async signIn(credentials) {
      const { token } = await api.login(credentials);
      sessionStorage.setItem(STORAGE_KEY, token);
      this.token = token;
      this.notice = '';
    },

    signOut() {
      sessionStorage.removeItem(STORAGE_KEY);
      this.token = null;
    },

    /** Called when the API rejects the token. */
    endSession() {
      this.signOut();
      this.notice = 'Your session has expired. Sign in again.';
    },
  },
});
