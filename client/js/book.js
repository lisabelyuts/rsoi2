document.addEventListener('DOMContentLoaded', async () => {
  const user       = getUser();
  const loginLink  = document.getElementById('loginLink');
  const regLink    = document.getElementById('regLink');
  const logoutLink = document.getElementById('logoutLink');
  const adminLink  = document.getElementById('adminLink');
  const profileLink = document.getElementById('profileLink');

if (user) {
  loginLink?.classList.add('hidden');
  regLink?.classList.add('hidden');
  logoutLink?.classList.remove('hidden');
  profileLink?.classList.remove('hidden');
  if (user.role === 'admin') adminLink?.classList.remove('hidden');
}
  logoutLink?.addEventListener('click', (e) => {
    e.preventDefault();
    logout();
  });

  const params  = new URLSearchParams(location.search);
  const book_id = Number(params.get('book_id'));
  if (!book_id) {
    console.warn('book_id не указан в URL');
    return;
  }

  const userBookBlock     = document.getElementById('userBookBlock');
  const statusSelect      = document.getElementById('userBookStatus');
  const saveUserBookBtn   = document.getElementById('saveUserBookBtn');
  const removeUserBookBtn = document.getElementById('removeUserBookBtn');

  if (!user) {
    userBookBlock?.classList.add('hidden');
    return;
  } else {
    userBookBlock?.classList.remove('hidden');
  }

  async function loadUserBookStatus() {
    try {
      const list = await apiGet('/api/user/books'); 
      const item = list.find(it => it.book_id === book_id);

      if (item) {
        statusSelect.value = item.status || 'want';
        removeUserBookBtn.classList.remove('hidden');
      } else {
        statusSelect.value = 'want';
        removeUserBookBtn.classList.add('hidden');
      }
    } catch (e) {
      console.error('Не удалось загрузить список книг пользователя', e);
    }
  }

  saveUserBookBtn?.addEventListener('click', async () => {
    try {
      const status = statusSelect.value || 'want';
      await apiSend('/api/user/books', 'POST', { book_id, status });
      alert('Книга сохранена в вашем списке');
      await loadUserBookStatus();
    } catch (e) {
      console.error(e);
      alert('Не удалось сохранить книгу в списке');
    }
  });

  removeUserBookBtn?.addEventListener('click', async () => {
    if (!confirm('Удалить книгу из вашего списка?')) return;
    try {
      await apiSend(`/api/user/books/${book_id}`, 'DELETE');
      alert('Книга удалена из вашего списка');
      await loadUserBookStatus();
    } catch (e) {
      console.error(e);
      alert('Не удалось удалить книгу из списка');
    }
  });

  await loadUserBookStatus();
});
