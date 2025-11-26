document.addEventListener('DOMContentLoaded', async () => {
  const user = getUser();
  if (!user || user.role !== 'admin') {
    location.href = '/';
    return;
  }

  const logoutLink = document.getElementById('logoutLink');
  logoutLink?.addEventListener('click', (e) => {
    e.preventDefault();
    logout();
  });

  function formatDateISOToRu(dateStr) {
    const d = new Date(dateStr);
    if (Number.isNaN(d.getTime())) return dateStr;

    const day   = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year  = String(d.getFullYear()).slice(-2);

    return `${day}.${month}.${year}`;
  }

  function renderSummary(summary) {
    const container = document.getElementById('summaryCards');
    if (!container) return;

    const items = [
      {
        label: 'Количество пользователей',
        value: summary.users_count ?? '—'
      },
      {
        label: 'Количество книг',
        value: summary.books_count ?? '—'
      },
      {
        label: 'Количество оставленных комментариев',
        value: summary.reviews_count ?? '—'
      },
      {
        label: 'Средний рейтинг',
        value:
          summary.avg_rating != null && !Number.isNaN(summary.avg_rating)
            ? Number(summary.avg_rating).toFixed(2)
            : '—'
      }
    ];

    container.innerHTML = items
      .map(
        (item) => `
        <div class="summary-row">
          <span class="summary-label">${item.label}:</span>
          <span class="summary-value">${item.value}</span>
        </div>
      `
      )
      .join('');
  }

  let summary, genres, days;
  try {
    summary = await apiGet('/api/reports/summary');
    genres  = await apiGet('/api/reports/genres-stats');
    days    = await apiGet('/api/reports/reviews-by-day?days=30');
  } catch (e) {
    console.error('Ошибка загрузки отчётов', e);
    const root = document.getElementById('reportsRoot');
    if (root) root.innerHTML = '<div class="card">Не удалось загрузить отчёты</div>';
    return;
  }

  renderSummary(summary);

  document.getElementById('downloadCsv')?.addEventListener('click', async () => {
    try {
      const res  = await fetch('/api/reports/summary/csv', { headers: authHeader() });
      if (!res.ok) throw new Error('bad status');
      const blob = await res.blob();
      const url  = URL.createObjectURL(blob);
      const a    = document.createElement('a');
      a.href = url;
      a.download = 'summary.csv';
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      console.error(e);
      alert('Не удалось скачать CSV');
    }
  });

  const BAR_COLOR   = 'rgba(249, 115, 22, 0.85)';  
  const LINE_COLOR  = 'rgba(251, 146, 60, 1)';
  const FILL_COLOR  = 'rgba(251, 146, 60, 0.18)';
  const GRID_COLOR  = 'rgba(148, 163, 184, 0.25)';
  const TICK_COLOR  = '#e5e7eb';

  function renderBarChart(id, labels, values, title) {
    const canvas = document.getElementById(id);
    if (!canvas) return;

    new Chart(canvas, {
      type: 'bar',
      data: {
        labels,
        datasets: [{
          label: title,
          data: values,
          backgroundColor: BAR_COLOR,
          borderRadius: 6,
          borderWidth: 0
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: 'rgba(15,23,42,0.9)',
            titleColor: '#e5e7eb',
            bodyColor:  '#f9fafb',
            padding: 10
          }
        },
        scales: {
          x: {
            ticks: { color: TICK_COLOR },
            grid:  { display: false }
          },
          y: {
            ticks: { color: TICK_COLOR, stepSize: 1 },
            grid:  { color: GRID_COLOR },
            beginAtZero: true
          }
        }
      }
    });
  }

  function renderLineChart(id, labels, values, title) {
    const canvas = document.getElementById(id);
    if (!canvas) return;

    new Chart(canvas, {
      type: 'line',
      data: {
        labels,
        datasets: [{
          label: title,
          data: values,
          borderColor: LINE_COLOR,
          backgroundColor: FILL_COLOR,
          tension: 0.35,
          pointRadius: 4,
          pointHoverRadius: 6
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: 'rgba(15,23,42,0.9)',
            titleColor: '#e5e7eb',
            bodyColor:  '#f9fafb',
            padding: 10
          }
        },
        scales: {
          x: {
            ticks: { color: TICK_COLOR },
            grid:  { color: GRID_COLOR }
          },
          y: {
            ticks: { color: TICK_COLOR, stepSize: 1 },
            grid:  { color: GRID_COLOR },
            beginAtZero: true
          }
        }
      }
    });
  }

  const genresWithBooks = (genres || []).filter(
    (g) => (g.books_count ?? 0) > 0
  );

  renderBarChart(
    'chartGenres',
    genresWithBooks.map(g => g.genre_name),
    genresWithBooks.map(g => g.books_count),
    'Книги по жанрам'
  );

  const dailyLabels = (days || []).map(d => formatDateISOToRu(d.label));
  const dailyValues = (days || []).map(d => d.reviews_count);

  renderLineChart(
    'chartDailyReviews',
    dailyLabels,
    dailyValues,
    'Отзывы по дням'
  );
});
