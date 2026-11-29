/* ==========================================================================
   Rental Hub – Verified Reviews & Ratings Module
   ========================================================================== */
(function (RH) {
  RH.Reviews = {
    getForListing(listingId) {
      return RH.Store.getState().reviews.filter(r => r.listingId === listingId);
    },

    getForOwner(ownerId) {
      return RH.Store.getState().reviews.filter(r => r.ownerId === ownerId);
    },

    getForRenter(renterId) {
      return RH.Store.getState().reviews.filter(r => r.renterId === renterId);
    },

    submitReview({ bookingId, listingId, ownerId, renterId, overall, condition, experience, comment, images = [] }) {
      const cleanComment = (comment || '').trim();
      if (!cleanComment) return { ok: false, error: 'Please write a short review comment.' };

      const rev = {
        id: RH.Store.uid('rev'),
        bookingId,
        listingId,
        ownerId,
        renterId,
        reviewerRole: 'renter',
        overall: Number(overall || 5),
        condition: Number(condition || 5),
        experience: Number(experience || 5),
        comment: cleanComment,
        images,
        verifiedBooking: true,
        createdAt: new Date().toISOString().slice(0, 10)
      };

      RH.Store.update(s => {
        s.reviews.unshift(rev);
        const bk = s.bookings.find(b => b.id === bookingId);
        if (bk) bk.reviewSubmitted = true;

        // Recompute listing rating
        const lstReviews = s.reviews.filter(r => r.listingId === listingId);
        const lst = s.listings.find(l => l.id === listingId);
        if (lst && lstReviews.length) {
          const avg = lstReviews.reduce((acc, r) => acc + Number(r.overall), 0) / lstReviews.length;
          lst.rating = +avg.toFixed(2);
          lst.reviewCount = lstReviews.length;
        }

        // Recompute owner rating
        const ownerReviews = s.reviews.filter(r => r.ownerId === ownerId);
        const owner = s.users.find(u => u.id === ownerId);
        if (owner && ownerReviews.length) {
          const avg = ownerReviews.reduce((acc, r) => acc + Number(r.overall), 0) / ownerReviews.length;
          owner.rating = +avg.toFixed(2);
          owner.totalReviews = ownerReviews.length;
        }
      });

      return { ok: true, review: rev };
    }
  };
})(window.RentalHub = window.RentalHub || {});
