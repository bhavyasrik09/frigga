const TOKEN_KEY = 'devtrack_access_token';

/**
 * Browser-accessible token storage helper (supports localStorage for persistent sessions
 * or sessionStorage for tab-scoped sessions).
 */
export const tokenStorage = {
  getToken() {
    return (
      window.localStorage.getItem(TOKEN_KEY) ||
      window.sessionStorage.getItem(TOKEN_KEY) ||
      null
    );
  },

  setToken(token, persist = true) {
    this.clearToken();
    if (!token) return;
    const storage = persist ? window.localStorage : window.sessionStorage;
    storage.setItem(TOKEN_KEY, token);
  },

  clearToken() {
    window.localStorage.removeItem(TOKEN_KEY);
    window.sessionStorage.removeItem(TOKEN_KEY);
  },
};

