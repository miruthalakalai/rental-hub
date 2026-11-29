/* ==========================================================================
   Rental Hub – Listings, Search, Smart Recommendations, Comparison & Images
   ========================================================================== */
(function (RH) {
  RH.Listings = {
    getAll(includeInactive) {
      const s = RH.Store.getState();
      return includeInactive ? s.listings : s.listings.filter(l => l.status === 'active');
    },

    getById(id) {
      return RH.Store.getState().listings.find(l => l.id === id) || null;
    },

    getByOwner(ownerId) {
      return RH.Store.getState().listings.filter(l => l.ownerId === ownerId);
    },

    getOwner(ownerId) {
      return RH.Store.getState().users.find(u => u.id === ownerId) || null;
    },

    getCategory(categoryId) {
      return RH.Store.getCategories().find(c => c.id === categoryId) || { id: categoryId, name: 'Rental Item', image: 'assets/images/placeholder.svg' };
    },

    incrementView(listingId, userId) {
      RH.Store.update(s => {
        const l = s.listings.find(x => x.id === listingId);
        if (l) l.views = (l.views || 0) + 1;
        if (userId) {
          if (!s.recentlyViewed) s.recentlyViewed = {};
          const list = s.recentlyViewed[userId] || [];
          s.recentlyViewed[userId] = [listingId, ...list.filter(id => id !== listingId)].slice(0, 8);
        }
      });
    },

    recordSearch(userId, keyword) {
      if (!userId || !keyword || !keyword.trim()) return;
      RH.Store.update(s => {
        if (!s.searchHistory) s.searchHistory = {};
        const arr = s.searchHistory[userId] || [];
        s.searchHistory[userId] = [keyword.trim(), ...arr.filter(k => k.toLowerCase() !== keyword.trim().toLowerCase())].slice(0, 6);
      });
    },

    filter(criteria = {}) {
      const s = RH.Store.getState();
      const usersMap = new Map(s.users.map(u => [u.id, u]));
      let items = s.listings.filter(l => l.status === 'active');

      if (criteria.keyword) {
        const kw = criteria.keyword.toLowerCase().trim();
        items = items.filter(l =>
          l.title.toLowerCase().includes(kw) ||
          l.description.toLowerCase().includes(kw) ||
          (l.brand || '').toLowerCase().includes(kw) ||
          (l.model || '').toLowerCase().includes(kw) ||
          (l.subcategory || '').toLowerCase().includes(kw) ||
          (l.district || '').toLowerCase().includes(kw)
        );
      }
      if (criteria.categoryId) {
        items = items.filter(l => l.categoryId === criteria.categoryId);
      }
      if (criteria.country) items = items.filter(l => l.country === criteria.country);
      if (criteria.state) items = items.filter(l => l.state === criteria.state);
      if (criteria.district) items = items.filter(l => l.district === criteria.district);
      if (criteria.maxPrice && Number(criteria.maxPrice) > 0) {
        items = items.filter(l => Number(l.rates.day) <= Number(criteria.maxPrice));
      }
      if (criteria.minPrice && Number(criteria.minPrice) > 0) {
        items = items.filter(l => Number(l.rates.day) >= Number(criteria.minPrice));
      }
      if (criteria.minRating && Number(criteria.minRating) > 0) {
        items = items.filter(l => Number(l.rating || 0) >= Number(criteria.minRating));
      }
      if (criteria.verifiedOnly) {
        items = items.filter(l => {
          const owner = usersMap.get(l.ownerId);
          return owner && owner.verification && owner.verification.badge;
        });
      }
      if (criteria.startDate && criteria.endDate && RH.Booking) {
        items = items.filter(l => RH.Booking.checkAvailability(l.id, criteria.startDate, criteria.endDate, 1).available);
      }

      const sort = criteria.sort || 'popular';
      items.sort((a, b) => {
        if (sort === 'price_asc') return a.rates.day - b.rates.day;
        if (sort === 'price_desc') return b.rates.day - a.rates.day;
        if (sort === 'rating') return (b.rating || 0) - (a.rating || 0);
        if (sort === 'newest') return String(b.createdAt).localeCompare(String(a.createdAt));
        return (b.views || 0) - (a.views || 0);
      });

      return items;
    },

    getRecommended(user) {
      const s = RH.Store.getState();
      const active = s.listings.filter(l => l.status === 'active');
      if (!user) return active.slice(0, 4);

      const searches = (s.searchHistory && s.searchHistory[user.id]) || [];
      const userBookings = s.bookings.filter(b => b.renterId === user.id);
      const bookedCatIds = new Set(userBookings.map(b => {
        const l = s.listings.find(x => x.id === b.listingId);
        return l ? l.categoryId : '';
      }));

      return active
        .map(l => {
          let score = (l.rating || 4) * 2 + (l.featured ? 3 : 0);
          if (l.country === user.country) score += 5;
          if (l.state === user.state) score += 4;
          if (l.district === user.district) score += 6;
          if (user.preferredCategory && l.categoryId === user.preferredCategory) score += 8;
          if (bookedCatIds.has(l.categoryId)) score += 5;
          if (user.budgetMax && l.rates.day <= user.budgetMax) score += 4;
          if (searches.some(k => l.title.toLowerCase().includes(k.toLowerCase()))) score += 6;
          return { listing: l, score };
        })
        .sort((a, b) => b.score - a.score)
        .slice(0, 6)
        .map(x => x.listing);
    },

    create(ownerId, data) {
      const item = {
        id: RH.Store.uid('lst'),
        ownerId,
        title: data.title.trim(),
        categoryId: data.categoryId,
        subcategory: data.subcategory || '',
        brand: (data.brand || '').trim(),
        model: (data.model || '').trim(),
        description: data.description.trim(),
        features: data.features || [],
        images: data.images && data.images.length ? data.images : [this.getCategory(data.categoryId).image],
        rates: {
          hour: Number(data.rateHour || 0),
          day: Number(data.rateDay || 0),
          week: Number(data.rateWeek || 0),
          month: Number(data.rateMonth || 0)
        },
        deposit: Number(data.deposit || 0),
        deliveryFee: Number(data.deliveryFee || 0),
        deliveryAvailable: !!data.deliveryAvailable,
        quantity: Math.max(1, Number(data.quantity || 1)),
        country: data.country,
        state: data.state,
        district: data.district,
        address: (data.address || '').trim(),
        availableFrom: data.availableFrom || new Date().toISOString().slice(0, 10),
        availableTo: data.availableTo || '2027-12-31',
        blockedDates: data.blockedDates || [],
        terms: (data.terms || '').trim(),
        cancellationPolicy: (data.cancellationPolicy || 'Free cancellation 24 hours prior to rental start.').trim(),
        damagePolicy: (data.damagePolicy || 'Damages beyond normal wear may be deducted from the refundable security deposit.').trim(),
        status: 'active',
        featured: false,
        views: 1,
        rating: 5.0,
        reviewCount: 0,
        createdAt: new Date().toISOString().slice(0, 10)
      };
      RH.Store.update(s => s.listings.unshift(item));
      return item;
    },

    updateListing(id, updates) {
      RH.Store.update(s => {
        const l = s.listings.find(x => x.id === id);
        if (!l) return;
        Object.assign(l, updates);
      });
    },

    deleteListing(id) {
      RH.Store.update(s => {
        s.listings = s.listings.filter(x => x.id !== id);
      });
    },

    toggleWishlist(userId, listingId) {
      if (!userId) return { ok: false, reason: 'login_required' };
      let added = false;
      RH.Store.update(s => {
        if (!s.wishlists) s.wishlists = {};
        const arr = s.wishlists[userId] || [];
        if (arr.includes(listingId)) {
          s.wishlists[userId] = arr.filter(x => x !== listingId);
          added = false;
        } else {
          s.wishlists[userId] = [listingId, ...arr];
          added = true;
        }
      });
      return { ok: true, added };
    },

    getWishlist(userId) {
      if (!userId) return [];
      const s = RH.Store.getState();
      return (s.wishlists && s.wishlists[userId]) || [];
    },

    /**
     * Low-bandwidth client-side image compression via HTML5 Canvas.
     * Resizes uploaded photos to max 900px width & 0.78 JPEG quality.
     */
    compressImageFile(file, maxWidth = 900, quality = 0.78) {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = () => reject(new Error('Failed to read image file'));
        reader.onload = ev => {
          const img = new Image();
          img.onerror = () => resolve(ev.target.result);
          img.onload = () => {
            const scale = Math.min(1, maxWidth / img.width);
            const canvas = document.createElement('canvas');
            canvas.width = Math.round(img.width * scale);
            canvas.height = Math.round(img.height * scale);
            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            resolve(canvas.toDataURL('image/jpeg', quality));
          };
          img.src = ev.target.result;
        };
        reader.readAsDataURL(file);
      });
    }
  };
})(window.RentalHub = window.RentalHub || {});
