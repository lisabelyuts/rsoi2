document.addEventListener('DOMContentLoaded', () => {
  const user       = getUser();
  const loginLink  = document.getElementById('loginLink');
  const regLink    = document.getElementById('regLink');
  const logoutLink = document.getElementById('logoutLink');

  const navAdmin   = document.getElementById('navAdmin');
  const navReports = document.getElementById('navReports');
  const navCabinet = document.getElementById('navCabinet');

  if (user) {
    loginLink?.classList.add('hidden');
    regLink?.classList.add('hidden');
    logoutLink?.classList.remove('hidden');

    navCabinet?.classList.remove('hidden');

    if (user.role === 'admin') {
      navAdmin?.classList.remove('hidden');
      navReports?.classList.remove('hidden');
    } else {
      navAdmin?.classList.add('hidden');
      navReports?.classList.add('hidden');
    }
  } else {

    logoutLink?.classList.add('hidden');
    navCabinet?.classList.add('hidden');
    navAdmin?.classList.add('hidden');
    navReports?.classList.add('hidden');
  }

  logoutLink?.addEventListener('click', (e) => {
    e.preventDefault();
    logout();
  });
});
