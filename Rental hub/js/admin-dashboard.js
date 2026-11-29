/* ==========================================================================
   Rental Hub – Admin Dashboard Controller (Protected Governance Console)
   ========================================================================== */
(function (RH) {
  document.addEventListener('DOMContentLoaded', () => {
    const admin = RH.Auth.requireRole('admin');
    if (!admin) return;

    RH.I18n.renderSwitcher(document.getElementById('lang-switcher'));
    RH.I18n.applyPage();

    const sidebar = document.getElementById('dash-sidebar');
    document.getElementById('sidebar-toggle').onclick = () => sidebar.classList.toggle('open');

    document.getElementById('user-chip').innerHTML = `
      ${RH.UI.avatarHTML(admin)}
      <div class="user-chip-info"><strong>${RH.UI.esc(admin.fullName)}</strong><span>Platform Admin</span></div>`;

    let activeTab = (window.location.hash || '#overview').replace('#', '');
    const navItems = [
      { id: 'overview', icon: '📊', label: 'Overview' },
      { id: 'users', icon: '👥', label: 'Users' },
      { id: 'owners', icon: '🏢', label: 'Owners' },
      { id: 'renters', icon: '🧳', label: 'Renters' },
      { id: 'listings', icon: '📦', label: 'Listings' },
      { id: 'categories', icon: '🗂️', label: 'Categories' },
      { id: 'bookings', icon: '📋', label: 'Bookings' },
      { id: 'payments', icon: '💳', label: 'Payments' },
      { id: 'reports', icon: '🚩', label: 'Reports' },
      { id: 'reviews', icon: '⭐', label: 'Reviews' },
      { id: 'complaints', icon: '🛡️', label: 'Complaints' },
      { id: 'verifications', icon: '✓', label: 'Verification Requests' },
      { id: 'settings', icon: '⚙️', label: 'Platform Settings' },
      { id: 'logout', icon: '🚪', label: 'Logout' }
    ];

    function renderSidebar() {
      const s = RH.Store.getState();
      const openCmp = s.complaints.filter(c => c.status === 'open').length;
      const openRep = s.reports.filter(r => r.status === 'pending').length;

      document.getElementById('admin-nav').innerHTML = navItems.map(it => {
        let pill = '';
        if (it.id === 'complaints' && openCmp) pill = `<span class="nav-pill nav-pill-warn">${openCmp}</span>`;
        if (it.id === 'reports' && openRep) pill = `<span class="nav-pill nav-pill-warn">${openRep}</span>`;
        return `
          <button type="button" class="dash-nav-item ${activeTab === it.id ? 'active' : ''}" data-tab="${it.id}">
            <span class="dash-nav-label"><span>${it.icon}</span><span>${it.label}</span></span>
            ${pill}
          </button>`;
      }).join('');

      document.querySelectorAll('#admin-nav [data-tab]').forEach(btn => {
        btn.onclick = () => {
          const tab = btn.dataset.tab;
          if (tab === 'logout') { RH.Auth.logout('admin-auth.html'); return; }
          activeTab = tab;
          window.location.hash = tab;
          sidebar.classList.remove('open');
          render();
        };
      });
    }

    function renderOverview(c) {
      const s = RH.Store.getState();
      const rev = s.transactions.filter(t => t.type === 'payment').reduce((acc, t) => acc + Number(t.amount || 0), 0);
      const activeRentals = s.bookings.filter(b => b.status === 'active').length;
      const openCmp = s.complaints.filter(x => x.status === 'open').length;

      c.innerHTML = `
        <div class="alert alert-info" style="margin:0;"><strong>Admin Governance (Demo Mode):</strong> Metrics reflect live local state combined with sample analytics.</div>
        <div class="kpi-grid">
          <div class="kpi-card"><div class="kpi-top"><span>Total Users</span><span class="kpi-icon">👥</span></div><div class="kpi-val">${s.users.length}</div></div>
          <div class="kpi-card"><div class="kpi-top"><span>Total Listings</span><span class="kpi-icon">📦</span></div><div class="kpi-val">${s.listings.length}</div></div>
          <div class="kpi-card"><div class="kpi-top"><span>Total Bookings</span><span class="kpi-icon">📋</span></div><div class="kpi-val">${s.bookings.length}</div></div>
          <div class="kpi-card"><div class="kpi-top"><span>Total GMV (Demo)</span><span class="kpi-icon">💰</span></div><div class="kpi-val">${RH.Store.formatMoney(rev)}</div></div>
          <div class="kpi-card"><div class="kpi-top"><span>Active Rentals</span><span class="kpi-icon">🔄</span></div><div class="kpi-val">${activeRentals}</div></div>
          <div class="kpi-card"><div class="kpi-top"><span>Pending Complaints</span><span class="kpi-icon">🛡️</span></div><div class="kpi-val">${openCmp}</div></div>
        </div>
        <div class="panel-grid-2">
          <div class="panel"><div class="panel-header"><h3>Platform Gross Volume (Sample)</h3></div><div id="adm-rev-chart"></div></div>
          <div class="panel"><div class="panel-header"><h3>Users by Role</h3></div><div id="adm-role-chart"></div></div>
        </div>`;

      RH.Analytics.renderBarChart(document.getElementById('adm-rev-chart'), [
        { label: 'Jul', value: 1850 }, { label: 'Aug', value: 2420 }, { label: 'Sep', value: 2190 },
        { label: 'Oct', value: 3100 }, { label: 'Nov', value: Math.max(1200, Math.round(rev)) }
      ], RH.Store.getCurrency());

      RH.Analytics.renderStatusBreakdown(document.getElementById('adm-role-chart'), [
        { label: 'Owners', count: s.users.filter(u => u.role === 'owner').length, color: '#0F2342' },
        { label: 'Renters', count: s.users.filter(u => u.role === 'renter').length, color: '#0D9488' },
        { label: 'Admins', count: s.users.filter(u => u.role === 'admin').length, color: '#E11D48' }
      ]);
    }

    function renderUsersTable(c, roleFilter) {
      const s = RH.Store.getState();
      const users = roleFilter ? s.users.filter(u => u.role === roleFilter) : s.users;
      c.innerHTML = `
        <div class="panel">
          <div class="panel-header"><h2>${roleFilter ? roleFilter.toUpperCase() + 'S' : 'All Users'} (${users.length})</h2></div>
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>Name</th><th>Role</th><th>Email / Mobile</th><th>Location</th><th>Status</th><th>Action</th></tr></thead>
              <tbody>
                ${users.map(u => `
                  <tr>
                    <td><strong>${RH.UI.esc(u.fullName)}</strong></td>
                    <td><span class="badge badge-navy">${u.role}</span></td>
                    <td>${RH.UI.esc(u.email)}<div style="font-size:0.78rem;color:var(--text-muted);">${RH.UI.esc(u.mobile)}</div></td>
                    <td>${RH.UI.esc(RH.Location.formatPlace(u))}</td>
                    <td>${RH.UI.statusBadge(u.status)}</td>
                    <td>${u.role !== 'admin' ? `<button class="btn btn-sm ${u.status === 'active' ? 'btn-danger' : 'btn-primary'}" data-toggle-user="${u.id}">${u.status === 'active' ? 'Suspend' : 'Activate'}</button>` : '<span style="color:var(--text-muted);">Protected</span>'}</td>
                  </tr>`).join('')}
              </tbody>
            </table>
          </div>
        </div>`;

      c.querySelectorAll('[data-toggle-user]').forEach(btn => {
        btn.onclick = () => {
          RH.Store.update(st => {
            const target = st.users.find(x => x.id === btn.dataset.toggleUser);
            if (target) target.status = target.status === 'active' ? 'suspended' : 'active';
          });
          RH.UI.toast('User status updated.', 'success');
          render();
        };
      });
    }

    function renderListingsAdmin(c) {
      const s = RH.Store.getState();
      c.innerHTML = `
        <div class="panel">
          <div class="panel-header"><h2>All Rental Listings (${s.listings.length})</h2></div>
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>Title</th><th>Owner</th><th>Day Rate</th><th>Featured</th><th>Status</th><th>Actions</th></tr></thead>
              <tbody>
                ${s.listings.map(l => {
                  const owner = s.users.find(u => u.id === l.ownerId);
                  return `
                    <tr>
                      <td><strong>${RH.UI.esc(l.title)}</strong></td>
                      <td>${RH.UI.esc(owner ? owner.fullName : l.ownerId)}</td>
                      <td>${RH.Store.formatMoney(l.rates.day)}</td>
                      <td><button class="btn btn-outline btn-sm" data-feat="${l.id}">${l.featured ? '★ Featured' : '☆ Standard'}</button></td>
                      <td>${RH.UI.statusBadge(l.status)}</td>
                      <td>
                        <div style="display:flex;gap:6px;">
                          <button class="btn btn-outline btn-sm" data-st="${l.id}">${l.status === 'active' ? 'Pause' : 'Approve'}</button>
                          <button class="btn btn-danger btn-sm" data-del="${l.id}">Delete</button>
                        </div>
                      </td>
                    </tr>`;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>`;
      c.querySelectorAll('[data-feat]').forEach(b => { b.onclick = () => { const l = RH.Listings.getById(b.dataset.feat); RH.Listings.updateListing(l.id, { featured: !l.featured }); render(); }; });
      c.querySelectorAll('[data-st]').forEach(b => { b.onclick = () => { const l = RH.Listings.getById(b.dataset.st); RH.Listings.updateListing(l.id, { status: l.status === 'active' ? 'paused' : 'active' }); render(); }; });
      c.querySelectorAll('[data-del]').forEach(b => { b.onclick = () => { RH.Listings.deleteListing(b.dataset.del); RH.UI.toast('Listing deleted.'); render(); }; });
    }

    function renderCategoriesAdmin(c) {
      const cats = RH.Store.getCategories();
      c.innerHTML = `
        <div class="panel">
          <div class="panel-header"><h2>Manage Rental Categories (${cats.length})</h2></div>
          <form id="add-cat-form" style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:16px;">
            <input id="nc-icon" class="input" style="width:90px;" placeholder="Icon 🚜" value="📦">
            <input id="nc-name" class="input" style="flex:1;min-width:220px;" placeholder="New Category Name" required>
            <button class="btn btn-primary" type="submit">+ Add Category</button>
          </form>
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>Icon</th><th>Name</th><th>Subcategories</th><th>Status</th><th>Action</th></tr></thead>
              <tbody>
                ${cats.map(cat => `
                  <tr>
                    <td>${RH.UI.esc(cat.icon || '📦')}</td>
                    <td><strong>${RH.UI.esc(cat.name)}</strong></td>
                    <td>${(cat.subcategories || []).length}</td>
                    <td>${cat.active !== false ? '<span class="badge badge-green">Active</span>' : '<span class="badge badge-rose">Disabled</span>'}</td>
                    <td><button class="btn btn-outline btn-sm" data-tcat="${cat.id}">${cat.active !== false ? 'Disable' : 'Enable'}</button></td>
                  </tr>`).join('')}
              </tbody>
            </table>
          </div>
        </div>`;

      document.getElementById('add-cat-form').onsubmit = e => {
        e.preventDefault();
        RH.Store.update(s => {
          if (!s.categories) s.categories = JSON.parse(JSON.stringify(RH.CATEGORIES));
          s.categories.push({
            id: RH.Store.uid('cat'),
            name: document.getElementById('nc-name').value.trim(),
            short: document.getElementById('nc-name').value.trim(),
            icon: document.getElementById('nc-icon').value.trim() || '📦',
            image: 'assets/images/cat-other.svg',
            active: true,
            subcategories: ['General']
          });
        });
        RH.UI.toast('Category added!', 'success');
        render();
      };
      c.querySelectorAll('[data-tcat]').forEach(b => {
        b.onclick = () => {
          RH.Store.update(s => {
            if (!s.categories) s.categories = JSON.parse(JSON.stringify(RH.CATEGORIES));
            const cat = s.categories.find(x => x.id === b.dataset.tcat);
            if (cat) cat.active = cat.active === false;
          });
          render();
        };
      });
    }

    function renderBookingsAdmin(c) {
      const s = RH.Store.getState();
      c.innerHTML = `
        <div class="panel">
          <div class="panel-header"><h2>Platform Bookings (${s.bookings.length})</h2></div>
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>ID</th><th>Item</th><th>Renter</th><th>Dates</th><th>Total</th><th>Status</th></tr></thead>
              <tbody>
                ${s.bookings.map(b => {
                  const lst = RH.Listings.getById(b.listingId);
                  const r = s.users.find(u => u.id === b.renterId);
                  return `<tr><td><code>${b.id}</code></td><td>${RH.UI.esc(lst ? lst.title : b.listingId)}</td><td>${RH.UI.esc(r ? r.fullName : b.renterId)}</td><td>${b.startDate} → ${b.endDate}</td><td>${RH.Store.formatMoney(b.pricing.total)}</td><td>${RH.UI.statusBadge(b.status)}</td></tr>`;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>`;
    }

    function renderPaymentsAdmin(c) {
      const txns = RH.Store.getState().transactions;
      c.innerHTML = `
        <div class="panel">
          <div class="panel-header"><h2>Demo Transactions Ledger (${txns.length})</h2></div>
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>Txn ID</th><th>Date</th><th>Type</th><th>Method</th><th>Amount</th><th>Platform Fee</th><th>Status</th></tr></thead>
              <tbody>
                ${txns.map(t => `<tr><td><code>${t.id}</code></td><td>${t.date}</td><td>${t.type}</td><td>${RH.UI.esc(t.method)}</td><td>${RH.Store.formatMoney(t.amount)}</td><td>${RH.Store.formatMoney(t.platformFee)}</td><td>${RH.UI.statusBadge(t.status)}</td></tr>`).join('')}
              </tbody>
            </table>
          </div>
        </div>`;
    }

    function renderReportsAdmin(c) {
      const s = RH.Store.getState();
      c.innerHTML = `
        <div class="panel">
          <div class="panel-header"><h2>Reported Listings (${s.reports.length})</h2></div>
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>Listing</th><th>Reason</th><th>Status</th><th>Actions</th></tr></thead>
              <tbody>
                ${s.reports.map(r => {
                  const lst = RH.Listings.getById(r.listingId);
                  return `
                    <tr>
                      <td>${RH.UI.esc(lst ? lst.title : r.listingId)}</td>
                      <td>${RH.UI.esc(r.reason)}</td>
                      <td>${RH.UI.statusBadge(r.status)}</td>
                      <td>
                        <div style="display:flex;gap:6px;">
                          <button class="btn btn-danger btn-sm" data-rep-act="remove_listing" data-rep-id="${r.id}">Pause Listing</button>
                          <button class="btn btn-outline btn-sm" data-rep-act="dismissed" data-rep-id="${r.id}">Dismiss</button>
                        </div>
                      </td>
                    </tr>`;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>`;
      c.querySelectorAll('[data-rep-act]').forEach(b => {
        b.onclick = () => {
          RH.Store.update(st => {
            const rep = st.reports.find(x => x.id === b.dataset.repId);
            if (!rep) return;
            rep.status = b.dataset.repAct === 'dismissed' ? 'completed' : 'rejected';
            if (b.dataset.repAct === 'remove_listing') {
              const l = st.listings.find(x => x.id === rep.listingId);
              if (l) l.status = 'paused';
            }
          });
          RH.UI.toast('Report processed.', 'success');
          render();
        };
      });
    }

    function renderReviewsAdmin(c) {
      const s = RH.Store.getState();
      c.innerHTML = `
        <div class="panel">
          <div class="panel-header"><h2>All Verified Reviews (${s.reviews.length})</h2></div>
          ${s.reviews.map(r => {
            const lst = RH.Listings.getById(r.listingId);
            return `<div style="padding:10px 0;border-bottom:1px solid var(--border-light);display:flex;justify-content:space-between;gap:10px;">
              <div><strong>${RH.UI.esc(lst ? lst.title : r.listingId)}</strong> · ⭐ ${r.overall}/5<p style="margin:4px 0 0;">${RH.UI.esc(r.comment)}</p></div>
              <button class="btn btn-danger btn-sm" data-del-rev="${r.id}" style="height:fit-content;">Remove</button>
            </div>`;
          }).join('')}
        </div>`;
      c.querySelectorAll('[data-del-rev]').forEach(b => {
        b.onclick = () => { RH.Store.update(st => { st.reviews = st.reviews.filter(x => x.id !== b.dataset.delRev); }); render(); };
      });
    }

    function renderComplaintsAdmin(c) {
      const s = RH.Store.getState();
      c.innerHTML = `
        <div class="panel">
          <div class="panel-header"><h2>Complaints Desk (${s.complaints.length})</h2></div>
          ${s.complaints.map(cm => `
            <div class="card" style="margin-bottom:10px;">
              <div style="display:flex;justify-content:space-between;align-items:center;">
                <strong>${RH.UI.esc(cm.subject)}</strong>
                <span class="badge ${cm.status === 'open' ? 'badge-amber' : 'badge-green'}">${cm.status}</span>
              </div>
              <p style="margin:6px 0;font-size:0.9rem;color:var(--text-secondary);">${RH.UI.esc(cm.description)}</p>
              ${cm.status === 'open' ? `<button class="btn btn-primary btn-sm" data-res-cmp="${cm.id}">Mark Resolved</button>` : `<span style="font-size:0.82rem;color:var(--emerald-600);">Resolved: ${RH.UI.esc(cm.resolution)}</span>`}
            </div>`).join('')}
        </div>`;
      c.querySelectorAll('[data-res-cmp]').forEach(b => {
        b.onclick = () => {
          RH.Store.update(st => {
            const cm = st.complaints.find(x => x.id === b.dataset.resCmp);
            if (cm) { cm.status = 'resolved'; cm.resolution = 'Reviewed and resolved by Admin.'; }
          });
          RH.UI.toast('Complaint marked resolved.', 'success');
          render();
        };
      });
    }

    function renderVerifications(c) {
      const owners = RH.Store.getState().users.filter(u => u.role === 'owner');
      c.innerHTML = `
        <div class="panel">
          <div class="panel-header"><h2>Owner Verification Requests (Demo Badges)</h2></div>
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>Owner</th><th>Identity</th><th>Contact</th><th>Business</th><th>Badge Status</th><th>Action</th></tr></thead>
              <tbody>
                ${owners.map(o => `
                  <tr>
                    <td><strong>${RH.UI.esc(o.fullName)}</strong><div style="font-size:0.78rem;color:var(--text-muted);">${RH.UI.esc(o.ownerType)}</div></td>
                    <td>${o.verification?.identity ? '✓' : 'Pending'}</td>
                    <td>${o.verification?.contact ? '✓' : 'Pending'}</td>
                    <td>${o.verification?.business ? '✓' : 'Optional'}</td>
                    <td>${o.verification?.badge ? '<span class="badge badge-blue">✓ Verified</span>' : '<span class="badge badge-amber">Unverified</span>'}</td>
                    <td>
                      <button class="btn btn-sm ${o.verification?.badge ? 'btn-danger' : 'btn-primary'}" data-v-owner="${o.id}">
                        ${o.verification?.badge ? 'Revoke Badge' : 'Approve & Verify'}
                      </button>
                    </td>
                  </tr>`).join('')}
              </tbody>
            </table>
          </div>
        </div>`;
      c.querySelectorAll('[data-v-owner]').forEach(b => {
        b.onclick = () => {
          RH.Store.update(st => {
            const o = st.users.find(u => u.id === b.dataset.vOwner);
            if (!o) return;
            const next = !(o.verification && o.verification.badge);
            o.verification = { identity: next, contact: next, business: o.ownerType === 'Business' ? next : false, badge: next, requestedAt: o.verification?.requestedAt || '' };
          });
          RH.UI.toast('Owner verification updated.', 'success');
          render();
        };
      });
    }

    function renderSettingsAdmin(c) {
      const set = RH.Store.getState().settings;
      c.innerHTML = `
        <div class="panel">
          <div class="panel-header"><h2>Platform Fee &amp; Tax Settings</h2></div>
          <p style="font-size:0.88rem;color:var(--text-secondary);">Changes here immediately update live booking price calculations across Rental Hub.</p>
          <form id="adm-set-form" style="display:grid;gap:12px;max-width:440px;">
            <div class="field-group"><label>Platform Fee (%)</label><input id="as-fee" type="number" step="0.5" min="0" max="40" class="input" value="${set.platformFeePercent}" required></div>
            <div class="field-group"><label>Configurable Tax (%)</label><input id="as-tax" type="number" step="0.5" min="0" max="40" class="input" value="${set.taxPercent}" required></div>
            <div class="field-group"><label>Currency Symbol</label><input id="as-cur" class="input" value="${RH.UI.esc(set.currencySymbol)}" required></div>
            <button type="submit" class="btn btn-primary" style="width:fit-content;">Save Platform Settings</button>
          </form>
        </div>`;
      document.getElementById('adm-set-form').onsubmit = e => {
        e.preventDefault();
        RH.Store.update(st => {
          st.settings.platformFeePercent = Number(document.getElementById('as-fee').value);
          st.settings.taxPercent = Number(document.getElementById('as-tax').value);
          st.settings.currencySymbol = document.getElementById('as-cur').value.trim() || '$';
        });
        RH.UI.toast('Platform settings saved!', 'success');
      };
    }

    function render() {
      renderSidebar();
      const item = navItems.find(n => n.id === activeTab) || navItems[0];
      document.getElementById('page-title').textContent = item.label;
      const c = document.getElementById('admin-content');
      if (activeTab === 'overview') renderOverview(c);
      else if (activeTab === 'users') renderUsersTable(c, null);
      else if (activeTab === 'owners') renderUsersTable(c, 'owner');
      else if (activeTab === 'renters') renderUsersTable(c, 'renter');
      else if (activeTab === 'listings') renderListingsAdmin(c);
      else if (activeTab === 'categories') renderCategoriesAdmin(c);
      else if (activeTab === 'bookings') renderBookingsAdmin(c);
      else if (activeTab === 'payments') renderPaymentsAdmin(c);
      else if (activeTab === 'reports') renderReportsAdmin(c);
      else if (activeTab === 'reviews') renderReviewsAdmin(c);
      else if (activeTab === 'complaints') renderComplaintsAdmin(c);
      else if (activeTab === 'verifications') renderVerifications(c);
      else if (activeTab === 'settings') renderSettingsAdmin(c);
    }

    render();
  });
})(window.RentalHub = window.RentalHub || {});
