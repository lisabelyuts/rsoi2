const PLACEHOLDER =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(`
  <svg xmlns="http://www.w3.org/2000/svg" width="200" height="300">
    <rect width="200" height="300" fill="#f4f4f5"/>
    <rect x="20" y="20" width="160" height="260" rx="10" ry="10" fill="#e5e7eb"/>
    <text x="100" y="155" text-anchor="middle" font-family="Arial" font-size="14" fill="#9ca3af">NO COVER</text>
  </svg>`);

document.addEventListener('DOMContentLoaded', () => {
  const user       = getUser();
  const loginLink  = document.getElementById('loginLink');
  const regLink    = document.getElementById('regLink');
  const logoutLink = document.getElementById('logoutLink');
  const adminLink  = document.getElementById('adminLink');
  const profileLink= document.getElementById('profileLink');
  const reportsLink = document.getElementById('reportsLink');

  const catalogNav    = document.getElementById('catalogNav');
  const topBooksNav   = document.getElementById('topBooksNav');
  const topAuthorsNav = document.getElementById('topAuthorsNav');

  const catalogSection    = document.getElementById('catalogSection');
  const topBooksSection   = document.getElementById('topBooksSection');
  const topAuthorsSection = document.getElementById('topAuthorsSection');

  const list           = document.getElementById('list');
  const sortSelect     = document.getElementById('sortSelect');
  const searchInput    = document.getElementById('searchInput');
  const genreFilter    = document.getElementById('genreFilter');
  const compareBtn     = document.getElementById('compareBtn');
  const compareSection = document.getElementById('compareSection');
  const compareResult  = document.getElementById('compareResult');

  const topBooksEl   = document.getElementById('topBooks');
  const topAuthorsEl = document.getElementById('topAuthors');

  if (user) {
  loginLink?.classList.add('hidden');
  regLink?.classList.add('hidden');
  logoutLink?.classList.remove('hidden');
  profileLink?.classList.remove('hidden');
  if (user.role === 'admin') {
    adminLink?.classList.remove('hidden');
    reportsLink?.classList.remove('hidden');
  }
}

  if (user) {
    loginLink?.classList.add('hidden');
    regLink?.classList.add('hidden');
    logoutLink?.classList.remove('hidden');
    profileLink?.classList.remove('hidden');
    if (user.role === 'admin') adminLink?.classList.remove('hidden');
  }
  logoutLink?.addEventListener('click', (e) => { e.preventDefault(); logout(); });

  if (!list) return;

  function escapeHtml(str) {
    return String(str ?? '')
      .replaceAll('&','&amp;')
      .replaceAll('<','&lt;')
      .replaceAll('>','&gt;')
      .replaceAll('"','&quot;')
      .replaceAll("'",'&#39;');
  }

  async function loadGenres() {
    if (!genreFilter) return;
    try {
      const genres = await apiGet('/api/genres');
      genreFilter.innerHTML = `
        <option value="">Все жанры</option>
        ${genres.map(g =>
          `<option value="${g.genre_id}">${escapeHtml(g.genre_name)}</option>`
        ).join('')}
      `;
    } catch (e) {
      console.error('Не удалось загрузить жанры', e);
    }
  }

  const selectedIds = new Set();

  function updateCompareBtn() {
    if (!compareBtn) return;
    const count = selectedIds.size;
    compareBtn.disabled = count < 2;
    compareBtn.textContent = count
      ? `Сравнить выбранные (${count})`
      : 'Сравнить выбранные';
    if (count < 2 && compareSection) {
      compareSection.classList.add('hidden');
    }
  }

  async function loadBooks() {
    try {
      let sort = null, order = null;
      if (sortSelect && sortSelect.value) {
        [sort, order] = sortSelect.value.split('-'); 
      }

      const qs = new URLSearchParams();

      if (sort)  qs.set('sort', sort);
      if (order) qs.set('order', order);

      const q = searchInput?.value?.trim();
      if (q) qs.set('q', q);

      const g = genreFilter?.value;
      if (g) qs.set('genre_id', g);

      const url = '/api/books' + (qs.toString() ? `?${qs.toString()}` : '');
      const books = await apiGet(url);

      list.innerHTML = books.map(b => {
        const src  = (b.cover_url && String(b.cover_url).trim()) ? b.cover_url : PLACEHOLDER;
        const year = (b.publication_year ?? '—');
        const avg  = (b.avg_rating ?? '-');
        const cnt  = (b.reviews_count ?? 0);
        const checked = selectedIds.has(b.book_id) ? 'checked' : '';

        return `
          <div class="book-tile">
            <label style="font-size: 13px; display:block; margin-bottom:4px;">
              <input type="checkbox"
                     class="cmp-checkbox"
                     data-id="${b.book_id}"
                     ${checked} />
              В сравнение
            </label>
            <a href="/book.html?book_id=${b.book_id}">
              <img class="tile-cover" loading="lazy" decoding="async"
                   src="${src}"
                   alt="Обложка: ${escapeHtml(b.title)}"
                   referrerpolicy="no-referrer" crossorigin="anonymous"
                   onerror="this.onerror=null;this.src='${PLACEHOLDER}'" />
            </a>
            <h3><a href="/book.html?book_id=${b.book_id}">${escapeHtml(b.title)}</a></h3>
            <div class="muted">Год: ${year}</div>
            <div class="muted">Средняя оценка: <span class="badge">${avg}</span> · Отзывов: ${cnt}</div>
          </div>
        `;
      }).join('');

      updateCompareBtn();
    } catch (e) {
      console.error(e);
      list.innerHTML = `<div class="card">Не удалось загрузить список книг</div>`;
    }
  }

  let topBooksLoaded = false;

  async function loadTopBooks() {
    if (!topBooksEl) return;
    try {
      const top = await apiGet('/api/reports/top-books?limit=10');
      if (!top.length) {
        topBooksEl.innerHTML = '<div class="card">Пока нет оцененных книг</div>';
        topBooksLoaded = true;
        return;
      }
      topBooksEl.innerHTML = top.map((b, idx) => `
        <div class="card">
          <strong>${idx + 1}. 
            <a href="/book.html?book_id=${b.book_id}">
              ${escapeHtml(b.title)}
            </a>
          </strong>
          <div>Средняя оценка: ${b.avg_rating ?? '-'} · Отзывов: ${b.reviews_count}</div>
        </div>
      `).join('');
      topBooksLoaded = true;
    } catch (e) {
      console.error(e);
      topBooksEl.innerHTML = '<div class="card">Не удалось загрузить топ книг</div>';
      topBooksLoaded = true;
    }
  }

  let topAuthorsLoaded = false;

  async function loadTopAuthors() {
    if (!topAuthorsEl) return;
    try {
      const top = await apiGet('/api/reports/top-authors?limit=5');
      if (!top.length) {
        topAuthorsEl.innerHTML = '<li>Пока нет авторов с отзывами</li>';
        topAuthorsLoaded = true;
        return;
      }
      topAuthorsEl.innerHTML = top.map((a, idx) => `
        <li>
          <strong>${idx + 1}. 
            <a href="#" data-author-name="${escapeHtml(a.full_name)}">
              ${escapeHtml(a.full_name)}
            </a>
          </strong>
          — ср. оценка: ${a.avg_rating ?? '-'},
          книг: ${a.books_count}, отзывов: ${a.reviews_count}
        </li>
      `).join('');
      topAuthorsLoaded = true;
    } catch (e) {
      console.error(e);
      topAuthorsEl.innerHTML = '<li>Не удалось загрузить топ авторов</li>';
      topAuthorsLoaded = true;
    }
  }

  function showSection(section) {
    catalogSection?.classList.add('hidden');
    topBooksSection?.classList.add('hidden');
    topAuthorsSection?.classList.add('hidden');

    if (section === 'catalog') {
      catalogSection?.classList.remove('hidden');
    } else if (section === 'topBooks') {
      topBooksSection?.classList.remove('hidden');
      if (!topBooksLoaded) loadTopBooks();
    } else if (section === 'topAuthors') {
      topAuthorsSection?.classList.remove('hidden');
      if (!topAuthorsLoaded) loadTopAuthors();
    }
  }

  catalogNav?.addEventListener('click', (e) => {
    e.preventDefault();
    showSection('catalog');
  });

  topBooksNav?.addEventListener('click', (e) => {
    e.preventDefault();
    showSection('topBooks');
  });

  topAuthorsNav?.addEventListener('click', (e) => {
    e.preventDefault();
    showSection('topAuthors');
  });

  sortSelect?.addEventListener('change', () => {
    loadBooks();
  });

  genreFilter?.addEventListener('change', () => {
    loadBooks();
  });

  let searchTimer;
  searchInput?.addEventListener('input', () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      loadBooks();
    }, 300);
  });

  list.addEventListener('change', (e) => {
    const cb = e.target.closest('.cmp-checkbox');
    if (!cb) return;
    const id = Number(cb.dataset.id);
    if (!id) return;

    if (cb.checked) {
      selectedIds.add(id);
    } else {
      selectedIds.delete(id);
    }
    updateCompareBtn();
  });

  topAuthorsEl?.addEventListener('click', (e) => {
    const link = e.target.closest('a[data-author-name]');
    if (!link) return;
    e.preventDefault();

    const name = link.getAttribute('data-author-name');
    if (!name) return;

    if (searchInput) {
      searchInput.value = name;
    }

    showSection('catalog');
    loadBooks();
  });

  compareBtn?.addEventListener('click', async () => {
  if (selectedIds.size < 2) {
    alert('Выберите минимум две книги для сравнения');
    return;
  }

  const ids = Array.from(selectedIds);
  const qs = new URLSearchParams();
  qs.set('ids', ids.join(','));

  console.log('Клик по "Сравнить выбранные". IDs =', ids);

  try {
    const items = await apiGet('/api/books/compare?' + qs.toString());
    console.log('Ответ /api/books/compare:', items);

    if (!compareResult || !compareSection) {
      console.error('compareResult или compareSection не найдены в DOM');
      alert('Вёрстка для сравнения (compareSection/compareResult) не найдена.');
      return;
    }

    if (!items.length) {
      compareResult.innerHTML = '<div>Не удалось получить данные для сравнения</div>';
    } else {
      compareResult.innerHTML = `
        <div style="overflow-x:auto;">
          <table border="1" cellpadding="6" cellspacing="0">
            <thead>
              <tr>
                <th>Название</th>
                <th>Год</th>
                <th>Авторы</th>
                <th>Жанры</th>
                <th>Рейтинг</th>
                <th>Отзывов</th>
              </tr>
            </thead>
            <tbody>
              ${items.map(b => `
                <tr>
                  <td><a href="/book.html?book_id=${b.book_id}">${escapeHtml(b.title)}</a></td>
                  <td>${b.publication_year ?? '—'}</td>
                  <td>${escapeHtml(b.authors || '—')}</td>
                  <td>${escapeHtml(b.genres || '—')}</td>
                  <td>${b.avg_rating ?? '-'}</td>
                  <td>${b.reviews_count ?? 0}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `;
    }

    compareSection.classList.remove('hidden');

    compareSection.scrollIntoView({ behavior: 'smooth', block: 'start' });

  } catch (e) {
    console.error('Ошибка при сравнении:', e);
    if (compareResult && compareSection) {
      compareResult.innerHTML = '<div>Ошибка при сравнении книг (подробности в консоли)</div>';
      compareSection.classList.remove('hidden');
      compareSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      alert('Ошибка при сравнении книг (подробности в консоли)');
    }
  }
});

  (async () => {
    await loadGenres();
    await loadBooks();

    const params  = new URLSearchParams(window.location.search);
    const section = params.get('section');

    if (section === 'topBooks') {
      showSection('topBooks');
    } else if (section === 'topAuthors') {
      showSection('topAuthors');
    } else {
      showSection('catalog');
    }
  })();
});

