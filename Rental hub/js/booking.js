/* ==========================================================================
   Rental Hub – Booking Engine, Double-Booking Prevention & Price Calculator
   Flow: Request -> Approval -> Payment -> Confirmed -> Active -> Return -> Inspection -> Refund -> Review
   ========================================================================== */
(function (RH) {
  const LOCKING_STATUSES = ['paid_confirmed', 'active'];

  function parseDate(str) {
    const [y, m, d] = str.split('-').map(Number);
    return new Date(y, m - 1, d);
  }

  function formatDate(dt) {
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    const d = String(dt.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function dateRangeArray(startStr, endStr) {
    const out = [];
    let cur = parseDate(startStr);
    const end = parseDate(endStr);
    let safety = 0;
    while (cur <= end && safety < 365) {
      out.push(formatDate(cur));
      cur.setDate(cur.getDate() + 1);
      safety++;
    }
    return out;
  }

  RH.Booking = {
    STATUS_LABELS: {
      requested: 'Booking Requested',
      approved: 'Owner Approved (Awaiting Payment)',
      paid_confirmed: 'Booking Confirmed',
      active: 'Rental Started',
      returned: 'Returned (Pending Inspection)',
      inspected: 'Inspection Passed',
      deposit_refunded: 'Deposit Refunded',
      completed: 'Completed',
      rejected: 'Rejected',
      cancelled: 'Cancelled'
    },

    checkAvailability(listingId, startDate, endDate, qtyRequested = 1) {
      const s = RH.Store.getState();
      const listing = s.listings.find(l => l.id === listingId);
      if (!listing) return { available: false, reason: 'Listing not found.', conflicts: [], suggestions: [] };
      if (!startDate || !endDate || startDate > endDate) {
        return { available: false, reason: 'End date must be on or after start date.', conflicts: [], suggestions: [] };
      }
      if (listing.availableFrom && startDate < listing.availableFrom) {
        return { available: false, reason: `Available starting ${listing.availableFrom}.`, conflicts: [startDate], suggestions: [] };
      }
      if (listing.availableTo && endDate > listing.availableTo) {
        return { available: false, reason: `Available until ${listing.availableTo}.`, conflicts: [endDate], suggestions: [] };
      }

      const days = dateRangeArray(startDate, endDate);
      const blocked = new Set(listing.blockedDates || []);
      const lockingBookings = s.bookings.filter(b => b.listingId === listingId && LOCKING_STATUSES.includes(b.status));

      const conflicts = [];
      days.forEach(day => {
        if (blocked.has(day)) {
          conflicts.push(day);
          return;
        }
        const usedQty = lockingBookings
          .filter(b => day >= b.startDate && day <= b.endDate)
          .reduce((sum, b) => sum + Number(b.quantity || 1), 0);
        if (usedQty + Number(qtyRequested) > Number(listing.quantity || 1)) {
          conflicts.push(day);
        }
      });

      if (conflicts.length === 0) {
        return { available: true, reason: 'Dates are available!', conflicts: [], suggestions: [] };
      }

      // Suggest next available window of same duration
      const span = days.length;
      const suggestions = [];
      let probe = parseDate(startDate);
      for (let offset = 1; offset <= 45 && suggestions.length < 2; offset++) {
        probe.setDate(probe.getDate() + 1);
        const candStart = formatDate(probe);
        const candEndDt = new Date(probe);
        candEndDt.setDate(candEndDt.getDate() + span - 1);
        const candEnd = formatDate(candEndDt);
        const candDays = dateRangeArray(candStart, candEnd);
        const ok = candDays.every(d => {
          if (blocked.has(d)) return false;
          const used = lockingBookings
            .filter(b => d >= b.startDate && d <= b.endDate)
            .reduce((sum, b) => sum + Number(b.quantity || 1), 0);
          return used + Number(qtyRequested) <= Number(listing.quantity || 1);
        });
        if (ok) suggestions.push({ startDate: candStart, endDate: candEnd });
      }

      return {
        available: false,
        reason: `Unavailable on ${conflicts.slice(0, 3).join(', ')}${conflicts.length > 3 ? '...' : ''}.`,
        conflicts,
        suggestions
      };
    },

    calculatePrice(listing, params) {
      const s = RH.Store.getState();
      const settings = s.settings || { platformFeePercent: 8, taxPercent: 18 };
      const start = parseDate(params.startDate);
      const end = parseDate(params.endDate);
      const rawDays = Math.round((end - start) / 86400000) + 1;
      const days = Math.max(1, rawDays);
      const qty = Math.max(1, Number(params.quantity || 1));

      // Smart rate selection (same-day hourly if <= 6 hours, weekly if >= 7 days, monthly if >= 30 days)
      let durationLabel = `${days} day${days > 1 ? 's' : ''}`;
      let rentalCharge = days * Number(listing.rates.day);

      if (days === 1 && params.startTime && params.endTime && listing.rates.hour > 0) {
        const [sh, sm] = params.startTime.split(':').map(Number);
        const [eh, em] = params.endTime.split(':').map(Number);
        const hrs = Math.max(1, Math.ceil(((eh * 60 + em) - (sh * 60 + sm)) / 60));
        if (hrs > 0 && hrs <= 5) {
          rentalCharge = hrs * Number(listing.rates.hour);
          durationLabel = `${hrs} hour${hrs > 1 ? 's' : ''} (hourly rate)`;
        }
      } else if (days >= 30 && listing.rates.month > 0) {
        const months = Math.floor(days / 30);
        const remDays = days % 30;
        rentalCharge = months * Number(listing.rates.month) + remDays * Number(listing.rates.day);
        durationLabel = `${days} days (${months} mo + ${remDays} d)`;
      } else if (days >= 7 && listing.rates.week > 0) {
        const weeks = Math.floor(days / 7);
        const remDays = days % 7;
        rentalCharge = weeks * Number(listing.rates.week) + remDays * Number(listing.rates.day);
        durationLabel = `${days} days (${weeks} wk + ${remDays} d)`;
      }

      rentalCharge = +(rentalCharge * qty).toFixed(2);
      const deposit = +(Number(listing.deposit || 0) * qty).toFixed(2);
      const deliveryFee = params.fulfillment === 'delivery' && listing.deliveryAvailable
        ? Number(listing.deliveryFee || 0)
        : 0;
      const platformFee = +((rentalCharge * Number(settings.platformFeePercent)) / 100).toFixed(2);
      const tax = +((rentalCharge * Number(settings.taxPercent)) / 100).toFixed(2);
      const total = +(rentalCharge + deposit + deliveryFee + platformFee + tax).toFixed(2);

      return {
        days,
        durationLabel,
        qty,
        rentalCharge,
        deposit,
        deliveryFee,
        platformFee,
        platformFeePercent: settings.platformFeePercent,
        tax,
        taxPercent: settings.taxPercent,
        total
      };
    },

    createBookingRequest(renterId, listingId, form) {
      const listing = RH.Listings.getById(listingId);
      if (!listing) return { ok: false, error: 'Listing not found.' };

      const avail = this.checkAvailability(listingId, form.startDate, form.endDate, form.quantity);
      if (!avail.available) {
        return { ok: false, error: avail.reason, suggestions: avail.suggestions };
      }

      const pricing = this.calculatePrice(listing, form);
      const booking = {
        id: RH.Store.uid('bk'),
        listingId: listing.id,
        ownerId: listing.ownerId,
        renterId,
        startDate: form.startDate,
        endDate: form.endDate,
        startTime: form.startTime || '09:00',
        endTime: form.endTime || '18:00',
        quantity: Number(form.quantity || 1),
        fulfillment: form.fulfillment || 'pickup',
        notes: (form.notes || '').trim(),
        pricing,
        status: 'requested',
        paymentStatus: 'pending',
        depositStatus: 'none',
        reviewSubmitted: false,
        createdAt: new Date().toISOString().slice(0, 10)
      };

      RH.Store.update(s => {
        s.bookings.unshift(booking);
        s.notifications.unshift({
          id: RH.Store.uid('ntf'),
          userId: listing.ownerId,
          type: 'booking_request',
          title: 'New Booking Request',
          body: `New request for "${listing.title}" (${form.startDate} to ${form.endDate}).`,
          read: false,
          createdAt: new Date().toISOString().slice(0, 10)
        });
      });

      return { ok: true, booking };
    },

    transitionStatus(bookingId, newStatus, actorRole) {
      const state = RH.Store.getState();
      const b = state.bookings.find(x => x.id === bookingId);
      if (!b) return { ok: false, error: 'Booking not found.' };

      // Double-booking guard before approving or confirming
      if (newStatus === 'approved' || newStatus === 'paid_confirmed') {
        const avail = this.checkAvailability(b.listingId, b.startDate, b.endDate, b.quantity);
        if (!avail.available) {
          return { ok: false, error: 'Cannot approve/confirm: dates conflict with another confirmed booking or blocked date.' };
        }
      }

      RH.Store.update(s => {
        const bk = s.bookings.find(x => x.id === bookingId);
        const lst = s.listings.find(l => l.id === bk.listingId);
        bk.status = newStatus;

        if (newStatus === 'deposit_refunded' || newStatus === 'completed') {
          if (bk.depositStatus === 'held') {
            bk.depositStatus = 'refunded';
            s.transactions.unshift({
              id: RH.Store.uid('txn'),
              bookingId: bk.id,
              ownerId: bk.ownerId,
              renterId: bk.renterId,
              type: 'deposit_refund',
              method: 'Demo Auto-Refund',
              amount: bk.pricing.deposit,
              platformFee: 0,
              ownerPayout: 0,
              status: 'refunded',
              date: new Date().toISOString().slice(0, 10),
              note: `Security deposit refunded for ${lst ? lst.title : bk.listingId}`
            });
          }
          if (newStatus === 'deposit_refunded') bk.status = 'completed';
        }

        const targetUserId = actorRole === 'owner' ? bk.renterId : bk.ownerId;
        s.notifications.unshift({
          id: RH.Store.uid('ntf'),
          userId: targetUserId,
          type: 'booking_update',
          title: `Booking ${this.STATUS_LABELS[bk.status] || bk.status}`,
          body: `${lst ? lst.title : 'Rental'} (${bk.startDate} – ${bk.endDate}) updated to ${this.STATUS_LABELS[bk.status] || bk.status}.`,
          read: false,
          createdAt: new Date().toISOString().slice(0, 10)
        });
      });

      return { ok: true };
    },

    getBookedDateMap(listingId) {
      const s = RH.Store.getState();
      const map = new Map();
      s.bookings
        .filter(b => b.listingId === listingId && LOCKING_STATUSES.includes(b.status))
        .forEach(b => {
          dateRangeArray(b.startDate, b.endDate).forEach(d => {
            map.set(d, (map.get(d) || 0) + Number(b.quantity || 1));
          });
        });
      return map;
    }
  };
})(window.RentalHub = window.RentalHub || {});
