document.addEventListener('DOMContentLoaded', async () => {
  const user        = getUser();
  const loginLink   = document.getElementById('loginLink');
  const regLink     = document.getElementById('regLink');
  const logoutLink  = document.getElementById('logoutLink');
  const adminLink   = document.getElementById('adminLink');
  const profileLink = document.getElementById('profileLink');

  if (!user) {
    location.href = '/login.html';
    return;
  }

  loginLink?.classList.add('hidden');
  regLink?.classList.add('hidden');
  logoutLink?.classList.remove('hidden');
  profileLink?.classList.remove('hidden');
  if (user.role === 'admin') adminLink?.classList.remove('hidden');

  logoutLink?.addEventListener('click', (e) => {
    e.preventDefault();
    logout();
  });

  const userInfoEl    = document.getElementById('userInfo');
  const userStatsEl   = document.getElementById('userStats');
  const wantListEl    = document.getElementById('wantList');
  const readingListEl = document.getElementById('readingList');
  const finishedListEl= document.getElementById('finishedList');

  function escapeHtml(str) {
    return String(str ?? '')
      .replaceAll('&','&amp;')
      .replaceAll('<','&lt;')
      .replaceAll('>','&gt;')
      .replaceAll('"','&quot;')
      .replaceAll("'",'&#39;');
  }

   function humanRole(role) {
     return role === 'admin' ? 'Администратор' : 'Пользователь';
    }

  try {
    const data = await apiGet('/api/me/summary');
    const { user: u, stats, lists } = data;

    const regDate = u.registration_date
      ? new Date(u.registration_date).toLocaleDateString('ru-RU')
      : '—';

    userInfoEl.innerHTML = `
      <h2>Личный кабинет</h2>
      <p><strong>Логин:</strong> ${escapeHtml(u.username)}</p>
      <p><strong>Email:</strong> ${escapeHtml(u.email)}</p>
      <p><strong>Роль:</strong> ${humanRole(u.role)}</p>
      <p><strong>Дата регистрации:</strong> ${regDate}</p>
    `;

    userStatsEl.innerHTML = `
      <h3>Активность</h3>
      <p>Оставлено отзывов: <strong>${stats.reviews_count}</strong></p>
      <p>Книг в списке: <strong>${stats.books_total}</strong></p>
      <p>
        Хочу прочитать: <strong>${stats.lists_counts.want}</strong> ·
        Читаю: <strong>${stats.lists_counts.reading}</strong> ·
        Прочитано: <strong>${stats.lists_counts.finished}</strong>
      </p>
    `;

    const renderList = (arr, container) => {
      if (!container) return;
      if (!arr || !arr.length) {
        container.innerHTML = '<div class="muted">Пока пусто</div>';
        return;
      }
      container.innerHTML = arr.map(item => `
        <div class="card">
          <a href="/book.html?book_id=${item.book_id}">
            ${escapeHtml(item.title)}
          </a>
          <div class="muted">
            Статус: ${item.status === 'want' ? 'хочу прочитать' :
                      item.status === 'reading' ? 'читаю' : 'прочитано'}
            · Год: ${item.publication_year ?? '—'}
          </div>
        </div>
      `).join('');
    };

    renderList(lists.want,      wantListEl);
    renderList(lists.reading,   readingListEl);
    renderList(lists.finished,  finishedListEl);

  } catch (e) {
    console.error(e);
    userInfoEl.innerHTML  = '<div class="card">Не удалось загрузить профиль</div>';
    userStatsEl.innerHTML = '';
  }
});
