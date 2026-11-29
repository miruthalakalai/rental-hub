/* ==========================================================================
   Rental Hub – Renter Dashboard Controller (Marketplace + Booking Lifecycle)
   ========================================================================== */
(function (RH) {
  document.addEventListener('DOMContentLoaded', () => {
    const user = RH.Auth.requireRole('renter');
    if (!user) return;

    RH.I18n.renderSwitcher(document.getElementById('lang-switcher'));
    RH.I18n.applyPage();
    RH.UI.renderCompareDock();

    const sidebar = document.getElementById('dash-sidebar');
    document.getElementById('sidebar-toggle').onclick = () => sidebar.classList.toggle('open');

    let activeTab = (window.location.hash || '#home').replace('#', '');
    let exploreCriteria = {
      keyword: '', categoryId: '', country: '', state: '', district: '', area: '',
      maxPrice: '', minRating: '', startDate: '', endDate: '', verifiedOnly: false, sort: 'popular'
    };

    const navItems = [
      { id: 'home', icon: '🏠', label: 'Home' },
      { id: 'explore', icon: '🔍', label: 'Explore Rentals' },
      { id: 'categories', icon: '🗂️', label: 'Categories' },
      { id: 'bookings', icon: '📋', label: 'My Bookings' },
      { id: 'wishlist', icon: '❤️', label: 'Wishlist' },
      { id: 'messages', icon: '💬', label: 'Messages' },
      { id: 'payments', icon: '💳', label: 'Payments' },
      { id: 'reviews', icon: '⭐', label: 'Reviews' },
      { id: 'notifications', icon: '🔔', label: 'Notifications' },
      { id: 'profile', icon: '👤', label: 'Profile' },
      { id: 'settings', icon: '⚙️', label: 'Settings' },
      { id: 'logout', icon: '🚪', label: 'Logout' }
    ];

    function getFreshRenter() { return RH.Auth.getCurrentUser() || user; }

    function renderChip() {
      const u = getFreshRenter();
      document.getElementById('user-chip').innerHTML = `
        ${RH.UI.avatarHTML(u)}
        <div class="user-chip-info">
          <strong>${RH.UI.esc(u.fullName)}</strong>
          <span>Renter · ${RH.UI.esc(u.district || u.country)}</span>
        </div>`;
    }

    function renderSidebar() {
      const s = RH.Store.getState();
      const wishCount = RH.Listings.getWishlist(user.id).length;
      const unreadMsg = RH.Messaging.getUnreadCount(user.id);
      const unreadNtf = RH.Notifications.getUnreadCount(user.id);

      document.getElementById('renter-nav').innerHTML = navItems.map(it => {
        let pill = '';
        if (it.id === 'wishlist' && wishCount) pill = `<span class="nav-pill">${wishCount}</span>`;
        if (it.id === 'messages' && unreadMsg) pill = `<span class="nav-pill">${unreadMsg}</span>`;
        if (it.id === 'notifications' && unreadNtf) pill = `<span class="nav-pill">${unreadNtf}</span>`;
        return `
          <button type="button" class="dash-nav-item ${activeTab === it.id ? 'active' : ''}" data-tab="${it.id}">
            <span class="dash-nav-label"><span>${it.icon}</span><span>${it.label}</span></span>
            ${pill}
          </button>`;
      }).join('');

      document.querySelectorAll('#renter-nav [data-tab]').forEach(btn => {
        btn.onclick = () => {
          const tab = btn.dataset.tab;
          if (tab === 'logout') { RH.Auth.logout('renter-auth.html'); return; }
          activeTab = tab;
          window.location.hash = tab;
          sidebar.classList.remove('open');
          render();
        };
      });
    }

    function renderHome(container) {
      const s = RH.Store.getState();
      const myBookings = s.bookings.filter(b => b.renterId === user.id);
      const activeRentals = myBookings.filter(b => b.status === 'active');
      const upcoming = myBookings.filter(b => ['requested', 'approved', 'paid_confirmed'].includes(b.status));
      const completed = myBookings.filter(b => b.status === 'completed');
      const pendingPay = myBookings.filter(b => b.status === 'approved' && b.paymentStatus === 'pending');
      const wishIds = RH.Listings.getWishlist(user.id);
      const recs = RH.Listings.getRecommended(getFreshRenter()).slice(0, 3);
      const recentIds = (s.recentlyViewed && s.recentlyViewed[user.id]) || [];
      const recentItems = recentIds.map(id => RH.Listings.getById(id)).filter(Boolean).slice(0, 3);
      const reminders = RH.Notifications.getSmartReminders(user.id, 'renter');

      container.innerHTML = `
        <div class="kpi-grid">
          <div class="kpi-card"><div class="kpi-top"><span>Total Bookings</span><span class="kpi-icon">📋</span></div><div class="kpi-val">${myBookings.length}</div></div>
          <div class="kpi-card"><div class="kpi-top"><span>Active Rentals</span><span class="kpi-icon">🔄</span></div><div class="kpi-val">${activeRentals.length}</div></div>
          <div class="kpi-card"><div class="kpi-top"><span>Upcoming Bookings</span><span class="kpi-icon">📅</span></div><div class="kpi-val">${upcoming.length}</div></div>
          <div class="kpi-card"><div class="kpi-top"><span>Completed Rentals</span><span class="kpi-icon">✅</span></div><div class="kpi-val">${completed.length}</div></div>
          <div class="kpi-card"><div class="kpi-top"><span>Pending Payments</span><span class="kpi-icon">💳</span></div><div class="kpi-val">${pendingPay.length}</div></div>
          <div class="kpi-card"><div class="kpi-top"><span>Wishlist Items</span><span class="kpi-icon">❤️</span></div><div class="kpi-val">${wishIds.length}</div></div>
        </div>

        ${reminders.length ? `
          <div class="panel">
            <div class="panel-header"><h3>Rental Reminders &amp; Alerts</h3></div>
            ${reminders.map(r => `<div class="alert alert-${r.level === 'danger' ? 'error' : r.level === 'warn' ? 'warn' : 'info'}" style="margin-bottom:8px;"><strong>${RH.UI.esc(r.label)}:</strong> ${RH.UI.esc(r.text)}</div>`).join('')}
          </div>` : ''}

        <div class="panel">
          <div class="panel-header">
            <h3>Smart Recommended Rentals</h3>
            <button class="btn btn-primary btn-sm" id="btn-go-explore">Explore All Rentals →</button>
          </div>
          <div class="listings-grid" id="rec-grid">${recs.map(l => RH.UI.renderRentalCard(l)).join('')}</div>
        </div>

        ${recentItems.length ? `
          <div class="panel">
            <div class="panel-header"><h3>Recently Viewed Items</h3></div>
            <div class="listings-grid" id="recent-view-grid">${recentItems.map(l => RH.UI.renderRentalCard(l)).join('')}</div>
          </div>` : ''}`;

      RH.UI.bindCardActions(container);
      document.getElementById('btn-go-explore').onclick = () => { activeTab = 'explore'; render(); };
    }

    function renderExplore(container) {
      const cats = RH.Store.getCategories().filter(c => c.active !== false);
      container.innerHTML = `
        <div class="filter-bar">
          <div class="field-group"><label>Search</label><input id="ex-kw" class="input" value="${RH.UI.esc(exploreCriteria.keyword)}" placeholder="Item, brand, area..."></div>
          <div class="field-group"><label>Category</label><select id="ex-cat" class="select"><option value="">All Categories</option>${cats.map(c => `<option value="${c.id}" ${c.id === exploreCriteria.categoryId ? 'selected' : ''}>${RH.UI.esc(c.icon || '')} ${RH.UI.esc(c.name)}</option>`).join('')}</select></div>
          <div class="field-group"><label>Country</label><select id="ex-country" class="select"></select></div>
          <div class="field-group"><label>State</label><select id="ex-state" class="select"></select></div>
          <div class="field-group"><label>District</label><select id="ex-district" class="select"></select></div>
          <div class="field-group"><label>Area</label><select id="ex-area" class="select"></select></div>
          <div class="field-group"><label>Max Day Price</label><input id="ex-maxp" type="number" class="input" value="${RH.UI.esc(exploreCriteria.maxPrice)}" placeholder="Any"></div>
          <div class="field-group"><label>Min Rating</label><select id="ex-rating" class="select"><option value="">Any Rating</option><option value="4.5" ${exploreCriteria.minRating === '4.5' ? 'selected' : ''}>4.5★ &amp; up</option><option value="4" ${exploreCriteria.minRating === '4' ? 'selected' : ''}>4.0★ &amp; up</option></select></div>
          <div class="field-group"><label>Available From</label><input id="ex-start" type="date" class="input" value="${exploreCriteria.startDate}"></div>
          <div class="field-group"><label>Available To</label><input id="ex-end" type="date" class="input" value="${exploreCriteria.endDate}"></div>
          <div class="field-group"><label>Sort By</label><select id="ex-sort" class="select"><option value="popular">Popularity</option><option value="price_asc">Price: Low to High</option><option value="price_desc">Price: High to Low</option><option value="rating">Rating</option><option value="newest">Latest</option></select></div>
          <div style="display:flex;flex-direction:column;gap:8px;">
            <label style="font-size:0.84rem;display:flex;align-items:center;gap:6px;"><input type="checkbox" id="ex-verif" ${exploreCriteria.verifiedOnly ? 'checked' : ''}> Verified Owner</label>
            <div style="display:flex;gap:6px;">
              <button type="button" class="btn btn-primary btn-sm" id="ex-apply">Apply</button>
              <button type="button" class="btn btn-outline btn-sm" id="ex-reset">Reset</button>
            </div>
          </div>
        </div>
        <div id="ex-results-grid" class="listings-grid"></div>`;

      RH.Location.bindCascade({
        countryEl: document.getElementById('ex-country'),
        stateEl: document.getElementById('ex-state'),
        districtEl: document.getElementById('ex-district'),
        areaEl: document.getElementById('ex-area'),
        initial: { country: exploreCriteria.country, state: exploreCriteria.state, district: exploreCriteria.district, area: exploreCriteria.area },
        anyLabel: 'All'
      });

      const run = () => {
        exploreCriteria = {
          keyword: document.getElementById('ex-kw').value,
          categoryId: document.getElementById('ex-cat').value,
          country: document.getElementById('ex-country').value,
          state: document.getElementById('ex-state').value,
          district: document.getElementById('ex-district').value,
          area: document.getElementById('ex-area').value,
          maxPrice: document.getElementById('ex-maxp').value,
          minRating: document.getElementById('ex-rating').value,
          startDate: document.getElementById('ex-start').value,
          endDate: document.getElementById('ex-end').value,
          verifiedOnly: document.getElementById('ex-verif').checked,
          sort: document.getElementById('ex-sort').value
        };
        if (exploreCriteria.keyword) RH.Listings.recordSearch(user.id, exploreCriteria.keyword);
        let list = RH.Listings.filter(exploreCriteria);
        if (exploreCriteria.area) {
          list = list.filter(l => (l.address || '').toLowerCase().includes(exploreCriteria.area.toLowerCase()));
        }
        const grid = document.getElementById('ex-results-grid');
        grid.innerHTML = list.length
          ? list.map(l => RH.UI.renderRentalCard(l)).join('')
          : '<div class="card" style="grid-column:1/-1;text-align:center;">No rentals matched your filters.</div>';
        RH.UI.bindCardActions(grid);
      };

      document.getElementById('ex-apply').onclick = run;
      document.getElementById('ex-sort').onchange = run;
      document.getElementById('ex-reset').onclick = () => {
        exploreCriteria = { keyword: '', categoryId: '', country: '', state: '', district: '', area: '', maxPrice: '', minRating: '', startDate: '', endDate: '', verifiedOnly: false, sort: 'popular' };
        renderExplore(container);
      };
      run();
    }

    function renderCategories(container) {
      const cats = RH.Store.getCategories().filter(c => c.active !== false);
      const activeListings = RH.Listings.getAll(false);
      container.innerHTML = `
        <div class="panel">
          <div class="panel-header"><h2>All 13 Rental Categories</h2></div>
          <div class="category-grid">
            ${cats.map(c => {
              const cnt = activeListings.filter(l => l.categoryId === c.id).length;
              return `
                <div class="category-card" data-pick-cat="${c.id}">
                  <div class="cat-thumb"><img src="${RH.UI.esc(c.image)}" alt="${RH.UI.esc(c.name)}" onerror="this.src='assets/images/placeholder.svg'"></div>
                  <div class="cat-body"><h3>${RH.UI.esc(c.icon || '')} ${RH.UI.esc(c.name)}</h3><span>${cnt} available</span></div>
                </div>`;
            }).join('')}
          </div>
        </div>`;
      container.querySelectorAll('[data-pick-cat]').forEach(el => {
        el.onclick = () => {
          exploreCriteria.categoryId = el.dataset.pickCat;
          activeTab = 'explore';
          render();
        };
      });
    }

    function renderBookings(container) {
      const s = RH.Store.getState();
      const myBookings = s.bookings.filter(b => b.renterId === user.id);
      const stages = [
        { k: 'requested', label: 'Request' },
        { k: 'approved', label: 'Approved' },
        { k: 'paid_confirmed', label: 'Confirmed' },
        { k: 'active', label: 'Active' },
        { k: 'returned', label: 'Returned' },
        { k: 'completed', label: 'Completed' }
      ];
      const rank = { requested: 0, approved: 1, paid_confirmed: 2, active: 3, returned: 4, inspected: 4, deposit_refunded: 5, completed: 5 };

      container.innerHTML = `
        <div class="panel">
          <div class="panel-header"><h2>My Bookings (${myBookings.length})</h2></div>
          ${myBookings.length ? myBookings.map(b => {
            const lst = RH.Listings.getById(b.listingId);
            const owner = s.users.find(u => u.id === b.ownerId);
            const curRank = rank[b.status] ?? -1;
            return `
              <div class="card" style="margin-bottom:14px;">
                <div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:12px;">
                  <div>
                    <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                      <strong style="font-size:1.05rem;color:var(--navy-900);">${RH.UI.esc(lst ? lst.title : b.listingId)}</strong>
                      ${RH.UI.statusBadge(b.status)}
                    </div>
                    <div style="font-size:0.86rem;color:var(--text-secondary);margin-top:4px;">
                      📅 ${b.startDate} (${b.startTime}) → ${b.endDate} (${b.endTime}) · Qty ${b.quantity} · ${RH.UI.esc(b.fulfillment)} · Owner: ${RH.UI.esc(owner ? owner.fullName : '')}
                    </div>
                    <div style="font-size:0.86rem;margin-top:4px;">
                      Rental: ${RH.Store.formatMoney(b.pricing.rentalCharge)} + Deposit: ${RH.Store.formatMoney(b.pricing.deposit)} + Fee/Tax: ${RH.Store.formatMoney(b.pricing.platformFee + b.pricing.tax)} = <strong>Total ${RH.Store.formatMoney(b.pricing.total)}</strong>
                    </div>
                  </div>
                  <div style="display:flex;gap:8px;flex-wrap:wrap;">
                    ${b.status === 'approved' && b.paymentStatus === 'pending' ? `<button class="btn btn-primary btn-sm" data-pay-bk="${b.id}">Pay Now (Demo)</button>` : ''}
                    ${['requested', 'approved'].includes(b.status) ? `<button class="btn btn-danger btn-sm" data-cancel-bk="${b.id}">Cancel Booking</button>` : ''}
                    ${b.status === 'completed' && !b.reviewSubmitted ? `<button class="btn btn-primary btn-sm" data-review-bk="${b.id}">Leave Review</button>` : ''}
                    <button class="btn btn-outline btn-sm" data-msg-owner="${b.id}">Message Owner</button>
                  </div>
                </div>
                ${curRank >= 0 ? `
                  <div class="lifecycle" style="margin-top:12px;">
                    ${stages.map((st, idx) => `<span class="lc-step ${idx < curRank ? 'done' : idx === curRank ? 'current' : ''}">${st.label}</span>`).join('')}
                  </div>` : ''}
              </div>`;
          }).join('') : '<p style="color:var(--text-muted);">You have no bookings yet. Explore rentals to create your first booking!</p>'}
        </div>`;

      container.querySelectorAll('[data-pay-bk]').forEach(btn => {
        btn.onclick = () => openDemoPayModal(btn.dataset.payBk);
      });
      container.querySelectorAll('[data-cancel-bk]').forEach(btn => {
        btn.onclick = () => {
          RH.Booking.transitionStatus(btn.dataset.cancelBk, 'cancelled', 'renter');
          RH.UI.toast('Booking cancelled per cancellation policy.');
          render();
        };
      });
      container.querySelectorAll('[data-review-bk]').forEach(btn => {
        btn.onclick = () => openReviewModal(btn.dataset.reviewBk);
      });
      container.querySelectorAll('[data-msg-owner]').forEach(btn => {
        btn.onclick = () => {
          const bk = RH.Store.getState().bookings.find(b => b.id === btn.dataset.msgOwner);
          if (!bk) return;
          RH.Messaging.sendMessage({
            senderId: user.id,
            receiverId: bk.ownerId,
            bookingId: bk.id,
            listingId: bk.listingId,
            text: `Hi! Checking in regarding booking ${bk.id} (${bk.startDate} to ${bk.endDate}).`
          });
          activeTab = 'messages';
          render();
        };
      });
    }

    function openDemoPayModal(bookingId) {
      const bk = RH.Store.getState().bookings.find(b => b.id === bookingId);
      if (!bk) return;
      RH.UI.openModal('Demo Payment Checkout', `
        <div class="alert alert-warn"><strong>DEMO PAYMENT ONLY:</strong> This simulates payment processing locally. No real money or card is charged.</div>
        <div class="price-breakdown" style="margin-bottom:16px;">
          <div class="price-row"><span>Rental Charges (${bk.pricing.durationLabel || bk.pricing.days + ' days'})</span><span>${RH.Store.formatMoney(bk.pricing.rentalCharge)}</span></div>
          <div class="price-row"><span>Refundable Security Deposit</span><span>${RH.Store.formatMoney(bk.pricing.deposit)}</span></div>
          <div class="price-row"><span>Delivery Charge</span><span>${RH.Store.formatMoney(bk.pricing.deliveryFee)}</span></div>
          <div class="price-row"><span>Platform Fee &amp; Taxes</span><span>${RH.Store.formatMoney(bk.pricing.platformFee + bk.pricing.tax)}</span></div>
          <div class="price-row total"><span>Final Payable (Demo)</span><span>${RH.Store.formatMoney(bk.pricing.total)}</span></div>
        </div>
        <form id="demo-pay-form" style="display:grid;gap:12px;">
          <div class="field-group">
            <label>Select Demo Method</label>
            <select id="dp-method" class="select">
              <option value="Card">Credit / Debit Card (Demo)</option>
              <option value="UPI">UPI Instant Pay (Demo)</option>
              <option value="NetBanking">NetBanking (Demo)</option>
              <option value="Wallet">Rental Hub Wallet (Demo)</option>
            </select>
          </div>
          <button type="submit" class="btn btn-primary">Confirm Demo Payment (${RH.Store.formatMoney(bk.pricing.total)})</button>
        </form>`);
      document.getElementById('demo-pay-form').onsubmit = e => {
        e.preventDefault();
        const res = RH.Payments.processDemoPayment(bookingId, document.getElementById('dp-method').value);
        RH.UI.closeModal();
        if (!res.ok) { RH.UI.toast(res.error, 'error'); return; }
        RH.UI.toast('Demo payment confirmed! Dates are now locked.', 'success');
        render();
      };
    }

    function openReviewModal(bookingId) {
      const bk = RH.Store.getState().bookings.find(b => b.id === bookingId);
      if (!bk) return;
      let imgs = [];
      RH.UI.openModal('Submit Verified Rental Review', `
        <form id="rev-form" style="display:grid;gap:12px;">
          <div class="form-grid-3">
            <div class="field-group"><label>Overall (1-5)</label><select id="rv-ov" class="select"><option>5</option><option>4</option><option>3</option><option>2</option><option>1</option></select></div>
            <div class="field-group"><label>Item Condition (1-5)</label><select id="rv-cond" class="select"><option>5</option><option>4</option><option>3</option><option>2</option><option>1</option></select></div>
            <div class="field-group"><label>Owner Experience (1-5)</label><select id="rv-exp" class="select"><option>5</option><option>4</option><option>3</option><option>2</option><option>1</option></select></div>
          </div>
          <div class="field-group"><label>Written Review *</label><textarea id="rv-txt" class="textarea" required placeholder="Share item quality, handover experience, and deposit refund speed..."></textarea></div>
          <div class="field-group"><label>Optional Photo</label><input id="rv-img" type="file" class="input" accept="image/*"></div>
          <button type="submit" class="btn btn-primary">Publish Verified Review</button>
        </form>`);
      document.getElementById('rv-img').onchange = async e => {
        if (e.target.files[0]) imgs = [await RH.Listings.compressImageFile(e.target.files[0], 700, 0.75)];
      };
      document.getElementById('rev-form').onsubmit = e => {
        e.preventDefault();
        const res = RH.Reviews.submitReview({
          bookingId: bk.id,
          listingId: bk.listingId,
          ownerId: bk.ownerId,
          renterId: user.id,
          overall: document.getElementById('rv-ov').value,
          condition: document.getElementById('rv-cond').value,
          experience: document.getElementById('rv-exp').value,
          comment: document.getElementById('rv-txt').value,
          images: imgs
        });
        if (!res.ok) { RH.UI.toast(res.error, 'error'); return; }
        RH.UI.closeModal();
        RH.UI.toast('Thank you! Your verified review is live.', 'success');
        render();
      };
    }

    function renderWishlist(container) {
      const ids = RH.Listings.getWishlist(user.id);
      const items = ids.map(id => RH.Listings.getById(id)).filter(Boolean);
      container.innerHTML = `
        <div class="panel">
          <div class="panel-header"><h2>My Wishlist (${items.length})</h2></div>
          ${items.length ? `<div class="listings-grid">${items.map(l => RH.UI.renderRentalCard(l)).join('')}</div>` : '<p style="color:var(--text-muted);">No favourite rentals saved yet.</p>'}
        </div>`;
      RH.UI.bindCardActions(container);
    }

    function renderMessages(container) {
      const s = RH.Store.getState();
      let activeThr = '';
      const draw = () => {
        const threads = RH.Messaging.getThreadsForUser(user.id);
        const selected = threads.find(t => t.threadId === activeThr) || threads[0];
        if (selected) RH.Messaging.markThreadRead(selected.threadId, user.id);

        container.innerHTML = `
          <div class="panel" style="padding:14px 18px;display:flex;justify-content:space-between;align-items:center;">
            <div><strong>Messages</strong> <span style="font-size:0.84rem;color:var(--text-muted);">Contact info masked until confirmed booking.</span></div>
            <button class="btn btn-outline btn-sm" id="btn-support">Contact Admin Support</button>
          </div>
          <div class="chat-layout">
            <div class="chat-list">
              ${threads.length ? threads.map(t => {
                const other = s.users.find(u => u.id === t.otherId);
                const last = t.messages[t.messages.length - 1];
                return `
                  <button class="chat-thread-item ${selected && selected.threadId === t.threadId ? 'active' : ''}" data-thr="${t.threadId}">
                    <div style="display:flex;justify-content:space-between;"><strong>${RH.UI.esc(other ? other.fullName : 'Host')}</strong>${t.unread ? `<span class="badge badge-teal">${t.unread}</span>` : ''}</div>
                    <span style="font-size:0.8rem;color:var(--text-muted);">${RH.UI.esc(last.text.slice(0, 48))}</span>
                  </button>`;
              }).join('') : '<div style="padding:20px;color:var(--text-muted);">No messages yet.</div>'}
            </div>
            <div class="chat-pane">
              <div class="chat-messages">
                ${selected ? selected.messages.map(m => `
                  <div class="msg-bubble ${m.senderId === user.id ? 'mine' : 'theirs'}">
                    <div>${RH.UI.esc(m.text)}</div>
                    <div style="font-size:0.7rem;opacity:0.7;margin-top:4px;">${m.timestamp.replace('T', ' ')}</div>
                  </div>`).join('') : '<p style="color:var(--text-muted);">Select a thread.</p>'}
              </div>
              ${selected ? `<form class="chat-compose" id="r-chat-form"><input id="r-chat-inp" class="input" placeholder="Write a message..." required><button class="btn btn-primary" type="submit">Send</button></form>` : ''}
            </div>
          </div>`;

        container.querySelectorAll('[data-thr]').forEach(b => { b.onclick = () => { activeThr = b.dataset.thr; draw(); renderSidebar(); }; });
        document.getElementById('btn-support').onclick = () => {
          RH.Messaging.contactSupport(user.id, 'Hi Support, I have a question about a rental booking.');
          activeThr = `thr-support-${user.id}`;
          draw();
        };
        const f = document.getElementById('r-chat-form');
        if (f && selected) {
          f.onsubmit = e => {
            e.preventDefault();
            RH.Messaging.sendMessage({ senderId: user.id, receiverId: selected.otherId, threadId: selected.threadId, listingId: selected.listingId, bookingId: selected.bookingId, text: document.getElementById('r-chat-inp').value });
            draw();
          };
        }
      };
      draw();
    }

    function renderPayments(container) {
      const txns = RH.Store.getState().transactions.filter(t => t.renterId === user.id);
      container.innerHTML = `
        <div class="alert alert-warn" style="margin:0;"><strong>Demo Payments:</strong> All payment receipts shown below are simulated locally.</div>
        <div class="panel">
          <div class="panel-header"><h2>My Payment History (${txns.length})</h2></div>
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>Txn ID</th><th>Date</th><th>Booking</th><th>Method</th><th>Amount</th><th>Status</th><th>Note</th></tr></thead>
              <tbody>
                ${txns.length ? txns.map(t => `
                  <tr><td><code>${RH.UI.esc(t.id)}</code></td><td>${t.date}</td><td><code>${RH.UI.esc(t.bookingId)}</code></td><td>${RH.UI.esc(t.method)}</td><td><strong>${RH.Store.formatMoney(t.amount)}</strong></td><td>${RH.UI.statusBadge(t.status)}</td><td>${RH.UI.esc(t.note)}</td></tr>`).join('') : '<tr><td colspan="7" style="text-align:center;color:var(--text-muted);">No transactions yet.</td></tr>'}
              </tbody>
            </table>
          </div>
        </div>`;
    }

    function renderReviews(container) {
      const revs = RH.Reviews.getForRenter(user.id);
      container.innerHTML = `
        <div class="panel">
          <div class="panel-header"><h2>Reviews You Submitted (${revs.length})</h2></div>
          ${revs.length ? revs.map(r => {
            const lst = RH.Listings.getById(r.listingId);
            return `<div style="padding:12px 0;border-bottom:1px solid var(--border-light);"><strong>${RH.UI.esc(lst ? lst.title : r.listingId)}</strong> · ⭐ ${r.overall}/5<p style="margin:4px 0 0;">${RH.UI.esc(r.comment)}</p></div>`;
          }).join('') : '<p style="color:var(--text-muted);">Complete a rental to submit your first verified review.</p>'}
        </div>`;
    }

    function renderNotifications(container) {
      const list = RH.Notifications.getForUser(user.id);
      container.innerHTML = `
        <div class="panel">
          <div class="panel-header"><h2>Notifications &amp; Rental Alerts</h2><button class="btn btn-outline btn-sm" id="r-mark-read">Mark All Read</button></div>
          ${list.length ? list.map(n => `
            <div style="padding:12px;border-radius:10px;margin-bottom:8px;background:${n.read ? 'var(--bg-subtle)' : 'var(--teal-50)'};border:1px solid var(--border-light);">
              <div style="display:flex;justify-content:space-between;"><strong>${RH.UI.esc(n.title)}</strong><span style="font-size:0.78rem;color:var(--text-muted);">${n.createdAt}</span></div>
              <p style="margin:4px 0 0;font-size:0.9rem;">${RH.UI.esc(n.body)}</p>
            </div>`).join('') : '<p style="color:var(--text-muted);">No notifications.</p>'}
        </div>`;
      document.getElementById('r-mark-read').onclick = () => { RH.Notifications.markAllRead(user.id); render(); };
    }

    function renderProfile(container) {
      const u = getFreshRenter();
      const cats = RH.Store.getCategories();
      let newPhoto = u.photo || '';
      container.innerHTML = `
        <div class="panel">
          <div class="panel-header"><h2>Edit Renter Profile &amp; Recommendation Preferences</h2></div>
          <form id="rp-form" style="display:grid;gap:12px;max-width:720px;">
            <div class="form-grid-2">
              <div class="field-group"><label>Full Name</label><input id="rp-name" class="input" value="${RH.UI.esc(u.fullName)}" required></div>
              <div class="field-group"><label>Mobile</label><input id="rp-mob" class="input" value="${RH.UI.esc(u.mobile)}" required></div>
            </div>
            <div class="form-grid-3">
              <div class="field-group"><label>Country</label><select id="rp-country" class="select"></select></div>
              <div class="field-group"><label>State</label><select id="rp-state" class="select"></select></div>
              <div class="field-group"><label>District</label><select id="rp-district" class="select"></select></div>
            </div>
            <div class="field-group"><label>Address</label><input id="rp-addr" class="input" value="${RH.UI.esc(u.address || '')}"></div>
            <div class="form-grid-2">
              <div class="field-group"><label>Preferred Category (for Smart Recommendations)</label><select id="rp-cat" class="select"><option value="">Any</option>${cats.map(c => `<option value="${c.id}" ${u.preferredCategory === c.id ? 'selected' : ''}>${RH.UI.esc(c.name)}</option>`).join('')}</select></div>
              <div class="field-group"><label>Daily Budget Max</label><input id="rp-budget" type="number" class="input" value="${u.budgetMax || 150}"></div>
            </div>
            <div class="field-group"><label>Profile Photo</label><input id="rp-photo" type="file" class="input" accept="image/*"></div>
            <button type="submit" class="btn btn-primary" style="width:fit-content;">Save Profile</button>
          </form>
        </div>`;

      RH.Location.bindCascade({
        countryEl: document.getElementById('rp-country'),
        stateEl: document.getElementById('rp-state'),
        districtEl: document.getElementById('rp-district'),
        initial: { country: u.country, state: u.state, district: u.district },
        anyLabel: 'Select'
      });
      document.getElementById('rp-photo').onchange = async e => {
        if (e.target.files[0]) newPhoto = await RH.Listings.compressImageFile(e.target.files[0], 320, 0.78);
      };
      document.getElementById('rp-form').onsubmit = e => {
        e.preventDefault();
        RH.Auth.updateProfile(u.id, {
          fullName: document.getElementById('rp-name').value,
          mobile: document.getElementById('rp-mob').value,
          country: document.getElementById('rp-country').value,
          state: document.getElementById('rp-state').value,
          district: document.getElementById('rp-district').value,
          address: document.getElementById('rp-addr').value,
          photo: newPhoto
        });
        RH.Store.update(s => {
          const target = s.users.find(x => x.id === u.id);
          if (target) {
            target.preferredCategory = document.getElementById('rp-cat').value;
            target.budgetMax = Number(document.getElementById('rp-budget').value || 0);
          }
        });
        RH.UI.toast('Renter profile saved!', 'success');
        renderChip();
      };
    }

    function renderSettings(container) {
      container.innerHTML = `
        <div class="panel">
          <div class="panel-header"><h2>Renter Preferences &amp; Complaints</h2></div>
          <p style="color:var(--text-secondary);">Need to file a complaint about a booking? Submit it directly to the Admin Console below.</p>
          <form id="cmp-form" style="display:grid;gap:10px;max-width:540px;">
            <div class="field-group"><label>Subject</label><input id="cmp-sub" class="input" required placeholder="e.g. Issue with equipment condition"></div>
            <div class="field-group"><label>Details</label><textarea id="cmp-desc" class="textarea" required></textarea></div>
            <button type="submit" class="btn btn-navy" style="width:fit-content;">Submit Complaint to Admin</button>
          </form>
        </div>`;
      document.getElementById('cmp-form').onsubmit = e => {
        e.preventDefault();
        RH.Store.update(s => {
          s.complaints.unshift({
            id: RH.Store.uid('cmp'),
            userId: user.id,
            bookingId: '',
            subject: document.getElementById('cmp-sub').value.trim(),
            description: document.getElementById('cmp-desc').value.trim(),
            status: 'open',
            resolution: '',
            createdAt: new Date().toISOString().slice(0, 10)
          });
        });
        RH.UI.toast('Complaint logged for Admin review.', 'success');
        e.target.reset();
      };
    }

    function render() {
      renderChip();
      renderSidebar();
      const item = navItems.find(n => n.id === activeTab) || navItems[0];
      document.getElementById('page-title').textContent = item.label;
      const c = document.getElementById('renter-content');
      if (activeTab === 'home') renderHome(c);
      else if (activeTab === 'explore') renderExplore(c);
      else if (activeTab === 'categories') renderCategories(c);
      else if (activeTab === 'bookings') renderBookings(c);
      else if (activeTab === 'wishlist') renderWishlist(c);
      else if (activeTab === 'messages') renderMessages(c);
      else if (activeTab === 'payments') renderPayments(c);
      else if (activeTab === 'reviews') renderReviews(c);
      else if (activeTab === 'notifications') renderNotifications(c);
      else if (activeTab === 'profile') renderProfile(c);
      else if (activeTab === 'settings') renderSettings(c);
    }

    window.addEventListener('rh:wishlistchange', () => { renderSidebar(); if (activeTab === 'wishlist') render(); });
    render();
  });
})(window.RentalHub = window.RentalHub || {});
