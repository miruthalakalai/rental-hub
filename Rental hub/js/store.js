/* ==========================================================================
   Rental Hub – Persistent State & Session Store (localStorage / sessionStorage)
   ========================================================================== */
(function (RH) {
  const STATE_KEY = 'rh_state_v1';
  const SESSION_KEY = 'rh_session_v1';

  RH.Store = {
    getState() {
      try {
        const raw = localStorage.getItem(STATE_KEY);
        if (!raw) {
          const seed = RH.buildSeedState();
          localStorage.setItem(STATE_KEY, JSON.stringify(seed));
          return seed;
        }
        return JSON.parse(raw);
      } catch (e) {
        const seed = RH.buildSeedState();
        return seed;
      }
    },

    saveState(state) {
      localStorage.setItem(STATE_KEY, JSON.stringify(state));
    },

    update(mutator) {
      const state = this.getState();
      const result = mutator(state);
      this.saveState(state);
      return result !== undefined ? result : state;
    },

    resetDemo() {
      const seed = RH.buildSeedState();
      localStorage.setItem(STATE_KEY, JSON.stringify(seed));
      localStorage.removeItem(SESSION_KEY);
      sessionStorage.removeItem(SESSION_KEY);
      return seed;
    },

    getCategories() {
      const s = this.getState();
      if (!s.categories) {
        s.categories = JSON.parse(JSON.stringify(RH.CATEGORIES));
        this.saveState(s);
      }
      return s.categories;
    },

    getSession() {
      const raw = localStorage.getItem(SESSION_KEY) || sessionStorage.getItem(SESSION_KEY);
      if (!raw) return null;
      try { return JSON.parse(raw); } catch { return null; }
    },

    setSession(session, remember) {
      localStorage.removeItem(SESSION_KEY);
      sessionStorage.removeItem(SESSION_KEY);
      const serialized = JSON.stringify(session);
      if (remember) localStorage.setItem(SESSION_KEY, serialized);
      else sessionStorage.setItem(SESSION_KEY, serialized);
    },

    clearSession() {
      localStorage.removeItem(SESSION_KEY);
      sessionStorage.removeItem(SESSION_KEY);
    },

    getCurrency() {
      return (this.getState().settings && this.getState().settings.currencySymbol) || '$';
    },

    formatMoney(amount) {
      const num = Number(amount || 0);
      return `${this.getCurrency()}${num.toLocaleString(undefined, { minimumFractionDigits: num % 1 ? 2 : 0, maximumFractionDigits: 2 })}`;
    },

    uid(prefix) {
      return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    }
  };
})(window.RentalHub = window.RentalHub || {});
