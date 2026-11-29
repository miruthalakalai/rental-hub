/* ==========================================================================
   Rental Hub – Rental Details, Availability Calendar & Booking Controller
   ========================================================================== */
(function (RH) {
  document.addEventListener('DOMContentLoaded', () => {
    RH.I18n.renderSwitcher(document.getElementById('lang-switcher'));
    RH.I18n.applyPage();
    RH.UI.renderCompareDock();

    const user = RH.Auth.getCurrentUser();
    const navSlot = document.getElementById('details-nav-auth');
    navSlot.innerHTML = user
      ? `<a href="${RH.Auth.getDashboardPath(user.role)}" class="btn btn-primary btn-sm">My Dashboard</a>`
      : `<a href="renter-auth.html" class="btn btn-primary btn-sm">Renter Login</a>`;

    const params = new URLSearchParams(window.location.search);
    const id = params.get('id') || RH.Listings.getAll(false)[0]?.id;
    const listing = RH.Listings.getById(id);
    const root = document.getElementById('rental-details-root');

    if (!listing) {
      root.innerHTML = '<div class="card"><h2>Rental item not found</h2><a href="index.html" class="btn btn-primary">Back to Marketplace</a></div>';
      return;
    }

    RH.Listings.incrementView(listing.id, user ? user.id : null);
    const cat = RH.Listings.getCategory(listing.categoryId);
    const owner = RH.Listings.getOwner(listing.ownerId);
    const reviews = RH.Reviews.getForListing(listing.id);
    const s = RH.Store.getState();

    const defaultStart = '2026-12-03';
    const defaultEnd = '2026-12-05';
    let calMonth = new Date(2026, 11, 1);

    const images = listing.images && listing.images.length ? listing.images : [cat.image];
    const inWish = user ? RH.Listings.getWishlist(user.id).includes(listing.id) : false;

    root.innerHTML = `
      <div class="details-grid">
        <!-- Left column: Gallery, Specs, Calendar, Rules, Reviews -->
        <div style="display:grid;gap:20px;">
          <div class="panel">
            <div class="gallery-main">
              <img id="main-gallery-img" src="${RH.UI.esc(images[0])}" alt="${RH.UI.esc(listing.title)}" onerror="this.src='assets/images/placeholder.svg'">
            </div>
            ${images.length > 1 ? `
              <div class="gallery-thumbs">
                ${images.map((src, i) => `<button type="button" class="gallery-thumb ${i === 0 ? 'active' : ''}" data-thumb="${i}"><img src="${RH.UI.esc(src)}" alt="" onerror="this.src='assets/images/placeholder.svg'"></button>`).join('')}
              </div>` : ''}
            <div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:12px;margin-top:16px;">
              <div>
                <span class="badge badge-teal">${RH.UI.esc(cat.icon || '')} ${RH.UI.esc(cat.name)} · ${RH.UI.esc(listing.subcategory || '')}</span>
                <h1 style="margin:8px 0 6px;font-size:1.75rem;color:var(--navy-900);">${RH.UI.esc(listing.title)}</h1>
                <div style="color:var(--text-secondary);font-size:0.94rem;">📍 ${RH.UI.esc(listing.address || '')}, ${RH.UI.esc(RH.Location.formatPlace(listing))} · ⭐ ${Number(listing.rating || 5).toFixed(1)} (${reviews.length} reviews)</div>
              </div>
              <div style="display:flex;gap:8px;">
                <button type="button" class="btn btn-outline btn-sm" id="det-wish-btn">${inWish ? '♥ Saved' : '♡ Wishlist'}</button>
                <button type="button" class="btn btn-outline btn-sm" id="det-cmp-btn">⚖ Compare</button>
                <button type="button" class="btn btn-ghost btn-sm" id="det-rep-btn">🚩 Report</button>
              </div>
            </div>
          </div>

          <div class="panel">
            <div class="panel-header"><h2>Description &amp; Specifications</h2></div>
            <p style="margin:0 0 14px;color:var(--text-secondary);">${RH.UI.esc(listing.description)}</p>
            <div class="form-grid-2" style="margin-bottom:14px;">
              <div><strong>Brand / Model:</strong> ${RH.UI.esc(listing.brand || 'Standard')} ${RH.UI.esc(listing.model || '')}</div>
              <div><strong>Available Units:</strong> ${listing.quantity}</div>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              ${(listing.features || []).map(f => `<span class="badge badge-navy">✓ ${RH.UI.esc(f)}</span>`).join('')}
            </div>
          </div>

          <div class="panel">
            <div class="panel-header"><h2>Availability Calendar</h2></div>
            <div id="det-calendar"></div>
          </div>

          <div class="panel">
            <div class="panel-header"><h2>Rental Rules &amp; Rental Protection</h2></div>
            <div style="display:grid;gap:10px;font-size:0.92rem;color:var(--text-secondary);">
              <div><strong>Rental Rules:</strong> ${RH.UI.esc(listing.terms || 'Standard care and on-time return required.')}</div>
              <div><strong>Security Deposit Policy:</strong> Refundable ${RH.Store.formatMoney(listing.deposit)} held during active rental and released after return inspection.</div>
              <div><strong>Cancellation Policy:</strong> ${RH.UI.esc(listing.cancellationPolicy)}</div>
              <div><strong>Damage &amp; Refund Policy:</strong> ${RH.UI.esc(listing.damagePolicy)}</div>
            </div>
          </div>

          <div class="panel">
            <div class="panel-header"><h2>Verified Customer Reviews (${reviews.length})</h2></div>
            ${reviews.length ? reviews.map(r => {
              const renter = s.users.find(u => u.id === r.renterId);
              return `
                <div style="padding:12px 0;border-bottom:1px solid var(--border-light);">
                  <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px;">
                    <strong>${RH.UI.esc(renter ? renter.fullName : 'Verified Renter')}</strong>
                    <span class="badge badge-green">✓ Verified Booking · ⭐ ${r.overall}/5</span>
                  </div>
                  <div style="font-size:0.8rem;color:var(--text-muted);margin:3px 0;">Condition: ${r.condition}/5 · Experience: ${r.experience}/5 · ${r.createdAt}</div>
                  <p style="margin:6px 0 0;">${RH.UI.esc(r.comment)}</p>
                </div>`;
            }).join('') : '<p style="color:var(--text-muted);">No reviews yet. Be the first to rent and review!</p>'}
          </div>
        </div>

        <!-- Right column: Pricing, Owner Card & Booking Form -->
        <div style="display:grid;gap:18px;position:sticky;top:88px;">
          <div class="panel" id="book">
            <div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:12px;">
              <div class="rental-price" style="font-size:1.55rem;">${RH.Store.formatMoney(listing.rates.day)} <span>/ day</span></div>
              <span class="badge badge-teal">Deposit ${RH.Store.formatMoney(listing.deposit)}</span>
            </div>
            <div style="font-size:0.82rem;color:var(--text-muted);margin-bottom:14px;">
              Hourly: ${RH.Store.formatMoney(listing.rates.hour)} · Weekly: ${RH.Store.formatMoney(listing.rates.week)} · Monthly: ${RH.Store.formatMoney(listing.rates.month)}
            </div>

            <form id="booking-form" style="display:grid;gap:11px;">
              <div class="form-grid-2">
                <div class="field-group"><label for="bk-start">Start Date</label><input id="bk-start" type="date" class="input" value="${defaultStart}" required></div>
                <div class="field-group"><label for="bk-end">End Date</label><input id="bk-end" type="date" class="input" value="${defaultEnd}" required></div>
              </div>
              <div class="form-grid-2">
                <div class="field-group"><label for="bk-stime">Start Time</label><input id="bk-stime" type="time" class="input" value="09:00" required></div>
                <div class="field-group"><label for="bk-etime">End Time</label><input id="bk-etime" type="time" class="input" value="18:00" required></div>
              </div>
              <div class="form-grid-2">
                <div class="field-group"><label for="bk-qty">Quantity (max ${listing.quantity})</label><input id="bk-qty" type="number" min="1" max="${listing.quantity}" class="input" value="1" required></div>
                <div class="field-group">
                  <label for="bk-fulfill">Pickup / Delivery</label>
                  <select id="bk-fulfill" class="select">
                    <option value="pickup">Self Pickup (Free)</option>
                    ${listing.deliveryAvailable ? `<option value="delivery">Delivery (+${RH.Store.formatMoney(listing.deliveryFee)})</option>` : ''}
                  </select>
                </div>
              </div>
              <div class="field-group"><label for="bk-notes">Additional Notes</label><input id="bk-notes" class="input" placeholder="Handover timing or accessory notes..."></div>

              <div id="avail-feedback"></div>
              <div id="price-breakdown-box" class="price-breakdown"></div>

              <button type="submit" class="btn btn-primary btn-lg" id="bk-submit-btn">Send Booking Request</button>
            </form>
          </div>

          <div class="panel">
            <div class="panel-header"><h3>Owner Information</h3></div>
            <div style="display:flex;align-items:center;gap:12px;margin-bottom:12px;">
              ${RH.UI.avatarHTML(owner)}
              <div>
                <strong>${RH.UI.esc(owner ? owner.fullName : 'Host')}</strong>
                <div style="font-size:0.82rem;color:var(--text-muted);">${RH.UI.esc(owner ? (owner.businessName || owner.ownerType) : '')} · ⭐ ${Number(owner?.rating || 4.8).toFixed(1)}</div>
              </div>
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px;">
              ${owner?.verification?.identity ? '<span class="badge badge-blue">✓ ID Verified (Demo)</span>' : '<span class="badge badge-navy">ID Unverified</span>'}
              ${owner?.verification?.contact ? '<span class="badge badge-teal">✓ Contact Verified (Demo)</span>' : ''}
              ${owner?.verification?.business ? '<span class="badge badge-green">✓ Business Verified (Demo)</span>' : ''}
            </div>
            <button type="button" class="btn btn-outline btn-sm" id="det-msg-owner" style="width:100%;">💬 Message Owner</button>
          </div>
        </div>
      </div>`;

    // Gallery switching
    root.querySelectorAll('[data-thumb]').forEach(btn => {
      btn.onclick = () => {
        document.getElementById('main-gallery-img').src = images[Number(btn.dataset.thumb)];
        root.querySelectorAll('[data-thumb]').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
      };
    });

    // Wishlist, Compare, Report, Message
    document.getElementById('det-wish-btn').onclick = () => {
      if (!user) { window.location.href = 'renter-auth.html'; return; }
      const r = RH.Listings.toggleWishlist(user.id, listing.id);
      document.getElementById('det-wish-btn').textContent = r.added ? '♥ Saved' : '♡ Wishlist';
      RH.UI.toast(r.added ? 'Added to Wishlist!' : 'Removed from Wishlist.');
    };

    document.getElementById('det-cmp-btn').onclick = () => RH.UI.toggleCompare(listing.id);

    document.getElementById('det-rep-btn').onclick = () => {
      RH.UI.openModal('Report Listing', `
        <form id="rep-form" style="display:grid;gap:12px;">
          <div class="field-group"><label>Reason for Report</label><textarea id="rep-reason" class="textarea" required placeholder="Describe inaccurate info or policy violation..."></textarea></div>
          <button type="submit" class="btn btn-danger">Submit Report to Admin</button>
        </form>`);
      document.getElementById('rep-form').onsubmit = e => {
        e.preventDefault();
        RH.Store.update(st => {
          st.reports.unshift({
            id: RH.Store.uid('rep'),
            listingId: listing.id,
            reporterId: user ? user.id : 'guest',
            reason: document.getElementById('rep-reason').value.trim(),
            status: 'pending',
            createdAt: new Date().toISOString().slice(0, 10)
          });
        });
        RH.UI.closeModal();
        RH.UI.toast('Report submitted for Admin moderation.', 'success');
      };
    };

    document.getElementById('det-msg-owner').onclick = () => {
      if (!user) { RH.UI.toast('Please sign in as a Renter to message the owner.', 'error'); window.location.href = 'renter-auth.html'; return; }
      RH.UI.openModal(`Message ${owner ? owner.fullName : 'Owner'}`, `
        <form id="dm-form" style="display:grid;gap:12px;">
          <p style="margin:0;font-size:0.84rem;color:var(--text-muted);">Phone numbers &amp; emails stay masked until booking confirmation.</p>
          <textarea id="dm-txt" class="textarea" required placeholder="Ask about pickup time, accessories, or condition..."></textarea>
          <button type="submit" class="btn btn-primary">Send Message</button>
        </form>`);
      document.getElementById('dm-form').onsubmit = e => {
        e.preventDefault();
        RH.Messaging.sendMessage({ senderId: user.id, receiverId: listing.ownerId, listingId: listing.id, text: document.getElementById('dm-txt').value });
        RH.UI.closeModal();
        RH.UI.toast('Message sent! View replies in your Dashboard Messages tab.', 'success');
      };
    };

    // Availability Calendar widget
    const renderDetCalendar = () => {
      const y = calMonth.getFullYear();
      const m = calMonth.getMonth();
      const firstDay = new Date(y, m, 1).getDay();
      const daysInMonth = new Date(y, m + 1, 0).getDate();
      const monthName = calMonth.toLocaleString('en-US', { month: 'long', year: 'numeric' });
      const bookedMap = RH.Booking.getBookedDateMap(listing.id);
      const blocked = new Set(listing.blockedDates || []);

      let cells = '';
      for (let i = 0; i < firstDay; i++) cells += '<div class="cal-day empty"></div>';
      for (let d = 1; d <= daysInMonth; d++) {
        const ds = `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
        const isBooked = (bookedMap.get(ds) || 0) >= listing.quantity;
        const isBlocked = blocked.has(ds);
        const cls = isBooked ? 'booked' : isBlocked ? 'blocked' : 'available';
        cells += `<div class="cal-day ${cls}" style="min-height:48px;cursor:default;"><strong>${d}</strong><span style="font-size:0.68rem;">${isBooked ? 'Booked' : isBlocked ? 'Blocked' : 'Open'}</span></div>`;
      }
      document.getElementById('det-calendar').innerHTML = `
        <div class="calendar-header">
          <button type="button" class="btn btn-outline btn-sm" id="dc-prev">← Prev</button>
          <strong>${monthName}</strong>
          <button type="button" class="btn btn-outline btn-sm" id="dc-next">Next →</button>
        </div>
        <div class="calendar-grid">
          ${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(w => `<div class="cal-weekday">${w}</div>`).join('')}
          ${cells}
        </div>
        <div class="cal-legend">
          <span><i class="cal-dot" style="background:#BBF7D0;"></i>Available</span>
          <span><i class="cal-dot" style="background:#93C5FD;"></i>Booked</span>
          <span><i class="cal-dot" style="background:#FECDD3;"></i>Blocked</span>
        </div>`;
      document.getElementById('dc-prev').onclick = () => { calMonth = new Date(y, m - 1, 1); renderDetCalendar(); };
      document.getElementById('dc-next').onclick = () => { calMonth = new Date(y, m + 1, 1); renderDetCalendar(); };
    };
    renderDetCalendar();

    // Real-time Availability + Price Calculation
    const updateQuote = () => {
      const form = {
        startDate: document.getElementById('bk-start').value,
        endDate: document.getElementById('bk-end').value,
        startTime: document.getElementById('bk-stime').value,
        endTime: document.getElementById('bk-etime').value,
        quantity: Number(document.getElementById('bk-qty').value || 1),
        fulfillment: document.getElementById('bk-fulfill').value
      };

      const avail = RH.Booking.checkAvailability(listing.id, form.startDate, form.endDate, form.quantity);
      const fb = document.getElementById('avail-feedback');
      const submitBtn = document.getElementById('bk-submit-btn');

      if (!avail.available) {
        submitBtn.disabled = true;
        const altBtns = (avail.suggestions || []).map(sg =>
          `<button type="button" class="btn btn-outline btn-sm" data-use-alt="${sg.startDate}|${sg.endDate}" style="margin-top:6px;margin-right:6px;">Use ${sg.startDate} → ${sg.endDate}</button>`
        ).join('');
        fb.innerHTML = `<div class="alert alert-error" style="margin:0;">${RH.UI.esc(avail.reason)}<div>${altBtns}</div></div>`;
        fb.querySelectorAll('[data-use-alt]').forEach(b => {
          b.onclick = () => {
            const [s1, e1] = b.dataset.useAlt.split('|');
            document.getElementById('bk-start').value = s1;
            document.getElementById('bk-end').value = e1;
            updateQuote();
          };
        });
        document.getElementById('price-breakdown-box').innerHTML = '';
        return;
      }

      submitBtn.disabled = false;
      fb.innerHTML = `<div class="alert alert-success" style="margin:0;">✓ Dates available for Qty ${form.quantity}</div>`;
      const p = RH.Booking.calculatePrice(listing, form);
      document.getElementById('price-breakdown-box').innerHTML = `
        <div class="price-row"><span>Rental Charges (${RH.UI.esc(p.durationLabel)} × ${p.qty})</span><span>${RH.Store.formatMoney(p.rentalCharge)}</span></div>
        <div class="price-row"><span>Refundable Security Deposit</span><span>${RH.Store.formatMoney(p.deposit)}</span></div>
        <div class="price-row"><span>Delivery Fee</span><span>${RH.Store.formatMoney(p.deliveryFee)}</span></div>
        <div class="price-row"><span>Platform Fee (${p.platformFeePercent}%)</span><span>${RH.Store.formatMoney(p.platformFee)}</span></div>
        <div class="price-row"><span>Tax (${p.taxPercent}%)</span><span>${RH.Store.formatMoney(p.tax)}</span></div>
        <div class="price-row total"><span>Final Payable Total</span><span>${RH.Store.formatMoney(p.total)}</span></div>`;
    };

    ['bk-start', 'bk-end', 'bk-stime', 'bk-etime', 'bk-qty', 'bk-fulfill'].forEach(fid => {
      document.getElementById(fid).addEventListener('change', updateQuote);
    });
    updateQuote();

    document.getElementById('booking-form').addEventListener('submit', e => {
      e.preventDefault();
      if (!user) {
        RH.UI.toast('Please sign in as a Renter to send a booking request.', 'error');
        setTimeout(() => { window.location.href = 'renter-auth.html'; }, 800);
        return;
      }
      if (user.role !== 'renter') {
        RH.UI.toast('Only Renter accounts can book items. Please sign in with a Renter account.', 'error');
        return;
      }
      const res = RH.Booking.createBookingRequest(user.id, listing.id, {
        startDate: document.getElementById('bk-start').value,
        endDate: document.getElementById('bk-end').value,
        startTime: document.getElementById('bk-stime').value,
        endTime: document.getElementById('bk-etime').value,
        quantity: Number(document.getElementById('bk-qty').value || 1),
        fulfillment: document.getElementById('bk-fulfill').value,
        notes: document.getElementById('bk-notes').value
      });
      if (!res.ok) {
        RH.UI.toast(res.error, 'error');
        return;
      }
      RH.UI.toast('Booking request sent to owner! Track status in My Bookings.', 'success');
      setTimeout(() => { window.location.href = 'renter-dashboard.html#bookings'; }, 900);
    });
  });
})(window.RentalHub = window.RentalHub || {});
