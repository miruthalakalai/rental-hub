/* ==========================================================================
   Rental Hub – Worldwide Cascading Location System
   Hierarchy: Country -> State -> District -> Area
   Resets all dependent fields whenever a parent level changes.
   ========================================================================== */
(function (RH) {
  RH.LOCATION_TREE = {
    'India': {
      'Tamil Nadu': {
        'Chennai': ['Adyar', 'Anna Nagar', 'Gopalapuram', 'OMR Perungudi', 'T. Nagar', 'Velachery'],
        'Coimbatore': ['RS Puram', 'Gandhipuram', 'Peelamedu', 'Saibaba Colony'],
        'Madurai': ['Mattuthavani', 'KK Nagar', 'Anna Nagar', 'Goripalayam'],
        'Tiruchirappalli': ['Thillai Nagar', 'Srirangam', 'Cantonment'],
        'Salem': ['Fairlands', 'Hasthampatti', 'Five Roads']
      },
      'Karnataka': {
        'Bengaluru': ['Indiranagar', 'Koramangala', 'Whitefield', 'Jayanagar', 'HSR Layout'],
        'Mysuru': ['Vijayanagar', 'Gokulam', 'Saraswathipuram'],
        'Mangaluru': ['Bejai', 'Kadri', 'Hampankatta']
      },
      'Kerala': {
        'Kochi': ['Edappally', 'Kakkanad', 'Fort Kochi', 'MG Road'],
        'Thiruvananthapuram': ['Technopark', 'Kowdiar', 'Vazhuthacaud'],
        'Kozhikode': ['Beach Road', 'Mavoor Road', 'Nadakkavu']
      },
      'Maharashtra': {
        'Mumbai': ['Bandra West', 'Andheri West', 'Powai', 'Lower Parel'],
        'Pune': ['Koregaon Park', 'Hinjewadi', 'Kothrud', 'Viman Nagar'],
        'Nagpur': ['Dharampeth', 'Civil Lines', 'Sitabuldi']
      },
      'Telangana': {
        'Hyderabad': ['HITEC City', 'Gachibowli', 'Banjara Hills', 'Jubilee Hills'],
        'Warangal': ['Hanamkonda', 'Kazipet']
      },
      'Delhi NCR': {
        'New Delhi': ['Connaught Place', 'Hauz Khas', 'Saket', 'Dwarka'],
        'Gurugram': ['Cyber City', 'DLF Phase 4', 'Sohna Road'],
        'Noida': ['Sector 18', 'Sector 62', 'Sector 137']
      }
    },
    'USA': {
      'California': {
        'San Francisco': ['Mission District', 'SoMa', 'Marina', 'Sunset'],
        'Los Angeles': ['Santa Monica', 'Hollywood', 'Downtown LA', 'Venice'],
        'San Diego': ['La Jolla', 'Gaslamp Quarter', 'Pacific Beach']
      },
      'New York': {
        'New York City': ['Manhattan', 'Midtown', 'SoHo', 'Upper East Side'],
        'Brooklyn': ['Williamsburg', 'DUMBO', 'Park Slope']
      },
      'Texas': {
        'Austin': ['Downtown', 'South Congress', 'Domain'],
        'Dallas': ['Uptown', 'Deep Ellum', 'Oak Lawn']
      }
    },
    'UK': {
      'England': {
        'London': ['Clerkenwell', 'Islington', 'Shoreditch', 'Kensington', 'Camden'],
        'Manchester': ['Deansgate', 'Northern Quarter', 'Salford Quays'],
        'Birmingham': ['Edgbaston', 'Jewellery Quarter', 'City Centre']
      },
      'Scotland': {
        'Edinburgh': ['Old Town', 'New Town', 'Leith'],
        'Glasgow': ['West End', 'Merchant City']
      }
    },
    'Australia': {
      'New South Wales': {
        'Sydney': ['Surry Hills', 'Bondi', 'CBD', 'Parramatta'],
        'Newcastle': ['Hamilton', 'The Junction']
      },
      'Victoria': {
        'Melbourne': ['Fitzroy', 'Southbank', 'St Kilda', 'Carlton'],
        'Geelong': ['Waterfront', 'Newtown']
      },
      'Queensland': {
        'Brisbane': ['South Bank', 'New Farm', 'Fortitude Valley'],
        'Gold Coast': ['Surfers Paradise', 'Broadbeach']
      }
    }
  };

  RH.Location = {
    getCountries() {
      return Object.keys(RH.LOCATION_TREE);
    },

    getStates(country) {
      if (!country || !RH.LOCATION_TREE[country]) return [];
      return Object.keys(RH.LOCATION_TREE[country]);
    },

    getDistricts(country, state) {
      if (!country || !state || !RH.LOCATION_TREE[country] || !RH.LOCATION_TREE[country][state]) return [];
      return Object.keys(RH.LOCATION_TREE[country][state]);
    },

    getAreas(country, state, district) {
      if (!country || !state || !district) return [];
      return (RH.LOCATION_TREE[country]?.[state]?.[district]) || [];
    },

    /**
     * Binds Country -> State -> District -> Area (areaEl optional).
     * Automatically clears and resets all dependent fields when parent changes.
     */
    bindCascade({ countryEl, stateEl, districtEl, areaEl = null, initial = {}, anyLabel = 'All' }) {
      if (!countryEl || !stateEl || !districtEl) return;

      const fillSelect = (el, items, placeholder, selectedVal) => {
        if (!el) return;
        el.innerHTML = '';
        const opt0 = document.createElement('option');
        opt0.value = '';
        opt0.textContent = placeholder;
        el.appendChild(opt0);
        items.forEach(item => {
          const opt = document.createElement('option');
          opt.value = item;
          opt.textContent = item;
          if (selectedVal && selectedVal === item) opt.selected = true;
          el.appendChild(opt);
        });
      };

      const refreshStates = (c, s) => {
        fillSelect(stateEl, this.getStates(c), `${anyLabel} States`, s);
        stateEl.disabled = !c;
      };

      const refreshDistricts = (c, s, d) => {
        fillSelect(districtEl, this.getDistricts(c, s), `${anyLabel} Districts`, d);
        districtEl.disabled = !s;
      };

      const refreshAreas = (c, s, d, a) => {
        if (!areaEl) return;
        fillSelect(areaEl, this.getAreas(c, s, d), `${anyLabel} Areas`, a);
        areaEl.disabled = !d;
      };

      fillSelect(countryEl, this.getCountries(), `${anyLabel} Countries`, initial.country || '');
      refreshStates(initial.country || '', initial.state || '');
      refreshDistricts(initial.country || '', initial.state || '', initial.district || '');
      refreshAreas(initial.country || '', initial.state || '', initial.district || '', initial.area || '');

      countryEl.addEventListener('change', () => {
        const c = countryEl.value;
        refreshStates(c, '');
        refreshDistricts('', '', '');
        refreshAreas('', '', '', '');
      });

      stateEl.addEventListener('change', () => {
        const c = countryEl.value;
        const s = stateEl.value;
        refreshDistricts(c, s, '');
        refreshAreas('', '', '', '');
      });

      districtEl.addEventListener('change', () => {
        const c = countryEl.value;
        const s = stateEl.value;
        const d = districtEl.value;
        refreshAreas(c, s, d, '');
      });
    },

    formatPlace(obj) {
      return [obj.area, obj.district, obj.state, obj.country].filter(Boolean).join(', ');
    }
  };
})(window.RentalHub = window.RentalHub || {});
