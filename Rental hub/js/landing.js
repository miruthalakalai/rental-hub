/* ==========================================================================
   Rental Hub – Landing Page Controller
   ========================================================================== */
(function (RH) {
  document.addEventListener('DOMContentLoaded', () => {
    RH.FirebaseReady.init();
    RH.I18n.renderSwitcher(document.getElementById('lang-switcher'));
    RH.I18n.applyPage();
    RH.UI.renderCompareDock();

    // Mobile menu
    const menuBtn = document.getElementById('mobile-menu-btn');
    const navLinks = document.getElementById('main-nav-links');
    if (menuBtn && navLinks) {
      menuBtn.addEventListener('click', () => navLinks.classList.toggle('open'));
    }

    // Reset Demo Data
    document.getElementById('reset-demo-btn').addEventListener('click', () => {
      RH.Store.resetDemo();
      RH.UI.toast('Demo data reset to clean defaults.', 'success');
      setTimeout(() => window.location.reload(), 500);
    });

    // Footer info modals
    document.querySelectorAll('[data-info]').forEach(btn => {
      btn.addEventListener('click', () => RH.UI.openInfoModal(btn.dataset.info));
    });

    // Navbar auth slot
    const renderNavAuth = () => {
      const slot = document.getElementById('nav-auth-slot');
      const user = RH.Auth.getCurrentUser();
      if (user) {
        const dash = RH.Auth.getDashboardPath(user.role);
        slot.innerHTML = `
          <a href="${dash}" class="btn btn-primary btn-sm">Dashboard (${RH.UI.esc(user.role)})</a>
          <button type="button" class="btn btn-ghost btn-sm" id="nav-logout-btn">Logout</button>`;
        document.getElementById('nav-logout-btn').onclick = () => RH.Auth.logout('index.html');
        const listBtn = document.getElementById('hero-list-btn');
        if (listBtn && user.role === 'owner') listBtn.href = 'owner-dashboard.html#add';
        const expBtn = document.getElementById('hero-explore-btn');
        if (expBtn && user.role === 'renter') expBtn.href = 'renter-dashboard.html#explore';
      } else {
        slot.innerHTML = `
          <a href="renter-auth.html" class="btn btn-outline btn-sm" data-i18n="nav_renter_portal">Renter Login</a>
          <a href="owner-auth.html" class="btn btn-navy btn-sm" data-i18n="nav_owner_portal">Owner Login</a>
          <a href="admin-auth.html" class="btn btn-ghost btn-sm" data-i18n="nav_admin_portal">Admin</a>`;
      }
      RH.I18n.applyPage();
    };
    renderNavAuth();

    // Populate category dropdown & categories grid
    const cats = RH.Store.getCategories().filter(c => c.active !== false);
    const catSelect = document.getElementById('s-category');
    catSelect.innerHTML = '<option value="">All 13 Categories</option>' +
      cats.map(c => `<option value="${RH.UI.esc(c.id)}">${RH.UI.esc(c.icon)} ${RH.UI.esc(c.name)}</option>`).join('');

    const catGrid = document.getElementById('categories-grid');
    const allActiveListings = RH.Listings.getAll(false);
    catGrid.innerHTML = cats.map(c => {
      const count = allActiveListings.filter(l => l.categoryId === c.id).length;
      return `
        <div class="category-card" data-cat-filter="${RH.UI.esc(c.id)}" tabindex="0" role="button">
          <div class="cat-thumb">
            <img src="${RH.UI.esc(c.image)}" alt="${RH.UI.esc(c.name)}" loading="lazy" onerror="this.src='assets/images/placeholder.svg'">
          </div>
          <div class="cat-body">
            <h3>${RH.UI.esc(c.icon || '')} ${RH.UI.esc(c.name)}</h3>
            <span>${count} listing${count === 1 ? '' : 's'} available</span>
          </div>
        </div>`;
    }).join('');

    catGrid.querySelectorAll('[data-cat-filter]').forEach(card => {
      const applyCat = () => {
        catSelect.value = card.dataset.catFilter;
        runSearch();
        document.getElementById('explore-results').scrollIntoView({ behavior: 'smooth' });
      };
      card.addEventListener('click', applyCat);
      card.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); applyCat(); } });
    });

    // Location cascade
    RH.Location.bindCascade({
      countryEl: document.getElementById('s-country'),
      stateEl: document.getElementById('s-state'),
      districtEl: document.getElementById('s-district'),
      areaEl: document.getElementById('s-area'),
      anyLabel: 'All'
    });

    // Search & Explore Results
    const runSearch = () => {
      const criteria = {
        keyword: document.getElementById('s-keyword').value,
        categoryId: document.getElementById('s-category').value,
        country: document.getElementById('s-country').value,
        state: document.getElementById('s-state').value,
        district: document.getElementById('s-district').value,
        startDate: document.getElementById('s-start').value,
        endDate: document.getElementById('s-end').value,
        sort: document.getElementById('s-sort').value
      };
      const areaVal = document.getElementById('s-area').value;
      let results = RH.Listings.filter(criteria);
      if (areaVal) {
        results = results.filter(l => (l.address || '').toLowerCase().includes(areaVal.toLowerCase()) || l.area === areaVal);
      }

      const user = RH.Auth.getCurrentUser();
      if (user && criteria.keyword) RH.Listings.recordSearch(user.id, criteria.keyword);

      const grid = document.getElementById('explore-grid');
      const heading = document.getElementById('explore-heading');
      heading.textContent = `Available Rentals (${results.length})`;

      if (!results.length) {
        grid.innerHTML = `<div class="card" style="grid-column:1/-1;text-align:center;padding:36px;">
          <h3>No rentals matched those filters</h3>
          <p style="color:var(--text-secondary);">Try clearing location or date constraints to see all 14+ demo rentals.</p>
        </div>`;
        return;
      }
      grid.innerHTML = results.map(l => RH.UI.renderRentalCard(l)).join('');
      RH.UI.bindCardActions(grid);
    };

    document.getElementById('landing-search-form').addEventListener('submit', e => {
      e.preventDefault();
      runSearch();
      document.getElementById('explore-results').scrollIntoView({ behavior: 'smooth' });
    });
    document.getElementById('s-sort').addEventListener('change', runSearch);
    document.getElementById('s-clear-btn').addEventListener('click', () => {
      document.getElementById('landing-search-form').reset();
      RH.Location.bindCascade({
        countryEl: document.getElementById('s-country'),
        stateEl: document.getElementById('s-state'),
        districtEl: document.getElementById('s-district'),
        areaEl: document.getElementById('s-area'),
        anyLabel: 'All'
      });
      runSearch();
    });

    runSearch();

    // Featured Rentals
    const featured = allActiveListings.filter(l => l.featured).slice(0, 6);
    const featGrid = document.getElementById('featured-grid');
    featGrid.innerHTML = featured.map(l => RH.UI.renderRentalCard(l)).join('');
    RH.UI.bindCardActions(featGrid);

    // Recently Added
    const recent = [...allActiveListings].sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt))).slice(0, 4);
    const recGrid = document.getElementById('recent-grid');
    recGrid.innerHTML = recent.map(l => RH.UI.renderRentalCard(l)).join('');
    RH.UI.bindCardActions(recGrid);

    // Top Rated Owners
    const owners = RH.Store.getState().users
      .filter(u => u.role === 'owner' && u.status === 'active')
      .sort((a, b) => (b.rating || 0) - (a.rating || 0));
    document.getElementById('top-owners-grid').innerHTML = owners.map(o => {
      const count = allActiveListings.filter(l => l.ownerId === o.id).length;
      return `
        <div class="card owner-mini-card">
          <div style="display:flex;align-items:center;gap:12px;">
            ${RH.UI.avatarHTML(o)}
            <div>
              <strong style="color:var(--navy-900);display:block;">${RH.UI.esc(o.fullName)}</strong>
              <span style="font-size:0.82rem;color:var(--text-muted);">${RH.UI.esc(o.businessName || o.ownerType)} · ${RH.UI.esc(o.district)}, ${RH.UI.esc(o.country)}</span>
            </div>
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;padding-top:8px;border-top:1px solid var(--border-light);">
            <span>⭐ ${Number(o.rating || 4.8).toFixed(1)} (${o.totalReviews || 0} reviews)</span>
            ${o.verification?.badge ? '<span class="badge badge-blue">✓ Verified (Demo)</span>' : '<span class="badge badge-navy">Pending ID</span>'}
          </div>
          <span style="font-size:0.82rem;color:var(--text-secondary);">${count} active rental listing${count === 1 ? '' : 's'}</span>
        </div>`;
    }).join('');

    // Testimonials
    const testimonials = RH.Store.getState().testimonials || [];
    document.getElementById('testimonials-grid').innerHTML = testimonials.map(t => `
      <div class="card">
        <div style="color:#F59E0B;font-size:1rem;margin-bottom:8px;">★★★★★</div>
        <p style="margin:0 0 14px;color:var(--text-secondary);font-size:0.93rem;">"${RH.UI.esc(t.text)}"</p>
        <strong style="display:block;color:var(--navy-900);">${RH.UI.esc(t.name)}</strong>
        <span style="font-size:0.8rem;color:var(--text-muted);">${RH.UI.esc(t.role)}</span>
      </div>`).join('');

    window.addEventListener('rh:wishlistchange', () => {
      runSearch();
      featGrid.innerHTML = featured.map(l => RH.UI.renderRentalCard(l)).join('');
      RH.UI.bindCardActions(featGrid);
    });
  });
})(window.RentalHub = window.RentalHub || {});
