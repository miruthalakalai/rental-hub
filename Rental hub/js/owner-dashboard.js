/* ==========================================================================
   Rental Hub – Owner Dashboard Controller (14 Tabs + 7-Step Listing Wizard)
   ========================================================================== */
(function (RH) {
  document.addEventListener('DOMContentLoaded', () => {
    const user = RH.Auth.requireRole('owner');
    if (!user) return;

    RH.I18n.renderSwitcher(document.getElementById('lang-switcher'));
    RH.I18n.applyPage();

    const sidebar = document.getElementById('dash-sidebar');
    document.getElementById('sidebar-toggle').onclick = () => sidebar.classList.toggle('open');

    let activeTab = (window.location.hash || '#overview').replace('#', '');
    let calMonth = new Date(2026, 11, 1); // Dec 2026 default so demo bookings show cleanly
    let calListingId = '';
    let wizardStep = 1;
    let wizardDraft = {
      title: '', categoryId: 'cat-houses', subcategory: '', brand: '', model: '', description: '',
      features: '', quantity: 1, images: [], rateHour: 10, rateDay: 50, rateWeek: 300, rateMonth: 1000,
      deposit: 150, deliveryAvailable: true, deliveryFee: 15,
      country: user.country || 'India', state: user.state || '', district: user.district || '', area: '', address: user.address || '',
      availableFrom: '2026-11-29', availableTo: '2027-06-30',
      terms: 'Valid ID required. Return in clean condition.',
      cancellationPolicy: 'Free cancellation 24h before start.',
      damagePolicy: 'Damages beyond normal wear deducted from refundable deposit.'
    };

    const navItems = [
      { id: 'overview', icon: '📊', label: 'Overview' },
      { id: 'listings', icon: '📦', label: 'My Listings' },
      { id: 'add', icon: '➕', label: 'Add New Rental' },
      { id: 'requests', icon: '📥', label: 'Booking Requests' },
      { id: 'active', icon: '🔄', label: 'Active Rentals' },
      { id: 'calendar', icon: '📅', label: 'Rental Calendar' },
      { id: 'earnings', icon: '💰', label: 'Earnings' },
      { id: 'payments', icon: '💳', label: 'Payments' },
      { id: 'messages', icon: '💬', label: 'Messages' },
      { id: 'reviews', icon: '⭐', label: 'Reviews' },
      { id: 'notifications', icon: '🔔', label: 'Notifications' },
      { id: 'profile', icon: '👤', label: 'Profile' },
      { id: 'settings', icon: '⚙️', label: 'Settings' },
      { id: 'logout', icon: '🚪', label: 'Logout' }
    ];

    function getFreshOwner() {
      return RH.Auth.getCurrentUser() || user;
    }

    function renderHeaderChip() {
      const u = getFreshOwner();
      document.getElementById('user-chip').innerHTML = `
        ${RH.UI.avatarHTML(u)}
        <div class="user-chip-info">
          <strong>${RH.UI.esc(u.fullName)}</strong>
          <span>${u.verification?.badge ? '✓ Verified Owner (Demo)' : 'Owner Account'}</span>
        </div>`;
    }

    function renderSidebar() {
      const s = RH.Store.getState();
      const pendingReqCount = s.bookings.filter(b => b.ownerId === user.id && b.status === 'requested').length;
      const unreadMsg = RH.Messaging.getUnreadCount(user.id);
      const unreadNtf = RH.Notifications.getUnreadCount(user.id);

      document.getElementById('owner-nav').innerHTML = navItems.map(it => {
        let pill = '';
        if (it.id === 'requests' && pendingReqCount) pill = `<span class="nav-pill nav-pill-warn">${pendingReqCount}</span>`;
        if (it.id === 'messages' && unreadMsg) pill = `<span class="nav-pill">${unreadMsg}</span>`;
        if (it.id === 'notifications' && unreadNtf) pill = `<span class="nav-pill">${unreadNtf}</span>`;
        return `
          <button type="button" class="dash-nav-item ${activeTab === it.id ? 'active' : ''}" data-tab="${it.id}">
            <span class="dash-nav-label"><span>${it.icon}</span><span>${it.label}</span></span>
            ${pill}
          </button>`;
      }).join('');

      document.querySelectorAll('#owner-nav [data-tab]').forEach(btn => {
        btn.onclick = () => {
          const tab = btn.dataset.tab;
          if (tab === 'logout') { RH.Auth.logout('owner-auth.html'); return; }
          activeTab = tab;
          window.location.hash = tab;
          sidebar.classList.remove('open');
          render();
        };
      });
    }

    function renderOverview(container) {
      const s = RH.Store.getState();
      const myListings = RH.Listings.getByOwner(user.id);
      const myBookings = s.bookings.filter(b => b.ownerId === user.id);
      const activeRentals = myBookings.filter(b => ['paid_confirmed', 'active'].includes(b.status));
      const pendingReqs = myBookings.filter(b => b.status === 'requested');
      const completed = myBookings.filter(b => b.status === 'completed');
      const paySummary = RH.Payments.getOwnerSummary(user.id);
      const u = getFreshOwner();
      const reminders = RH.Notifications.getSmartReminders(user.id, 'owner');

      container.innerHTML = `
        <div class="alert alert-info" style="margin:0;">
          <strong>Sample &amp; Demo Analytics:</strong> Revenue figures and ratings reflect local demo transactions stored in your browser.
        </div>
        <div class="kpi-grid">
          <div class="kpi-card"><div class="kpi-top"><span>Total Listings</span><span class="kpi-icon">📦</span></div><div class="kpi-val">${myListings.length}</div><div class="kpi-sub">${myListings.filter(l => l.status === 'active').length} active</div></div>
          <div class="kpi-card"><div class="kpi-top"><span>Active Rentals</span><span class="kpi-icon">🔄</span></div><div class="kpi-val">${activeRentals.length}</div><div class="kpi-sub">Confirmed &amp; in progress</div></div>
          <div class="kpi-card"><div class="kpi-top"><span>Pending Requests</span><span class="kpi-icon">📥</span></div><div class="kpi-val">${pendingReqs.length}</div><div class="kpi-sub">Awaiting your approval</div></div>
          <div class="kpi-card"><div class="kpi-top"><span>Completed Bookings</span><span class="kpi-icon">✅</span></div><div class="kpi-val">${completed.length}</div><div class="kpi-sub">Successfully returned</div></div>
          <div class="kpi-card"><div class="kpi-top"><span>Total Earnings (Demo)</span><span class="kpi-icon">💰</span></div><div class="kpi-val">${RH.Store.formatMoney(paySummary.totalEarnings)}</div><div class="kpi-sub">Pending: ${RH.Store.formatMoney(paySummary.pendingAmount)}</div></div>
          <div class="kpi-card"><div class="kpi-top"><span>Average Rating</span><span class="kpi-icon">⭐</span></div><div class="kpi-val">${Number(u.rating || 4.9).toFixed(1)}</div><div class="kpi-sub">${u.totalReviews || 0} verified reviews</div></div>
        </div>

        <div class="panel-grid-2">
          <div class="panel">
            <div class="panel-header"><h3>Monthly Revenue (Demo Ledger)</h3><span class="badge badge-teal">Sample Trend</span></div>
            <div id="owner-rev-chart"></div>
          </div>
          <div class="panel">
            <div class="panel-header"><h3>Booking Analytics</h3></div>
            <div id="owner-status-chart"></div>
          </div>
        </div>

        <div class="panel-grid-2">
          <div class="panel">
            <div class="panel-header"><h3>Recent Booking Requests</h3><button class="btn btn-outline btn-sm" id="go-req-btn">View All</button></div>
            ${pendingReqs.length ? pendingReqs.slice(0, 4).map(b => {
              const lst = RH.Listings.getById(b.listingId);
              const renter = s.users.find(x => x.id === b.renterId);
              return `
                <div style="display:flex;justify-content:space-between;align-items:center;padding:10px 0;border-bottom:1px solid var(--border-light);gap:10px;">
                  <div>
                    <strong style="color:var(--navy-900);">${RH.UI.esc(lst ? lst.title : b.listingId)}</strong>
                    <div style="font-size:0.82rem;color:var(--text-muted);">${RH.UI.esc(renter ? renter.fullName : '')} · ${b.startDate} → ${b.endDate}</div>
                  </div>
                  <strong>${RH.Store.formatMoney(b.pricing.total)}</strong>
                </div>`;
            }).join('') : '<p style="color:var(--text-muted);">No pending booking requests right now.</p>'}
          </div>
          <div class="panel">
            <div class="panel-header"><h3>Upcoming Returns &amp; Reminders</h3></div>
            ${reminders.length ? reminders.map(r => `
              <div class="alert alert-${r.level === 'danger' ? 'error' : r.level === 'warn' ? 'warn' : 'info'}" style="margin-bottom:8px;">
                <strong>${RH.UI.esc(r.label)}:</strong> ${RH.UI.esc(r.text)}
              </div>`).join('') : '<p style="color:var(--text-muted);">No upcoming rental deadlines.</p>'}
          </div>
        </div>

        <div class="panel">
          <div class="panel-header"><h3>Most Viewed Listings</h3><button class="btn btn-primary btn-sm" id="go-add-btn">+ Add New Rental</button></div>
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>Listing</th><th>Day Rate</th><th>Views</th><th>Rating</th><th>Status</th></tr></thead>
              <tbody>
                ${[...myListings].sort((a, b) => (b.views || 0) - (a.views || 0)).slice(0, 5).map(l => `
                  <tr>
                    <td><strong>${RH.UI.esc(l.title)}</strong></td>
                    <td>${RH.Store.formatMoney(l.rates.day)}/day</td>
                    <td>${l.views || 0}</td>
                    <td>⭐ ${Number(l.rating || 5).toFixed(1)}</td>
                    <td>${RH.UI.statusBadge(l.status)}</td>
                  </tr>`).join('')}
              </tbody>
            </table>
          </div>
        </div>`;

      RH.Analytics.renderBarChart(document.getElementById('owner-rev-chart'), [
        { label: 'Jul', value: 420 },
        { label: 'Aug', value: 580 },
        { label: 'Sep', value: 510 },
        { label: 'Oct', value: 740 },
        { label: 'Nov', value: Math.max(320, Math.round(paySummary.totalEarnings)) },
        { label: 'Dec (Est)', value: Math.round(paySummary.pendingAmount + 380) }
      ], RH.Store.getCurrency());

      RH.Analytics.renderStatusBreakdown(document.getElementById('owner-status-chart'), [
        { label: 'Requested / Pending', count: pendingReqs.length, color: '#F59E0B' },
        { label: 'Confirmed / Active', count: activeRentals.length, color: '#0D9488' },
        { label: 'Completed', count: completed.length, color: '#059669' },
        { label: 'Rejected / Cancelled', count: myBookings.filter(b => ['rejected', 'cancelled'].includes(b.status)).length, color: '#E11D48' }
      ]);

      document.getElementById('go-req-btn').onclick = () => { activeTab = 'requests'; render(); };
      document.getElementById('go-add-btn').onclick = () => { activeTab = 'add'; render(); };
    }

    function renderListings(container) {
      const items = RH.Listings.getByOwner(user.id);
      container.innerHTML = `
        <div class="panel">
          <div class="panel-header">
            <h2>My Rental Listings (${items.length})</h2>
            <button type="button" class="btn btn-primary" id="btn-new-listing">+ Add New Rental</button>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>Item</th><th>Category</th><th>Rates (Hr/Day/Wk/Mo)</th><th>Deposit</th><th>Qty</th><th>Views</th><th>Status</th><th>Actions</th></tr></thead>
              <tbody>
                ${items.length ? items.map(l => {
                  const cat = RH.Listings.getCategory(l.categoryId);
                  return `
                    <tr>
                      <td>
                        <div style="display:flex;align-items:center;gap:10px;">
                          <img src="${RH.UI.esc(l.images[0])}" alt="" style="width:60px;height:40px;object-fit:cover;border-radius:6px;" onerror="this.src='assets/images/placeholder.svg'">
                          <div>
                            <strong>${RH.UI.esc(l.title)}</strong>
                            <div style="font-size:0.78rem;color:var(--text-muted);">${RH.UI.esc(l.district)}, ${RH.UI.esc(l.country)}</div>
                          </div>
                        </div>
                      </td>
                      <td>${RH.UI.esc(cat.icon || '')} ${RH.UI.esc(cat.name)}</td>
                      <td>${RH.Store.formatMoney(l.rates.hour)} / <strong>${RH.Store.formatMoney(l.rates.day)}</strong> / ${RH.Store.formatMoney(l.rates.week)} / ${RH.Store.formatMoney(l.rates.month)}</td>
                      <td>${RH.Store.formatMoney(l.deposit)}</td>
                      <td>${l.quantity}</td>
                      <td>${l.views || 0}</td>
                      <td>${RH.UI.statusBadge(l.status)}</td>
                      <td>
                        <div style="display:flex;gap:6px;flex-wrap:wrap;">
                          <button class="btn btn-outline btn-sm" data-edit-id="${l.id}">Edit</button>
                          <button class="btn btn-outline btn-sm" data-toggle-id="${l.id}">${l.status === 'active' ? 'Pause' : 'Activate'}</button>
                          <button class="btn btn-danger btn-sm" data-del-id="${l.id}">Delete</button>
                        </div>
                      </td>
                    </tr>`;
                }).join('') : '<tr><td colspan="8" style="text-align:center;color:var(--text-muted);">No listings yet. Click "+ Add New Rental" to publish your first asset!</td></tr>'}
              </tbody>
            </table>
          </div>
        </div>`;

      document.getElementById('btn-new-listing').onclick = () => { activeTab = 'add'; render(); };

      container.querySelectorAll('[data-toggle-id]').forEach(btn => {
        btn.onclick = () => {
          const l = RH.Listings.getById(btn.dataset.toggleId);
          const next = l.status === 'active' ? 'paused' : 'active';
          RH.Listings.updateListing(l.id, { status: next });
          RH.UI.toast(`Listing ${next === 'active' ? 'activated' : 'paused'}.`, 'success');
          render();
        };
      });

      container.querySelectorAll('[data-del-id]').forEach(btn => {
        btn.onclick = () => {
          RH.Listings.deleteListing(btn.dataset.delId);
          RH.UI.toast('Listing deleted.');
          render();
        };
      });

      container.querySelectorAll('[data-edit-id]').forEach(btn => {
        btn.onclick = () => openEditModal(RH.Listings.getById(btn.dataset.editId));
      });
    }

    function openEditModal(l) {
      if (!l) return;
      RH.UI.openModal('Edit Rental Listing', `
        <form id="edit-listing-form" style="display:grid;gap:12px;">
          <div class="field-group"><label>Title</label><input id="el-title" class="input" value="${RH.UI.esc(l.title)}" required></div>
          <div class="field-group"><label>Description</label><textarea id="el-desc" class="textarea" required>${RH.UI.esc(l.description)}</textarea></div>
          <div class="form-grid-2">
            <div class="field-group"><label>Day Rate</label><input id="el-day" type="number" class="input" value="${l.rates.day}" required></div>
            <div class="field-group"><label>Security Deposit</label><input id="el-dep" type="number" class="input" value="${l.deposit}" required></div>
          </div>
          <div class="form-grid-2">
            <div class="field-group"><label>Available Quantity</label><input id="el-qty" type="number" min="1" class="input" value="${l.quantity}" required></div>
            <div class="field-group"><label>Available Until</label><input id="el-to" type="date" class="input" value="${l.availableTo}" required></div>
          </div>
          <button type="submit" class="btn btn-primary">Save Changes</button>
        </form>`);
      document.getElementById('edit-listing-form').onsubmit = e => {
        e.preventDefault();
        RH.Listings.updateListing(l.id, {
          title: document.getElementById('el-title').value.trim(),
          description: document.getElementById('el-desc').value.trim(),
          rates: { ...l.rates, day: Number(document.getElementById('el-day').value) },
          deposit: Number(document.getElementById('el-dep').value),
          quantity: Math.max(1, Number(document.getElementById('el-qty').value)),
          availableTo: document.getElementById('el-to').value
        });
        RH.UI.closeModal();
        RH.UI.toast('Listing updated!', 'success');
        render();
      };
    }

    function renderAddWizard(container) {
      const cats = RH.Store.getCategories().filter(c => c.active !== false);
      const selectedCat = cats.find(c => c.id === wizardDraft.categoryId) || cats[0];
      const stepTitles = ['1. Basic Details', '2. Upload Images', '3. Pricing & Deposit', '4. Location', '5. Availability', '6. Rules & Terms', '7. Preview & Publish'];

      let stepBody = '';
      if (wizardStep === 1) {
        stepBody = `
          <div class="form-grid-2" style="margin-bottom:12px;">
            <div class="field-group"><label>Rental Item Title *</label><input id="w-title" class="input" value="${RH.UI.esc(wizardDraft.title)}" placeholder="e.g. Sony FX3 Cinema Camera Kit"></div>
            <div class="field-group"><label>Quantity Available *</label><input id="w-qty" type="number" min="1" class="input" value="${wizardDraft.quantity}"></div>
          </div>
          <div class="form-grid-2" style="margin-bottom:12px;">
            <div class="field-group">
              <label>Category *</label>
              <select id="w-cat" class="select">${cats.map(c => `<option value="${c.id}" ${c.id === wizardDraft.categoryId ? 'selected' : ''}>${RH.UI.esc(c.icon || '')} ${RH.UI.esc(c.name)}</option>`).join('')}</select>
            </div>
            <div class="field-group">
              <label>Subcategory</label>
              <select id="w-subcat" class="select">${(selectedCat.subcategories || []).map(sc => `<option value="${RH.UI.esc(sc)}" ${sc === wizardDraft.subcategory ? 'selected' : ''}>${RH.UI.esc(sc)}</option>`).join('')}</select>
            </div>
          </div>
          <div class="form-grid-2" style="margin-bottom:12px;">
            <div class="field-group"><label>Brand</label><input id="w-brand" class="input" value="${RH.UI.esc(wizardDraft.brand)}" placeholder="e.g. Sony / John Deere / Tesla"></div>
            <div class="field-group"><label>Model</label><input id="w-model" class="input" value="${RH.UI.esc(wizardDraft.model)}" placeholder="e.g. FX3 2026"></div>
          </div>
          <div class="field-group" style="margin-bottom:12px;">
            <label>Key Features (comma-separated)</label>
            <input id="w-features" class="input" value="${RH.UI.esc(wizardDraft.features)}" placeholder="4K 120fps, 2 Batteries, Hard Case">
          </div>
          <div class="field-group">
            <label>Description *</label>
            <textarea id="w-desc" class="textarea" placeholder="Describe condition, included accessories, and ideal usage...">${RH.UI.esc(wizardDraft.description)}</textarea>
          </div>`;
      } else if (wizardStep === 2) {
        const imgs = wizardDraft.images.length ? wizardDraft.images : [selectedCat.image];
        stepBody = `
          <div class="field-group" style="margin-bottom:14px;">
            <label>Upload Multiple Photos (Auto-compressed for low-bandwidth)</label>
            <input type="file" id="w-images-input" class="input" accept="image/*" multiple>
          </div>
          <div style="display:flex;gap:12px;flex-wrap:wrap;margin-bottom:14px;">
            ${imgs.map((src, idx) => `
              <div style="position:relative;width:150px;">
                <img src="${RH.UI.esc(src)}" alt="" style="width:150px;height:96px;object-fit:cover;border-radius:10px;border:1px solid var(--border-light);">
                ${wizardDraft.images.length ? `<button type="button" class="btn btn-danger btn-sm" data-rm-img="${idx}" style="position:absolute;top:4px;right:4px;padding:2px 6px;">✕</button>` : '<span class="badge badge-teal" style="margin-top:4px;">Category Default</span>'}
              </div>`).join('')}
          </div>`;
      } else if (wizardStep === 3) {
        stepBody = `
          <div class="form-grid-2" style="margin-bottom:12px;">
            <div class="field-group"><label>Price Per Hour</label><input id="w-hr" type="number" min="0" class="input" value="${wizardDraft.rateHour}"></div>
            <div class="field-group"><label>Price Per Day *</label><input id="w-day" type="number" min="1" class="input" value="${wizardDraft.rateDay}"></div>
            <div class="field-group"><label>Price Per Week</label><input id="w-wk" type="number" min="0" class="input" value="${wizardDraft.rateWeek}"></div>
            <div class="field-group"><label>Price Per Month</label><input id="w-mo" type="number" min="0" class="input" value="${wizardDraft.rateMonth}"></div>
          </div>
          <div class="form-grid-3">
            <div class="field-group"><label>Refundable Security Deposit *</label><input id="w-dep" type="number" min="0" class="input" value="${wizardDraft.deposit}"></div>
            <div class="field-group"><label>Delivery Available?</label><select id="w-deliv" class="select"><option value="yes" ${wizardDraft.deliveryAvailable ? 'selected' : ''}>Yes</option><option value="no" ${!wizardDraft.deliveryAvailable ? 'selected' : ''}>Pickup Only</option></select></div>
            <div class="field-group"><label>Delivery Charge</label><input id="w-dfee" type="number" min="0" class="input" value="${wizardDraft.deliveryFee}"></div>
          </div>`;
      } else if (wizardStep === 4) {
        stepBody = `
          <div class="form-grid-2" style="margin-bottom:12px;">
            <div class="field-group"><label>Country *</label><select id="w-country" class="select"></select></div>
            <div class="field-group"><label>State *</label><select id="w-state" class="select"></select></div>
            <div class="field-group"><label>District *</label><select id="w-district" class="select"></select></div>
            <div class="field-group"><label>Area</label><select id="w-area" class="select"></select></div>
          </div>
          <div class="field-group"><label>Pickup / Property Address *</label><input id="w-addr" class="input" value="${RH.UI.esc(wizardDraft.address)}"></div>`;
      } else if (wizardStep === 5) {
        stepBody = `
          <div class="form-grid-2">
            <div class="field-group"><label>Available From *</label><input id="w-from" type="date" class="input" value="${wizardDraft.availableFrom}"></div>
            <div class="field-group"><label>Available Until *</label><input id="w-to" type="date" class="input" value="${wizardDraft.availableTo}"></div>
          </div>
          <p style="font-size:0.86rem;color:var(--text-muted);margin-top:10px;">You can also block individual maintenance dates later in the Rental Calendar tab.</p>`;
      } else if (wizardStep === 6) {
        stepBody = `
          <div class="field-group" style="margin-bottom:12px;"><label>Rental Rules &amp; Conditions</label><textarea id="w-terms" class="textarea">${RH.UI.esc(wizardDraft.terms)}</textarea></div>
          <div class="field-group" style="margin-bottom:12px;"><label>Cancellation Policy</label><input id="w-cancel" class="input" value="${RH.UI.esc(wizardDraft.cancellationPolicy)}"></div>
          <div class="field-group"><label>Damage &amp; Deposit Policy</label><input id="w-damage" class="input" value="${RH.UI.esc(wizardDraft.damagePolicy)}"></div>`;
      } else {
        const previewImg = (wizardDraft.images[0]) || selectedCat.image;
        stepBody = `
          <div class="card" style="display:grid;grid-template-columns:240px 1fr;gap:18px;align-items:center;">
            <img src="${RH.UI.esc(previewImg)}" alt="" style="width:100%;aspect-ratio:16/10;object-fit:cover;border-radius:12px;">
            <div>
              <span class="badge badge-teal">${RH.UI.esc(selectedCat.icon || '')} ${RH.UI.esc(selectedCat.name)}</span>
              <h3 style="margin:8px 0 4px;color:var(--navy-900);">${RH.UI.esc(wizardDraft.title || 'Untitled Rental')}</h3>
              <p style="margin:0 0 8px;color:var(--text-secondary);font-size:0.9rem;">${RH.UI.esc(wizardDraft.description || 'No description entered yet.')}</p>
              <div style="font-size:0.9rem;"><strong>${RH.Store.formatMoney(wizardDraft.rateDay)}/day</strong> · Deposit ${RH.Store.formatMoney(wizardDraft.deposit)} · 📍 ${RH.UI.esc([wizardDraft.area, wizardDraft.district, wizardDraft.state, wizardDraft.country].filter(Boolean).join(', '))}</div>
            </div>
          </div>`;
      }

      container.innerHTML = `
        <div class="panel">
          <div class="panel-header"><h2>Add New Rental (7-Step Wizard)</h2></div>
          <div class="wizard-steps">
            ${stepTitles.map((t, idx) => `<button type="button" class="wizard-step ${wizardStep === idx + 1 ? 'active' : wizardStep > idx + 1 ? 'done' : ''}" data-step="${idx + 1}">${t}</button>`).join('')}
          </div>
          <div id="wizard-body">${stepBody}</div>
          <div style="display:flex;justify-content:space-between;margin-top:22px;padding-top:16px;border-top:1px solid var(--border-light);">
            <button type="button" class="btn btn-outline" id="wiz-prev" ${wizardStep === 1 ? 'disabled' : ''}>← Previous</button>
            ${wizardStep < 7
              ? '<button type="button" class="btn btn-primary" id="wiz-next">Next Step →</button>'
              : '<button type="button" class="btn btn-primary" id="wiz-publish">Publish Listing</button>'}
          </div>
        </div>`;

      const saveCurrentStep = () => {
        if (wizardStep === 1) {
          wizardDraft.title = document.getElementById('w-title').value;
          wizardDraft.quantity = Number(document.getElementById('w-qty').value || 1);
          wizardDraft.categoryId = document.getElementById('w-cat').value;
          wizardDraft.subcategory = document.getElementById('w-subcat').value;
          wizardDraft.brand = document.getElementById('w-brand').value;
          wizardDraft.model = document.getElementById('w-model').value;
          wizardDraft.features = document.getElementById('w-features').value;
          wizardDraft.description = document.getElementById('w-desc').value;
        } else if (wizardStep === 3) {
          wizardDraft.rateHour = Number(document.getElementById('w-hr').value || 0);
          wizardDraft.rateDay = Number(document.getElementById('w-day').value || 0);
          wizardDraft.rateWeek = Number(document.getElementById('w-wk').value || 0);
          wizardDraft.rateMonth = Number(document.getElementById('w-mo').value || 0);
          wizardDraft.deposit = Number(document.getElementById('w-dep').value || 0);
          wizardDraft.deliveryAvailable = document.getElementById('w-deliv').value === 'yes';
          wizardDraft.deliveryFee = Number(document.getElementById('w-dfee').value || 0);
        } else if (wizardStep === 4) {
          wizardDraft.country = document.getElementById('w-country').value;
          wizardDraft.state = document.getElementById('w-state').value;
          wizardDraft.district = document.getElementById('w-district').value;
          wizardDraft.area = document.getElementById('w-area').value;
          wizardDraft.address = document.getElementById('w-addr').value;
        } else if (wizardStep === 5) {
          wizardDraft.availableFrom = document.getElementById('w-from').value;
          wizardDraft.availableTo = document.getElementById('w-to').value;
        } else if (wizardStep === 6) {
          wizardDraft.terms = document.getElementById('w-terms').value;
          wizardDraft.cancellationPolicy = document.getElementById('w-cancel').value;
          wizardDraft.damagePolicy = document.getElementById('w-damage').value;
        }
      };

      if (wizardStep === 1) {
        document.getElementById('w-cat').onchange = e => {
          wizardDraft.categoryId = e.target.value;
          const c = cats.find(x => x.id === e.target.value) || cats[0];
          document.getElementById('w-subcat').innerHTML = (c.subcategories || []).map(sc => `<option value="${RH.UI.esc(sc)}">${RH.UI.esc(sc)}</option>`).join('');
        };
      }
      if (wizardStep === 2) {
        const inp = document.getElementById('w-images-input');
        inp.onchange = async e => {
          for (const f of Array.from(e.target.files).slice(0, 5)) {
            const url = await RH.Listings.compressImageFile(f, 900, 0.78);
            wizardDraft.images.push(url);
          }
          render();
        };
        container.querySelectorAll('[data-rm-img]').forEach(b => {
          b.onclick = () => { wizardDraft.images.splice(Number(b.dataset.rmImg), 1); render(); };
        });
      }
      if (wizardStep === 4) {
        RH.Location.bindCascade({
          countryEl: document.getElementById('w-country'),
          stateEl: document.getElementById('w-state'),
          districtEl: document.getElementById('w-district'),
          areaEl: document.getElementById('w-area'),
          initial: { country: wizardDraft.country, state: wizardDraft.state, district: wizardDraft.district, area: wizardDraft.area },
          anyLabel: 'Select'
        });
      }

      container.querySelectorAll('[data-step]').forEach(btn => {
        btn.onclick = () => { saveCurrentStep(); wizardStep = Number(btn.dataset.step); render(); };
      });
      document.getElementById('wiz-prev').onclick = () => { saveCurrentStep(); wizardStep = Math.max(1, wizardStep - 1); render(); };
      const nextBtn = document.getElementById('wiz-next');
      if (nextBtn) nextBtn.onclick = () => { saveCurrentStep(); wizardStep = Math.min(7, wizardStep + 1); render(); };

      const pubBtn = document.getElementById('wiz-publish');
      if (pubBtn) pubBtn.onclick = () => {
        if (!wizardDraft.title.trim() || !wizardDraft.description.trim() || wizardDraft.rateDay <= 0) {
          RH.UI.toast('Please complete Title, Description, and Day Rate before publishing.', 'error');
          return;
        }
        if (!wizardDraft.country || !wizardDraft.state || !wizardDraft.district) {
          RH.UI.toast('Please select Country, State, and District in Step 4.', 'error');
          return;
        }
        RH.Listings.create(user.id, {
          ...wizardDraft,
          address: [wizardDraft.area, wizardDraft.address].filter(Boolean).join(', '),
          features: wizardDraft.features.split(',').map(x => x.trim()).filter(Boolean)
        });
        RH.UI.toast('Rental listing published!', 'success');
        wizardStep = 1;
        wizardDraft.title = ''; wizardDraft.description = ''; wizardDraft.images = [];
        activeTab = 'listings';
        render();
      };
    }

    function renderBookingRequests(container) {
      const s = RH.Store.getState();
      const reqs = s.bookings.filter(b => b.ownerId === user.id && ['requested', 'approved', 'rejected', 'cancelled'].includes(b.status));
      container.innerHTML = `
        <div class="panel">
          <div class="panel-header"><h2>Booking Requests (${reqs.length})</h2></div>
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>Renter</th><th>Rental Item</th><th>Dates &amp; Qty</th><th>Total</th><th>Payment</th><th>Status</th><th>Actions</th></tr></thead>
              <tbody>
                ${reqs.length ? reqs.map(b => {
                  const renter = s.users.find(u => u.id === b.renterId);
                  const lst = RH.Listings.getById(b.listingId);
                  return `
                    <tr>
                      <td><strong>${RH.UI.esc(renter ? renter.fullName : 'Renter')}</strong><div style="font-size:0.78rem;color:var(--text-muted);">${RH.UI.esc(b.notes || '')}</div></td>
                      <td>${RH.UI.esc(lst ? lst.title : b.listingId)}</td>
                      <td>${b.startDate} → ${b.endDate}<div style="font-size:0.78rem;color:var(--text-muted);">Qty ${b.quantity} · ${RH.UI.esc(b.fulfillment)}</div></td>
                      <td><strong>${RH.Store.formatMoney(b.pricing.total)}</strong></td>
                      <td><span class="badge ${b.paymentStatus === 'paid' ? 'badge-green' : 'badge-amber'}">${RH.UI.esc(b.paymentStatus)}</span></td>
                      <td>${RH.UI.statusBadge(b.status)}</td>
                      <td>
                        <div style="display:flex;gap:6px;flex-wrap:wrap;">
                          ${b.status === 'requested' ? `
                            <button class="btn btn-primary btn-sm" data-bk-act="approved" data-bk-id="${b.id}">Accept</button>
                            <button class="btn btn-danger btn-sm" data-bk-act="rejected" data-bk-id="${b.id}">Reject</button>` : ''}
                          ${b.status === 'approved' ? `<button class="btn btn-danger btn-sm" data-bk-act="cancelled" data-bk-id="${b.id}">Cancel</button>` : ''}
                          <button class="btn btn-outline btn-sm" data-bk-msg="${b.id}">Message</button>
                        </div>
                      </td>
                    </tr>`;
                }).join('') : '<tr><td colspan="7" style="text-align:center;color:var(--text-muted);">No booking requests yet.</td></tr>'}
              </tbody>
            </table>
          </div>
        </div>`;

      container.querySelectorAll('[data-bk-act]').forEach(btn => {
        btn.onclick = () => {
          const res = RH.Booking.transitionStatus(btn.dataset.bkId, btn.dataset.bkAct, 'owner');
          if (!res.ok) { RH.UI.toast(res.error, 'error'); return; }
          RH.UI.toast(`Booking marked ${btn.dataset.bkAct}.`, 'success');
          render();
        };
      });

      container.querySelectorAll('[data-bk-msg]').forEach(btn => {
        btn.onclick = () => {
          const bk = RH.Store.getState().bookings.find(b => b.id === btn.dataset.bkMsg);
          if (!bk) return;
          RH.Messaging.sendMessage({
            senderId: user.id,
            receiverId: bk.renterId,
            bookingId: bk.id,
            listingId: bk.listingId,
            text: `Hello! Regarding your booking (${bk.startDate} to ${bk.endDate}), could you share any extra details needed for handover?`
          });
          activeTab = 'messages';
          render();
        };
      });
    }

    function renderActiveRentals(container) {
      const s = RH.Store.getState();
      const list = s.bookings.filter(b => b.ownerId === user.id && ['paid_confirmed', 'active', 'returned', 'inspected', 'completed'].includes(b.status));
      container.innerHTML = `
        <div class="panel">
          <div class="panel-header"><h2>Active &amp; Completed Rentals</h2></div>
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>Booking ID</th><th>Item &amp; Renter</th><th>Dates</th><th>Deposit</th><th>Status</th><th>Lifecycle Action</th></tr></thead>
              <tbody>
                ${list.length ? list.map(b => {
                  const lst = RH.Listings.getById(b.listingId);
                  const renter = s.users.find(u => u.id === b.renterId);
                  let actionBtn = '';
                  if (b.status === 'paid_confirmed') actionBtn = `<button class="btn btn-primary btn-sm" data-step-bk="${b.id}" data-next="active">Mark Rental Started</button>`;
                  else if (b.status === 'active') actionBtn = `<button class="btn btn-navy btn-sm" data-step-bk="${b.id}" data-next="returned">Mark Returned</button>`;
                  else if (b.status === 'returned') actionBtn = `<button class="btn btn-primary btn-sm" data-step-bk="${b.id}" data-next="deposit_refunded">Inspect &amp; Refund Deposit</button>`;
                  else actionBtn = '<span class="badge badge-green">Settled</span>';
                  return `
                    <tr>
                      <td><code>${RH.UI.esc(b.id)}</code></td>
                      <td><strong>${RH.UI.esc(lst ? lst.title : b.listingId)}</strong><div style="font-size:0.78rem;color:var(--text-muted);">${RH.UI.esc(renter ? renter.fullName : '')}</div></td>
                      <td>${b.startDate} → ${b.endDate}</td>
                      <td>${RH.Store.formatMoney(b.pricing.deposit)} (${RH.UI.esc(b.depositStatus)})</td>
                      <td>${RH.UI.statusBadge(b.status)}</td>
                      <td>${actionBtn}</td>
                    </tr>`;
                }).join('') : '<tr><td colspan="6" style="text-align:center;color:var(--text-muted);">No confirmed or active rentals yet.</td></tr>'}
              </tbody>
            </table>
          </div>
        </div>`;

      container.querySelectorAll('[data-step-bk]').forEach(btn => {
        btn.onclick = () => {
          const res = RH.Booking.transitionStatus(btn.dataset.stepBk, btn.dataset.next, 'owner');
          if (!res.ok) { RH.UI.toast(res.error, 'error'); return; }
          RH.UI.toast('Rental lifecycle updated!', 'success');
          render();
        };
      });
    }

    function renderCalendar(container) {
      const myListings = RH.Listings.getByOwner(user.id);
      if (!calListingId && myListings.length) calListingId = myListings[0].id;
      const listing = myListings.find(l => l.id === calListingId);
      const y = calMonth.getFullYear();
      const m = calMonth.getMonth();
      const firstDay = new Date(y, m, 1).getDay();
      const daysInMonth = new Date(y, m + 1, 0).getDate();
      const monthName = calMonth.toLocaleString('en-US', { month: 'long', year: 'numeric' });
      const bookedMap = listing ? RH.Booking.getBookedDateMap(listing.id) : new Map();
      const blocked = new Set(listing ? (listing.blockedDates || []) : []);
      const s = RH.Store.getState();
      const returnDates = new Set(
        s.bookings.filter(b => listing && b.listingId === listing.id && ['paid_confirmed', 'active'].includes(b.status)).map(b => b.endDate)
      );

      let cells = '';
      for (let i = 0; i < firstDay; i++) cells += '<div class="cal-day empty"></div>';
      for (let d = 1; d <= daysInMonth; d++) {
        const ds = `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
        const isBooked = (bookedMap.get(ds) || 0) >= (listing ? listing.quantity : 1);
        const isBlocked = blocked.has(ds);
        const isReturn = returnDates.has(ds);
        const cls = isBooked ? 'booked' : isBlocked ? 'blocked' : 'available';
        const label = isBooked ? 'Booked' : isBlocked ? 'Blocked' : 'Open';
        cells += `
          <div class="cal-day ${cls} ${isReturn ? 'return-due' : ''}" data-cal-day="${ds}" title="Click to toggle block/unblock">
            <strong>${d}</strong>
            <span style="font-size:0.7rem;">${isReturn ? 'Return Due' : label}</span>
          </div>`;
      }

      container.innerHTML = `
        <div class="panel">
          <div class="panel-header">
            <h2>Rental Availability Calendar</h2>
            <select id="cal-listing-select" class="select" style="max-width:320px;">
              ${myListings.map(l => `<option value="${l.id}" ${l.id === calListingId ? 'selected' : ''}>${RH.UI.esc(l.title)}</option>`).join('')}
            </select>
          </div>
          <p style="font-size:0.86rem;color:var(--text-muted);margin-top:0;">Click any open/blocked date to block or unblock maintenance days. Confirmed bookings automatically prevent double booking.</p>
          <div class="calendar-header">
            <button class="btn btn-outline btn-sm" id="cal-prev">← Prev</button>
            <strong style="color:var(--navy-900);">${monthName}</strong>
            <button class="btn btn-outline btn-sm" id="cal-next">Next →</button>
          </div>
          <div class="calendar-grid">
            ${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(w => `<div class="cal-weekday">${w}</div>`).join('')}
            ${cells}
          </div>
          <div class="cal-legend">
            <span><i class="cal-dot" style="background:#BBF7D0;"></i>Available</span>
            <span><i class="cal-dot" style="background:#93C5FD;"></i>Booked (Locked)</span>
            <span><i class="cal-dot" style="background:#FECDD3;"></i>Blocked by Owner</span>
            <span><i class="cal-dot" style="border:2px solid #F59E0B;"></i>Upcoming Return</span>
          </div>
        </div>`;

      document.getElementById('cal-listing-select').onchange = e => { calListingId = e.target.value; render(); };
      document.getElementById('cal-prev').onclick = () => { calMonth = new Date(y, m - 1, 1); render(); };
      document.getElementById('cal-next').onclick = () => { calMonth = new Date(y, m + 1, 1); render(); };

      container.querySelectorAll('[data-cal-day]').forEach(el => {
        el.onclick = () => {
          if (!listing) return;
          const ds = el.dataset.calDay;
          if ((bookedMap.get(ds) || 0) > 0) {
            RH.UI.toast('Cannot block a date that already has a confirmed booking.', 'error');
            return;
          }
          const cur = listing.blockedDates || [];
          const next = cur.includes(ds) ? cur.filter(x => x !== ds) : [...cur, ds];
          RH.Listings.updateListing(listing.id, { blockedDates: next });
          RH.UI.toast(cur.includes(ds) ? `Unblocked ${ds}` : `Blocked ${ds}`, 'success');
          render();
        };
      });
    }

    function renderEarningsPayments(container, mode) {
      const sum = RH.Payments.getOwnerSummary(user.id);
      container.innerHTML = `
        <div class="alert alert-warn" style="margin:0;">
          <strong>Demo Ledger:</strong> All payouts, platform fees, and deposit refunds are simulated locally.
        </div>
        <div class="kpi-grid">
          <div class="kpi-card"><div class="kpi-top"><span>Total Earnings</span><span class="kpi-icon">💰</span></div><div class="kpi-val">${RH.Store.formatMoney(sum.totalEarnings)}</div></div>
          <div class="kpi-card"><div class="kpi-top"><span>Pending Payments</span><span class="kpi-icon">⏳</span></div><div class="kpi-val">${RH.Store.formatMoney(sum.pendingAmount)}</div></div>
          <div class="kpi-card"><div class="kpi-top"><span>Platform Fees</span><span class="kpi-icon">🧾</span></div><div class="kpi-val">${RH.Store.formatMoney(sum.platformFees)}</div></div>
          <div class="kpi-card"><div class="kpi-top"><span>Deposit Refunds</span><span class="kpi-icon">↩️</span></div><div class="kpi-val">${RH.Store.formatMoney(sum.refunds)}</div></div>
        </div>
        ${mode === 'earnings' ? '<div class="panel"><div class="panel-header"><h3>Monthly Earnings Trend (Demo)</h3></div><div id="earn-chart"></div></div>' : ''}
        <div class="panel">
          <div class="panel-header"><h3>Transaction &amp; Payout History</h3></div>
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>Txn ID</th><th>Date</th><th>Type</th><th>Method</th><th>Amount</th><th>Platform Fee</th><th>Net Payout</th><th>Status</th></tr></thead>
              <tbody>
                ${sum.txns.length ? sum.txns.map(t => `
                  <tr>
                    <td><code>${RH.UI.esc(t.id)}</code></td>
                    <td>${t.date}</td>
                    <td>${RH.UI.esc(t.type)}</td>
                    <td>${RH.UI.esc(t.method)}</td>
                    <td>${RH.Store.formatMoney(t.amount)}</td>
                    <td>${RH.Store.formatMoney(t.platformFee)}</td>
                    <td><strong>${RH.Store.formatMoney(t.ownerPayout)}</strong></td>
                    <td>${RH.UI.statusBadge(t.status)}</td>
                  </tr>`).join('') : '<tr><td colspan="8" style="text-align:center;color:var(--text-muted);">No transactions recorded yet.</td></tr>'}
              </tbody>
            </table>
          </div>
        </div>`;

      if (mode === 'earnings') {
        RH.Analytics.renderBarChart(document.getElementById('earn-chart'), [
          { label: 'Jul', value: 420 }, { label: 'Aug', value: 580 }, { label: 'Sep', value: 510 },
          { label: 'Oct', value: 740 }, { label: 'Nov', value: Math.max(200, Math.round(sum.totalEarnings)) }
        ], RH.Store.getCurrency());
      }
    }

    function renderMessages(container) {
      const s = RH.Store.getState();
      const threads = RH.Messaging.getThreadsForUser(user.id);
      let activeThr = threads[0] ? threads[0].threadId : '';

      const draw = () => {
        const curThreads = RH.Messaging.getThreadsForUser(user.id);
        const selected = curThreads.find(t => t.threadId === activeThr) || curThreads[0];
        if (selected) RH.Messaging.markThreadRead(selected.threadId, user.id);

        container.innerHTML = `
          <div class="panel" style="padding:14px 18px;display:flex;justify-content:space-between;align-items:center;">
            <div><strong>Protected Messaging</strong> <span style="font-size:0.84rem;color:var(--text-muted);">Phone/email masked until booking is confirmed. WhatsApp/SMS adapter ready.</span></div>
            <button class="btn btn-outline btn-sm" id="btn-contact-support">Contact Admin Support</button>
          </div>
          <div class="chat-layout">
            <div class="chat-list">
              ${curThreads.length ? curThreads.map(t => {
                const other = s.users.find(u => u.id === t.otherId);
                const last = t.messages[t.messages.length - 1];
                return `
                  <button class="chat-thread-item ${selected && selected.threadId === t.threadId ? 'active' : ''}" data-thr="${t.threadId}">
                    <div style="display:flex;justify-content:space-between;"><strong>${RH.UI.esc(other ? other.fullName : 'User')}</strong>${t.unread ? `<span class="badge badge-teal">${t.unread}</span>` : ''}</div>
                    <span style="font-size:0.8rem;color:var(--text-muted);">${RH.UI.esc(last.text.slice(0, 48))}</span>
                  </button>`;
              }).join('') : '<div style="padding:20px;color:var(--text-muted);">No conversations yet.</div>'}
            </div>
            <div class="chat-pane">
              <div class="chat-messages">
                ${selected ? selected.messages.map(m => `
                  <div class="msg-bubble ${m.senderId === user.id ? 'mine' : 'theirs'}">
                    <div>${RH.UI.esc(m.text)}</div>
                    <div style="font-size:0.7rem;opacity:0.7;margin-top:4px;">${m.timestamp.replace('T', ' ')}</div>
                  </div>`).join('') : '<p style="color:var(--text-muted);">Select a thread to view messages.</p>'}
              </div>
              ${selected ? `
                <form class="chat-compose" id="chat-send-form">
                  <input type="text" id="chat-input" class="input" placeholder="Type a message..." required>
                  <button type="submit" class="btn btn-primary">Send</button>
                </form>` : ''}
            </div>
          </div>`;

        container.querySelectorAll('[data-thr]').forEach(b => {
          b.onclick = () => { activeThr = b.dataset.thr; draw(); renderSidebar(); };
        });
        document.getElementById('btn-contact-support').onclick = () => {
          RH.Messaging.contactSupport(user.id, 'Hello Support Team, I need assistance with my owner account.');
          activeThr = `thr-support-${user.id}`;
          draw();
        };
        const form = document.getElementById('chat-send-form');
        if (form && selected) {
          form.onsubmit = e => {
            e.preventDefault();
            RH.Messaging.sendMessage({
              senderId: user.id,
              receiverId: selected.otherId,
              threadId: selected.threadId,
              listingId: selected.listingId,
              bookingId: selected.bookingId,
              text: document.getElementById('chat-input').value
            });
            draw();
          };
        }
      };
      draw();
    }

    function renderReviews(container) {
      const s = RH.Store.getState();
      const revs = RH.Reviews.getForOwner(user.id);
      container.innerHTML = `
        <div class="panel">
          <div class="panel-header"><h2>Verified Customer Reviews (${revs.length})</h2></div>
          ${revs.length ? revs.map(r => {
            const lst = RH.Listings.getById(r.listingId);
            const renter = s.users.find(u => u.id === r.renterId);
            return `
              <div style="padding:14px 0;border-bottom:1px solid var(--border-light);">
                <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px;">
                  <strong>${RH.UI.esc(lst ? lst.title : r.listingId)}</strong>
                  <span class="badge badge-green">✓ Verified Booking Review</span>
                </div>
                <div style="font-size:0.84rem;color:var(--text-muted);margin:4px 0;">By ${RH.UI.esc(renter ? renter.fullName : 'Renter')} on ${r.createdAt} · Overall: ⭐ ${r.overall}/5 · Condition: ${r.condition}/5 · Experience: ${r.experience}/5</div>
                <p style="margin:6px 0 0;">${RH.UI.esc(r.comment)}</p>
              </div>`;
          }).join('') : '<p style="color:var(--text-muted);">No reviews yet.</p>'}
        </div>`;
    }

    function renderNotifications(container) {
      const list = RH.Notifications.getForUser(user.id);
      container.innerHTML = `
        <div class="panel">
          <div class="panel-header"><h2>Notifications &amp; Reminders</h2><button class="btn btn-outline btn-sm" id="mark-all-read">Mark All Read</button></div>
          ${list.length ? list.map(n => `
            <div style="padding:12px;border-radius:10px;margin-bottom:8px;background:${n.read ? 'var(--bg-subtle)' : 'var(--teal-50)'};border:1px solid var(--border-light);">
              <div style="display:flex;justify-content:space-between;"><strong>${RH.UI.esc(n.title)}</strong><span style="font-size:0.78rem;color:var(--text-muted);">${n.createdAt}</span></div>
              <p style="margin:4px 0 0;font-size:0.9rem;color:var(--text-secondary);">${RH.UI.esc(n.body)}</p>
            </div>`).join('') : '<p style="color:var(--text-muted);">No notifications.</p>'}
        </div>`;
      document.getElementById('mark-all-read').onclick = () => { RH.Notifications.markAllRead(user.id); render(); };
    }

    function renderProfile(container) {
      const u = getFreshOwner();
      let newPhoto = u.photo || '';
      container.innerHTML = `
        <div class="panel-grid-2">
          <div class="panel">
            <div class="panel-header"><h2>Edit Owner Profile</h2></div>
            <form id="owner-profile-form" style="display:grid;gap:12px;">
              <div class="form-grid-2">
                <div class="field-group"><label>Full Name</label><input id="op-name" class="input" value="${RH.UI.esc(u.fullName)}" required></div>
                <div class="field-group"><label>Mobile</label><input id="op-mobile" class="input" value="${RH.UI.esc(u.mobile)}" required></div>
              </div>
              <div class="form-grid-2">
                <div class="field-group"><label>Owner Type</label><select id="op-type" class="select"><option value="Individual" ${u.ownerType === 'Individual' ? 'selected' : ''}>Individual</option><option value="Business" ${u.ownerType === 'Business' ? 'selected' : ''}>Business</option></select></div>
                <div class="field-group"><label>Business Name</label><input id="op-biz" class="input" value="${RH.UI.esc(u.businessName || '')}"></div>
              </div>
              <div class="form-grid-3">
                <div class="field-group"><label>Country</label><select id="op-country" class="select"></select></div>
                <div class="field-group"><label>State</label><select id="op-state" class="select"></select></div>
                <div class="field-group"><label>District</label><select id="op-district" class="select"></select></div>
              </div>
              <div class="field-group"><label>Address</label><input id="op-addr" class="input" value="${RH.UI.esc(u.address || '')}"></div>
              <div class="field-group"><label>Update Profile Photo</label><input id="op-photo" type="file" class="input" accept="image/*"></div>
              <button type="submit" class="btn btn-primary">Save Profile</button>
            </form>
          </div>
          <div class="panel">
            <div class="panel-header"><h2>Owner Verification Status (Demo)</h2></div>
            <div style="display:grid;gap:10px;margin-bottom:16px;">
              <div class="price-row"><span>Identity Verification</span><strong>${u.verification?.identity ? '✓ Verified (Demo)' : 'Not Verified'}</strong></div>
              <div class="price-row"><span>Contact Verification</span><strong>${u.verification?.contact ? '✓ Verified (Demo)' : 'Not Verified'}</strong></div>
              <div class="price-row"><span>Business Verification</span><strong>${u.verification?.business ? '✓ Verified (Demo)' : 'Optional / Pending'}</strong></div>
              <div class="price-row"><span>Verified Owner Badge</span><strong>${u.verification?.badge ? '🏅 Active' : 'Pending Admin Review'}</strong></div>
            </div>
            <button class="btn btn-outline" id="req-verif-btn">Request / Refresh Demo Verification</button>
          </div>
        </div>`;

      RH.Location.bindCascade({
        countryEl: document.getElementById('op-country'),
        stateEl: document.getElementById('op-state'),
        districtEl: document.getElementById('op-district'),
        initial: { country: u.country, state: u.state, district: u.district },
        anyLabel: 'Select'
      });

      document.getElementById('op-photo').onchange = async e => {
        if (e.target.files[0]) newPhoto = await RH.Listings.compressImageFile(e.target.files[0], 320, 0.78);
      };

      document.getElementById('owner-profile-form').onsubmit = e => {
        e.preventDefault();
        RH.Auth.updateProfile(u.id, {
          fullName: document.getElementById('op-name').value,
          mobile: document.getElementById('op-mobile').value,
          ownerType: document.getElementById('op-type').value,
          businessName: document.getElementById('op-biz').value,
          country: document.getElementById('op-country').value,
          state: document.getElementById('op-state').value,
          district: document.getElementById('op-district').value,
          address: document.getElementById('op-addr').value,
          photo: newPhoto
        });
        RH.UI.toast('Owner profile saved!', 'success');
        renderHeaderChip();
      };

      document.getElementById('req-verif-btn').onclick = () => {
        RH.Store.update(s => {
          const target = s.users.find(x => x.id === u.id);
          if (target) target.verification.requestedAt = new Date().toISOString().slice(0, 10);
        });
        RH.UI.toast('Verification request sent to Admin Console.', 'success');
      };
    }

    function renderSettings(container) {
      container.innerHTML = `
        <div class="panel">
          <div class="panel-header"><h2>Owner Account &amp; Integration Settings</h2></div>
          <div class="alert alert-info">Firebase Authentication, Firestore, Storage, and WhatsApp/SMS alert hooks are prepared in <code>js/firebase-ready.js</code>. Currently running in local Demo Mode.</div>
          <label style="display:flex;align-items:center;gap:10px;margin-bottom:10px;"><input type="checkbox" checked> Email notifications for new booking requests (Demo stub)</label>
          <label style="display:flex;align-items:center;gap:10px;margin-bottom:18px;"><input type="checkbox" checked> Rental return deadline reminders (Demo stub)</label>
          <button class="btn btn-outline" id="btn-reset-demo">Reset Demo Data</button>
        </div>`;
      document.getElementById('btn-reset-demo').onclick = () => { RH.Store.resetDemo(); window.location.href = 'owner-auth.html'; };
    }

    function render() {
      renderHeaderChip();
      renderSidebar();
      const item = navItems.find(n => n.id === activeTab) || navItems[0];
      document.getElementById('page-title').textContent = item.label;
      const container = document.getElementById('owner-content');
      if (activeTab === 'overview') renderOverview(container);
      else if (activeTab === 'listings') renderListings(container);
      else if (activeTab === 'add') renderAddWizard(container);
      else if (activeTab === 'requests') renderBookingRequests(container);
      else if (activeTab === 'active') renderActiveRentals(container);
      else if (activeTab === 'calendar') renderCalendar(container);
      else if (activeTab === 'earnings') renderEarningsPayments(container, 'earnings');
      else if (activeTab === 'payments') renderEarningsPayments(container, 'payments');
      else if (activeTab === 'messages') renderMessages(container);
      else if (activeTab === 'reviews') renderReviews(container);
      else if (activeTab === 'notifications') renderNotifications(container);
      else if (activeTab === 'profile') renderProfile(container);
      else if (activeTab === 'settings') renderSettings(container);
    }

    render();
  });
})(window.RentalHub = window.RentalHub || {});
