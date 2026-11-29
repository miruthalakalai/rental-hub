/* ==========================================================================
   Rental Hub – Notifications & Rental Reminders Module
   ========================================================================== */
(function (RH) {
  RH.Notifications = {
    getForUser(userId) {
      return RH.Store.getState().notifications.filter(n => n.userId === userId);
    },

    getUnreadCount(userId) {
      return this.getForUser(userId).filter(n => !n.read).length;
    },

    markAllRead(userId) {
      RH.Store.update(s => {
        s.notifications.forEach(n => {
          if (n.userId === userId) n.read = true;
        });
      });
    },

    markRead(id) {
      RH.Store.update(s => {
        const n = s.notifications.find(x => x.id === id);
        if (n) n.read = true;
      });
    },

    getSmartReminders(userId, role) {
      const s = RH.Store.getState();
      const today = new Date().toISOString().slice(0, 10);
      const reminders = [];
      s.bookings.forEach(b => {
        const isMine = role === 'owner' ? b.ownerId === userId : b.renterId === userId;
        if (!isMine) return;
        const lst = s.listings.find(l => l.id === b.listingId);
        const title = lst ? lst.title : b.listingId;

        if (b.status === 'approved' && b.paymentStatus === 'pending') {
          reminders.push({ level: 'warn', label: 'Payment Pending', text: `${title} (${b.startDate}) is approved and awaiting payment.` });
        }
        if (b.status === 'paid_confirmed' && b.startDate >= today) {
          reminders.push({ level: 'info', label: 'Upcoming Rental', text: `${title} starts on ${b.startDate} at ${b.startTime}.` });
        }
        if (b.status === 'active') {
          if (b.endDate < today) {
            reminders.push({ level: 'danger', label: 'Overdue Return', text: `${title} was due on ${b.endDate}. Please inspect/return promptly.` });
          } else {
            reminders.push({ level: 'warn', label: 'Return Deadline', text: `${title} is active — return due ${b.endDate} by ${b.endTime}.` });
          }
        }
      });
      return reminders;
    }
  };
})(window.RentalHub = window.RentalHub || {});
