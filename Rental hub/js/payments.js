/* ==========================================================================
   Rental Hub – Demo Payment Processor & Earnings Ledger
   NOTE: Clearly labeled DEMO PAYMENT — no real monetary charge occurs.
   ========================================================================== */
(function (RH) {
  RH.Payments = {
    processDemoPayment(bookingId, methodLabel) {
      const state = RH.Store.getState();
      const bk = state.bookings.find(b => b.id === bookingId);
      if (!bk) return { ok: false, error: 'Booking not found.' };
      if (bk.status !== 'approved') return { ok: false, error: 'Booking must be approved by the owner before payment.' };

      // Final double-booking check before locking dates
      const avail = RH.Booking.checkAvailability(bk.listingId, bk.startDate, bk.endDate, bk.quantity);
      if (!avail.available) {
        return { ok: false, error: 'Dates were booked while awaiting payment. Please select alternative dates.' };
      }

      const listing = state.listings.find(l => l.id === bk.listingId);
      const ownerPayout = +(bk.pricing.rentalCharge + bk.pricing.deliveryFee - bk.pricing.platformFee).toFixed(2);
      const txn = {
        id: RH.Store.uid('txn'),
        bookingId: bk.id,
        ownerId: bk.ownerId,
        renterId: bk.renterId,
        type: 'payment',
        method: `${methodLabel || 'Card'} (DEMO)`,
        amount: bk.pricing.total,
        platformFee: bk.pricing.platformFee,
        ownerPayout,
        status: 'completed',
        date: new Date().toISOString().slice(0, 10),
        note: `DEMO payment for ${listing ? listing.title : bk.listingId}`
      };

      RH.Store.update(s => {
        const target = s.bookings.find(b => b.id === bookingId);
        target.paymentStatus = 'paid';
        target.depositStatus = 'held';
        target.status = 'paid_confirmed';
        s.transactions.unshift(txn);
        s.notifications.unshift({
          id: RH.Store.uid('ntf'),
          userId: target.ownerId,
          type: 'payment_received',
          title: 'Demo Payment Confirmed',
          body: `Renter completed DEMO payment (${RH.Store.formatMoney(target.pricing.total)}) for "${listing ? listing.title : ''}". Dates are now locked.`,
          read: false,
          createdAt: new Date().toISOString().slice(0, 10)
        });
      });

      if (RH.FirebaseReady && RH.FirebaseReady.onPaymentDemo) RH.FirebaseReady.onPaymentDemo(txn);
      return { ok: true, transaction: txn };
    },

    getOwnerSummary(ownerId) {
      const s = RH.Store.getState();
      const txns = s.transactions.filter(t => t.ownerId === ownerId);
      const completedPayments = txns.filter(t => t.type === 'payment' && t.status === 'completed');
      const totalEarnings = completedPayments.reduce((sum, t) => sum + Number(t.ownerPayout || 0), 0);
      const platformFees = completedPayments.reduce((sum, t) => sum + Number(t.platformFee || 0), 0);
      const refunds = txns.filter(t => t.type === 'deposit_refund').reduce((sum, t) => sum + Number(t.amount || 0), 0);
      const pendingBookings = s.bookings.filter(b => b.ownerId === ownerId && b.status === 'approved' && b.paymentStatus === 'pending');
      const pendingAmount = pendingBookings.reduce((sum, b) => sum + Number(b.pricing.rentalCharge || 0), 0);
      return {
        totalEarnings: +totalEarnings.toFixed(2),
        platformFees: +platformFees.toFixed(2),
        refunds: +refunds.toFixed(2),
        pendingAmount: +pendingAmount.toFixed(2),
        txns
      };
    }
  };
})(window.RentalHub = window.RentalHub || {});
