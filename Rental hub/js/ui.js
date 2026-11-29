/* ==========================================================================
   Rental Hub – Shared UI Helpers, Cards, Modals, Toasts & Price Comparison
   ========================================================================== */
(function (RH) {
  RH.COMPARE_KEY = 'rh_compare_ids_v1';

  RH.UI = {
    esc(str) {
      return String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    },

    toast(message, type = 'info') {
      let stack = document.getElementById('rh-toast-stack');
      if (!stack) {
        stack = document.createElement('div');
        stack.id = 'rh-toast-stack';
        stack.className = 'toast-stack';
        document.body.appendChild(stack);
      }
      const el = document.createElement('div');
      el.className = `toast toast-${type}`;
      el.textContent = message;
      stack.appendChild(el);
      setTimeout(() => {
        el.style.opacity = '0';
        setTimeout(() => el.remove(), 220);
      }, 3400);
    },

    avatarHTML(user) {
      if (!user) return '<div class="avatar">?</div>';
      if (user.photo) {
        return `<div class="avatar"><img src="${this.esc(user.photo)}" alt="${this.esc(user.fullName)}" onerror="this.parentElement.textContent='${this.esc((user.fullName || 'U')[0].toUpperCase())}'"></div>`;
      }
      const initials = (user.fullName || 'U').split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase();
      return `<div class="avatar">${this.esc(initials)}</div>`;
    },

    statusBadge(status) {
      const map = {
        requested: ['Pending', 'badge-amber'],
        approved: ['Accepted · Payment Pending', 'badge-blue'],
        paid_confirmed: ['Confirmed', 'badge-teal'],
        active: ['Active', 'badge-green'],
        returned: ['Returned', 'badge-navy'],
        inspected: ['Inspected', 'badge-teal'],
        deposit_refunded: ['Refunded', 'badge-green'],
        completed: ['Completed', 'badge-green'],
        rejected: ['Rejected', 'badge-rose'],
        cancelled: ['Cancelled', 'badge-rose'],
        paused: ['Paused', 'badge-amber'],
        suspended: ['Suspended', 'badge-rose'],
        pending: ['Pending', 'badge-amber']
      };
      const [label, cls] = map[status] || [status, 'badge-navy'];
      return `<span class="badge ${cls}">${this.esc(label)}</span>`;
    },

    getCompareIds() {
      try {
        return JSON.parse(sessionStorage.getItem(RH.COMPARE_KEY) || '[]');
      } catch { return []; }
    },

    toggleCompare(listingId) {
      let ids = this.getCompareIds();
      if (ids.includes(listingId)) {
        ids = ids.filter(id => id !== listingId);
        this.toast('Removed from comparison.');
      } else {
        if (ids.length >= 4) {
          this.toast('Compare up to 4 items at once.', 'error');
          return ids;
        }
        ids.push(listingId);
        this.toast('Added to Smart Price Comparison.', 'success');
      }
      sessionStorage.setItem(RH.COMPARE_KEY, JSON.stringify(ids));
      this.renderCompareDock();
      return ids;
    },

    renderCompareDock() {
      let dock = document.getElementById('rh-compare-dock');
      const ids = this.getCompareIds();
      if (!dock) {
        dock = document.createElement('div');
        dock.id = 'rh-compare-dock';
        dock.className = 'compare-dock';
        document.body.appendChild(dock);
      }
      if (!ids.length) {
        dock.classList.remove('open');
        return;
      }
      dock.classList.add('open');
      dock.innerHTML = `
        <span><strong>${ids.length}</strong> selected to compare</span>
        <button class="btn btn-primary btn-sm" id="rh-open-compare-btn">Compare Now</button>
        <button class="btn btn-ghost btn-sm" style="color:#CBD5E1;" id="rh-clear-compare-btn">Clear</button>
      `;
      document.getElementById('rh-open-compare-btn').onclick = () => this.openCompareModal();
      document.getElementById('rh-clear-compare-btn').onclick = () => {
        sessionStorage.removeItem(RH.COMPARE_KEY);
        this.renderCompareDock();
        document.querySelectorAll('[data-compare-id]').forEach(b => b.classList.remove('active'));
      };
    },

    openCompareModal() {
      const ids = this.getCompareIds();
      const items = ids.map(id => RH.Listings.getById(id)).filter(Boolean);
      if (!items.length) return;
      const body = `
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Attribute</th>
                ${items.map(it => `<th>${this.esc(it.title)}</th>`).join('')}
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><strong>Image</strong></td>
                ${items.map(it => `<td><img src="${this.esc(it.images[0])}" alt="" style="width:120px;height:75px;object-fit:cover;border-radius:8px;" onerror="this.src='assets/images/placeholder.svg'"></td>`).join('')}
              </tr>
              <tr>
                <td><strong>Day Rate</strong></td>
                ${items.map(it => `<td><strong>${RH.Store.formatMoney(it.rates.day)}</strong> / day</td>`).join('')}
              </tr>
              <tr>
                <td><strong>Week / Month</strong></td>
                ${items.map(it => `<td>${RH.Store.formatMoney(it.rates.week)}/wk · ${RH.Store.formatMoney(it.rates.month)}/mo</td>`).join('')}
              </tr>
              <tr>
                <td><strong>Deposit</strong></td>
                ${items.map(it => `<td>${RH.Store.formatMoney(it.deposit)}</td>`).join('')}
              </tr>
              <tr>
                <td><strong>Location</strong></td>
                ${items.map(it => `<td>${this.esc(RH.Location.formatPlace(it))}</td>`).join('')}
              </tr>
              <tr>
                <td><strong>Rating</strong></td>
                ${items.map(it => `<td>⭐ ${Number(it.rating || 0).toFixed(1)} (${it.reviewCount || 0})</td>`).join('')}
              </tr>
              <tr>
                <td><strong>Delivery</strong></td>
                ${items.map(it => `<td>${it.deliveryAvailable ? `Yes (${RH.Store.formatMoney(it.deliveryFee)})` : 'Pickup only'}</td>`).join('')}
              </tr>
              <tr>
                <td><strong>Key Features</strong></td>
                ${items.map(it => `<td>${(it.features || []).slice(0, 3).map(f => `<span class="badge badge-navy" style="margin:2px;">${this.esc(f)}</span>`).join('')}</td>`).join('')}
              </tr>
              <tr>
                <td><strong>Action</strong></td>
                ${items.map(it => `<td><a class="btn btn-primary btn-sm" href="rental-details.html?id=${encodeURIComponent(it.id)}">View & Book</a></td>`).join('')}
              </tr>
            </tbody>
          </table>
        </div>`;
      this.openModal('Smart Price & Feature Comparison', body, 'modal-lg');
    },

    renderRentalCard(listing, options = {}) {
      const cat = RH.Listings.getCategory(listing.categoryId);
      const owner = RH.Listings.getOwner(listing.ownerId);
      const verified = owner && owner.verification && owner.verification.badge;
      const user = RH.Auth.getCurrentUser();
      const wishlist = user ? RH.Listings.getWishlist(user.id) : [];
      const inWish = wishlist.includes(listing.id);
      const inCmp = this.getCompareIds().includes(listing.id);
      const img = (listing.images && listing.images[0]) || cat.image || 'assets/images/placeholder.svg';

      return `
        <article class="rental-card">
          <div class="rental-card-media">
            <img src="${this.esc(img)}" alt="${this.esc(listing.title)}" loading="lazy" onerror="this.src='assets/images/placeholder.svg'">
            <div class="rental-card-top-badges">
              <span class="badge badge-teal">${this.esc(cat.icon || '')} ${this.esc(cat.short || cat.name)}</span>
              <div style="display:flex;gap:6px;">
                <button type="button" class="icon-circle-btn ${inCmp ? 'active' : ''}" data-compare-id="${this.esc(listing.id)}" title="Compare Price" aria-label="Compare">⚖</button>
                <button type="button" class="icon-circle-btn ${inWish ? 'active' : ''}" data-wish-id="${this.esc(listing.id)}" title="Save to Wishlist" aria-label="Wishlist">${inWish ? '♥' : '♡'}</button>
              </div>
            </div>
          </div>
          <div class="rental-card-body">
            <div class="rental-card-meta">
              <span>${listing.quantity > 0 ? '● Available' : 'Unavailable'}</span>
              <span>⭐ ${Number(listing.rating || 5).toFixed(1)} (${listing.reviewCount || 0})</span>
            </div>
            <h3 class="rental-card-title">${this.esc(listing.title)}</h3>
            <div class="rental-card-location">📍 ${this.esc([listing.district, listing.state, listing.country].filter(Boolean).join(', '))}</div>
            <div class="rental-card-owner">
              <span>${this.esc(owner ? owner.fullName : 'Verified Host')}</span>
              ${verified ? '<span class="badge badge-blue">✓ Verified (Demo)</span>' : '<span class="badge badge-navy">Standard</span>'}
            </div>
            <div class="rental-card-price-row">
              <div class="rental-price">${RH.Store.formatMoney(listing.rates.day)} <span>/ day</span></div>
              <span style="font-size:0.78rem;color:var(--text-muted);">Deposit ${RH.Store.formatMoney(listing.deposit)}</span>
            </div>
            <div class="rental-card-actions">
              <a href="rental-details.html?id=${encodeURIComponent(listing.id)}" class="btn btn-outline btn-sm" data-i18n="lbl_view_details">View Details</a>
              <a href="rental-details.html?id=${encodeURIComponent(listing.id)}#book" class="btn btn-primary btn-sm" data-i18n="lbl_book_now">Book Now</a>
            </div>
          </div>
        </article>`;
    },

    bindCardActions(root = document) {
      root.querySelectorAll('[data-wish-id]').forEach(btn => {
        btn.addEventListener('click', () => {
          const user = RH.Auth.getCurrentUser();
          if (!user) {
            this.toast('Please log in as a Renter to save items to your Wishlist.', 'error');
            setTimeout(() => { window.location.href = 'renter-auth.html'; }, 900);
            return;
          }
          const res = RH.Listings.toggleWishlist(user.id, btn.dataset.wishId);
          btn.classList.toggle('active', res.added);
          btn.textContent = res.added ? '♥' : '♡';
          this.toast(res.added ? 'Saved to Wishlist!' : 'Removed from Wishlist.', res.added ? 'success' : 'info');
          window.dispatchEvent(new CustomEvent('rh:wishlistchange'));
        });
      });

      root.querySelectorAll('[data-compare-id]').forEach(btn => {
        btn.addEventListener('click', () => {
          const ids = this.toggleCompare(btn.dataset.compareId);
          btn.classList.toggle('active', ids.includes(btn.dataset.compareId));
        });
      });
    },

    openModal(title, htmlBody, sizeClass = '', footerHtml = '') {
      let backdrop = document.getElementById('rh-global-modal');
      if (!backdrop) {
        backdrop = document.createElement('div');
        backdrop.id = 'rh-global-modal';
        backdrop.className = 'modal-backdrop';
        document.body.appendChild(backdrop);
      }
      backdrop.innerHTML = `
        <div class="modal ${sizeClass}" role="dialog" aria-modal="true">
          <div class="modal-header">
            <h3>${this.esc(title)}</h3>
            <button type="button" class="btn btn-ghost btn-sm" id="rh-modal-close" aria-label="Close">✕</button>
          </div>
          <div class="modal-body">${htmlBody}</div>
          ${footerHtml ? `<div class="modal-footer">${footerHtml}</div>` : ''}
        </div>`;
      backdrop.classList.add('open');
      const close = () => backdrop.classList.remove('open');
      document.getElementById('rh-modal-close').onclick = close;
      backdrop.onclick = e => { if (e.target === backdrop) close(); };
      return backdrop;
    },

    closeModal() {
      const backdrop = document.getElementById('rh-global-modal');
      if (backdrop) backdrop.classList.remove('open');
    },

    openInfoModal(topic) {
      const docs = {
        help: {
          title: 'Help & Rental Guide',
          body: `<p><strong>How booking works:</strong> Search items → Pick dates & verify availability → Submit Booking Request → Owner approves → Complete Demo Payment → Pick up or receive delivery → Return & Deposit Refund → Rate & Review.</p>
                 <p><strong>Need assistance?</strong> Contact support via your dashboard Messages tab or email <code>support@rentalhub.demo</code>.</p>`
        },
        contact: {
          title: 'Contact Rental Hub',
          body: `<p><strong>Demo Support Desk:</strong> <code>support@rentalhub.demo</code></p>
                 <p><strong>Global Hubs:</strong> Chennai · Bengaluru · San Francisco · London · Sydney</p>
                 <p>Note: Live SMS, WhatsApp, and payment gateways are stubbed in <code>js/firebase-ready.js</code> for demo purposes.</p>`
        },
        about: {
          title: 'About Rental Hub',
          body: `<p><strong>Rent Anything, Anytime.</strong> Rental Hub connects asset owners with renters looking for affordable access to homes, vehicles, equipment, cameras, tools, and event gear.</p>
                 <p>Rent Smart. Save More. Earn More.</p>`
        },
        terms: {
          title: 'Terms & Rental Protection',
          body: `<p><strong>Security Deposits:</strong> Held during active rentals and refunded after owner return inspection.</p>
                 <p><strong>Cancellation Policy:</strong> Free cancellation windows apply as stated on each listing.</p>
                 <p><strong>Demo Notice:</strong> All demo payments, analytics, and verification badges in this preview are simulated locally in your browser.</p>`
        }
      };
      const doc = docs[topic] || docs.help;
      this.openModal(doc.title, doc.body);
    }
  };
})(window.RentalHub = window.RentalHub || {});
