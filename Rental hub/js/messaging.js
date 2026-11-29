/* ==========================================================================
   Rental Hub – Internal Messaging, Privacy Protection & Notification Stubs
   ========================================================================== */
(function (RH) {
  RH.Messaging = {
    getThreadsForUser(userId) {
      const s = RH.Store.getState();
      const msgs = s.messages.filter(m => m.senderId === userId || m.receiverId === userId);
      const map = new Map();
      msgs.forEach(m => {
        const otherId = m.senderId === userId ? m.receiverId : m.senderId;
        const key = m.threadId || [userId, otherId].sort().join('_');
        if (!map.has(key)) {
          map.set(key, {
            threadId: key,
            otherId,
            listingId: m.listingId || '',
            bookingId: m.bookingId || '',
            messages: [],
            unread: 0
          });
        }
        const thr = map.get(key);
        thr.messages.push(m);
        if (m.receiverId === userId && !m.read) thr.unread++;
      });
      return Array.from(map.values()).sort((a, b) => {
        const la = a.messages[a.messages.length - 1];
        const lb = b.messages[b.messages.length - 1];
        return String(lb.timestamp).localeCompare(String(la.timestamp));
      });
    },

    getUnreadCount(userId) {
      const s = RH.Store.getState();
      return s.messages.filter(m => m.receiverId === userId && !m.read).length;
    },

    sendMessage({ senderId, receiverId, text, listingId = '', bookingId = '', threadId = '' }) {
      const cleanText = (text || '').trim();
      if (!cleanText) return null;

      // Mask raw phone numbers or emails until a confirmed booking exists between parties
      const s = RH.Store.getState();
      const hasConfirmed = s.bookings.some(b =>
        ((b.ownerId === senderId && b.renterId === receiverId) || (b.ownerId === receiverId && b.renterId === senderId)) &&
        ['paid_confirmed', 'active', 'returned', 'completed'].includes(b.status)
      );
      const safeText = hasConfirmed
        ? cleanText
        : cleanText
            .replace(/\b[\w.+-]+@[\w-]+\.[\w.-]+\b/g, '[email hidden until booking confirmed]')
            .replace(/(\+?\d[\d\s\-]{7,}\d)/g, '[phone hidden until booking confirmed]');

      const resolvedThread = threadId || `thr-${[senderId, receiverId, listingId || 'gen'].sort().join('_')}`;
      const msg = {
        id: RH.Store.uid('msg'),
        threadId: resolvedThread,
        bookingId,
        listingId,
        senderId,
        receiverId,
        text: safeText,
        timestamp: new Date().toISOString().slice(0, 19),
        read: false
      };

      RH.Store.update(st => {
        st.messages.push(msg);
      });

      if (RH.FirebaseReady && RH.FirebaseReady.dispatchWhatsAppOrSMS) {
        RH.FirebaseReady.dispatchWhatsAppOrSMS({ toUserId: receiverId, message: safeText });
      }
      return msg;
    },

    markThreadRead(threadId, userId) {
      RH.Store.update(s => {
        s.messages.forEach(m => {
          if (m.threadId === threadId && m.receiverId === userId) m.read = true;
        });
      });
    },

    contactSupport(userId, text) {
      const s = RH.Store.getState();
      const admin = s.users.find(u => u.role === 'admin');
      if (!admin) return null;
      return this.sendMessage({
        senderId: userId,
        receiverId: admin.id,
        text,
        threadId: `thr-support-${userId}`
      });
    }
  };
})(window.RentalHub = window.RentalHub || {});
