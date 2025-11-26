document.addEventListener('DOMContentLoaded', () => {
  const user       = getUser();
  const loginLink  = document.getElementById('loginLink');
  const regLink    = document.getElementById('regLink');
  const logoutLink = document.getElementById('logoutLink');
  const adminLink  = document.getElementById('adminLink');
  const reportsLink= document.getElementById('reportsLink');

  if (user) {
    loginLink?.classList.add('hidden');
    regLink?.classList.add('hidden');
    logoutLink?.classList.remove('hidden');
    if (user.role === 'admin') {
      adminLink?.classList.remove('hidden');
      reportsLink?.classList.remove('hidden');
    }
  }
  logoutLink?.addEventListener('click', (e) => {
    e.preventDefault();
    logout();
  });

  const geoStatus = document.getElementById('geoStatus');
  const listEl    = document.getElementById('storesList');
  const mapEl     = document.getElementById('map');

  let map;
  let userMarker;

  function escapeHtml(str) {
    return String(str ?? '')
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#39;');
  }

  function initMap(lat, lng) {
    if (map) return;
    map = L.map(mapEl).setView([lat, lng], 12);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap contributors'
    }).addTo(map);
  }

  function renderStores(stores) {
    if (!stores.length) {
      listEl.innerHTML = '<div class="card">Магазины не найдены</div>';
      return;
    }

    listEl.innerHTML = stores.map((s, idx) => `
      <div class="card">
        <strong>${idx + 1}. ${escapeHtml(s.name)}</strong>
        <div>${escapeHtml(s.address)}</div>
        ${s.phone ? `<div>Телефон: <a href="tel:${escapeHtml(s.phone)}">${escapeHtml(s.phone)}</a></div>` : ''}
        ${s.website ? `<div>Сайт: <a href="${escapeHtml(s.website)}" target="_blank" rel="noopener">Перейти</a></div>` : ''}
        ${s.distance_km != null ? `<div class="muted">Расстояние: ~${s.distance_km.toFixed(1)} км</div>` : ''}
      </div>
    `).join('');
  }

  function renderMarkers(stores) {
    if (!map) return;

    const bounds = [];

    stores.forEach((s) => {
      const lat = Number(s.latitude);
      const lng = Number(s.longitude);
      if (Number.isNaN(lat) || Number.isNaN(lng)) return;

      const marker = L.marker([lat, lng])
        .addTo(map)
        .bindPopup(`<strong>${escapeHtml(s.name)}</strong><br>${escapeHtml(s.address)}`);

      bounds.push([lat, lng]);
    });

    if (bounds.length) {
      map.fitBounds(bounds, { padding: [20, 20] });
    }
  }

  async function loadStoresWithGeo(lat, lng) {
    try {
      let url = '/api/bookstores';
      if (lat != null && lng != null) {
        url = `/api/bookstores/near?lat=${encodeURIComponent(lat)}&lng=${encodeURIComponent(lng)}&limit=20`;
      }
      const stores = await apiGet(url);
      renderStores(stores);
      renderMarkers(stores);
    } catch (e) {
      console.error(e);
      geoStatus.textContent = 'Ошибка загрузки данных о магазинах.';
      listEl.innerHTML = '<div class="card">Не удалось загрузить магазины</div>';
    }
  }

  if (!navigator.geolocation) {
    geoStatus.textContent = 'Браузер не поддерживает геолокацию. Показаны все магазины.';
    initMap(53.9, 27.56);
    loadStoresWithGeo(null, null);
    return;
  }

  navigator.geolocation.getCurrentPosition(
    async (pos) => {
      const lat = pos.coords.latitude;
      const lng = pos.coords.longitude;

      geoStatus.textContent = 'Показаны магазины рядом с вами.';
      initMap(lat, lng);

      userMarker = L.circleMarker([lat, lng], {
        radius: 6
      }).addTo(map).bindPopup('Вы здесь');

      await loadStoresWithGeo(lat, lng);
    },
    async (err) => {
      console.warn('Geolocation error', err);
      geoStatus.textContent = 'Геолокация недоступна. Показаны все магазины.';
      initMap(53.9, 27.56);
      await loadStoresWithGeo(null, null);
    },
    {
      enableHighAccuracy: true,
      timeout: 8000
    }
  );
});
