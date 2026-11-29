/* ==========================================================================
   Rental Hub – Authentication & Role-Based Route Protection Module
   Demo Auth persisted in localStorage/sessionStorage; Firebase-ready stubs.
   ========================================================================== */
(function (RH) {
  RH.Auth = {
    getCurrentUser() {
      const session = RH.Store.getSession();
      if (!session || !session.userId) return null;
      const state = RH.Store.getState();
      const user = state.users.find(u => u.id === session.userId && u.role === session.role);
      if (!user || user.status === 'suspended') {
        RH.Store.clearSession();
        return null;
      }
      return user;
    },

    getDashboardPath(role) {
      if (role === 'owner') return 'owner-dashboard.html';
      if (role === 'renter') return 'renter-dashboard.html';
      if (role === 'admin') return 'admin-dashboard.html';
      return 'index.html';
    },

    getAuthPath(role) {
      if (role === 'owner') return 'owner-auth.html';
      if (role === 'renter') return 'renter-auth.html';
      if (role === 'admin') return 'admin-auth.html';
      return 'index.html';
    },

    requireRole(expectedRole) {
      const user = this.getCurrentUser();
      if (!user) {
        window.location.replace(this.getAuthPath(expectedRole) + '?reason=auth_required');
        return null;
      }
      if (user.role !== expectedRole) {
        window.location.replace(this.getAuthPath(expectedRole) + '?reason=role_mismatch');
        return null;
      }
      return user;
    },

    validateEmail(email) {
      return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim());
    },

    validateMobile(mobile) {
      const digits = String(mobile || '').replace(/\D/g, '');
      return digits.length >= 8 && digits.length <= 15;
    },

    normalizePhone(mobile) {
      return String(mobile || '').replace(/[\s\-()]/g, '').toLowerCase();
    },

    register(role, payload) {
      if (role !== 'owner' && role !== 'renter') {
        return { ok: false, error: 'Registration is only available for Owner or Renter roles.' };
      }
      const fullName = (payload.fullName || '').trim();
      const email = (payload.email || '').trim().toLowerCase();
      const mobile = (payload.mobile || '').trim();
      const password = payload.password || '';
      const confirmPassword = payload.confirmPassword || '';

      if (fullName.length < 2) return { ok: false, error: 'Full Name must be at least 2 characters.' };
      if (!this.validateEmail(email)) return { ok: false, error: 'Please enter a valid email address.' };
      if (!this.validateMobile(mobile)) return { ok: false, error: 'Please enter a valid mobile number (8-15 digits).' };
      if (password.length < 6) return { ok: false, error: 'Password must be at least 6 characters.' };
      if (password !== confirmPassword) return { ok: false, error: 'Passwords do not match.' };
      if (!payload.country || !payload.state || !payload.district || !(payload.address || '').trim()) {
        return { ok: false, error: 'Please complete Country, State, District, and Address.' };
      }
      if (role === 'owner' && !payload.ownerType) {
        return { ok: false, error: 'Please select Owner Type (Individual or Business).' };
      }

      const state = RH.Store.getState();
      const normPhone = this.normalizePhone(mobile);
      const duplicate = state.users.find(u =>
        u.email.toLowerCase() === email || this.normalizePhone(u.mobile) === normPhone
      );
      if (duplicate) {
        return { ok: false, error: 'An account with this email or mobile number already exists. Owner and Renter accounts must use unique credentials.' };
      }

      const newUser = {
        id: RH.Store.uid(role),
        role,
        fullName,
        email,
        mobile,
        password,
        country: payload.country,
        state: payload.state,
        district: payload.district,
        address: payload.address.trim(),
        photo: payload.photo || '',
        status: 'active',
        createdAt: new Date().toISOString().slice(0, 10)
      };

      if (role === 'owner') {
        newUser.ownerType = payload.ownerType;
        newUser.businessName = (payload.businessName || '').trim();
        newUser.verification = { identity: false, contact: false, business: false, badge: false, requestedAt: '' };
        newUser.rating = 0;
        newUser.totalReviews = 0;
      } else {
        newUser.preferredCategory = '';
        newUser.budgetMax = 0;
      }

      RH.Store.update(s => {
        s.users.push(newUser);
        s.notifications.unshift({
          id: RH.Store.uid('ntf'),
          userId: newUser.id,
          type: 'welcome',
          title: 'Welcome to Rental Hub',
          body: role === 'owner'
            ? 'Your Owner account is ready. Publish your first rental listing!'
            : 'Your Renter account is active. Explore rentals near you!',
          read: false,
          createdAt: new Date().toISOString().slice(0, 10)
        });
      });

      RH.Store.setSession({ userId: newUser.id, role: newUser.role }, true);
      if (RH.FirebaseReady && RH.FirebaseReady.onAuthRegister) RH.FirebaseReady.onAuthRegister(newUser);
      return { ok: true, user: newUser };
    },

    login(role, identifier, password, remember) {
      const idTrim = (identifier || '').trim().toLowerCase();
      const idPhone = this.normalizePhone(identifier);
      if (!idTrim || !password) return { ok: false, error: 'Please enter Email/Mobile and Password.' };

      const state = RH.Store.getState();
      const user = state.users.find(u =>
        u.role === role &&
        (u.email.toLowerCase() === idTrim || this.normalizePhone(u.mobile) === idPhone)
      );

      if (!user) {
        return { ok: false, error: `No ${role} account found with those credentials. Note: Owner, Renter, and Admin accounts are strictly separate.` };
      }
      if (user.status === 'suspended') {
        return { ok: false, error: 'This account has been suspended by Admin. Please contact support.' };
      }
      if (user.password !== password) {
        return { ok: false, error: 'Incorrect password.' };
      }

      RH.Store.setSession({ userId: user.id, role: user.role }, !!remember);
      return { ok: true, user };
    },

    resetPasswordDemo(role, identifier, newPassword) {
      const idTrim = (identifier || '').trim().toLowerCase();
      const idPhone = this.normalizePhone(identifier);
      if (!newPassword || newPassword.length < 6) {
        return { ok: false, error: 'New password must be at least 6 characters.' };
      }
      let updated = false;
      RH.Store.update(s => {
        const user = s.users.find(u =>
          u.role === role &&
          (u.email.toLowerCase() === idTrim || this.normalizePhone(u.mobile) === idPhone)
        );
        if (user) {
          user.password = newPassword;
          updated = true;
        }
      });
      if (!updated) return { ok: false, error: `No ${role} account matched that Email or Mobile.` };
      return { ok: true };
    },

    updateProfile(userId, updates) {
      let updatedUser = null;
      RH.Store.update(s => {
        const u = s.users.find(x => x.id === userId);
        if (!u) return;
        if (updates.fullName) u.fullName = updates.fullName.trim();
        if (updates.mobile) u.mobile = updates.mobile.trim();
        if (updates.country) u.country = updates.country;
        if (updates.state) u.state = updates.state;
        if (updates.district) u.district = updates.district;
        if (updates.address !== undefined) u.address = updates.address.trim();
        if (updates.photo !== undefined) u.photo = updates.photo;
        if (u.role === 'owner') {
          if (updates.ownerType) u.ownerType = updates.ownerType;
          if (updates.businessName !== undefined) u.businessName = updates.businessName.trim();
        }
        updatedUser = u;
      });
      return updatedUser;
    },

    logout(redirectPath) {
      RH.Store.clearSession();
      window.location.href = redirectPath || 'index.html';
    }
  };
})(window.RentalHub = window.RentalHub || {});
