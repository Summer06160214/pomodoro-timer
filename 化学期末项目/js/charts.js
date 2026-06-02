let knowledgeChart, errorTypeChart, masteryChart;

function initCharts() {
  Chart.defaults.font.family = "'Inter', -apple-system, BlinkMacSystemFont, sans-serif";
  Chart.defaults.color = '#334155';
}

function renderKnowledgeDistribution(distribution, containerId) {
  const ctx = document.getElementById(containerId);
  if (!ctx) return;

  if (knowledgeChart) knowledgeChart.destroy();

  const labels = Object.keys(distribution);
  const data = Object.values(distribution);
  const colors = generateColors(labels.length);

  knowledgeChart = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels,
      datasets: [{
        data,
        backgroundColor: colors,
        borderWidth: 2,
        borderColor: '#ffffff'
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'right',
          labels: { boxWidth: 14, font: { size: 12 } }
        },
        title: {
          display: true,
          text: 'Knowledge Point Distribution',
          font: { size: 14, weight: '600' }
        }
      }
    }
  });
}

function renderErrorTypeStats(stats, containerId) {
  const ctx = document.getElementById(containerId);
  if (!ctx) return;

  if (errorTypeChart) errorTypeChart.destroy();

  const sorted = Object.entries(stats).sort((a, b) => b[1] - a[1]);
  const labels = sorted.map(([k, _]) => k);
  const data = sorted.map(([_, v]) => v);

  errorTypeChart = new Chart(ctx, {
    type: 'bar',
    data: {
      labels,
      datasets: [{
        label: 'Error Count',
        data,
        backgroundColor: '#dc2626',
        borderRadius: 4,
        borderSkipped: false
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      indexAxis: 'y',
      plugins: {
        legend: { display: false },
        title: {
          display: true,
          text: 'Error Type Frequency',
          font: { size: 14, weight: '600' }
        }
      },
      scales: {
        x: { beginAtZero: true, ticks: { stepSize: 1 } },
        y: { ticks: { font: { size: 11 } } }
      }
    }
  });
}

function renderUnitMastery(unitMastery, containerId) {
  const ctx = document.getElementById(containerId);
  if (!ctx) return;

  if (masteryChart) masteryChart.destroy();

  const unitNames = Object.keys(AP_CHEMISTRY_TOPICS);
  const labels = unitNames.map(u => u.replace('Unit ', 'U'));
  // If backend didn't send unit_mastery, show all as 0 to indicate "no data" instead of fake 100
  const hasData = unitMastery && Object.keys(unitMastery).length > 0;
  const data = unitNames.map(u => {
    if (hasData) return unitMastery[u] ?? 0;
    return 0;
  });

  masteryChart = new Chart(ctx, {
    type: 'radar',
    data: {
      labels,
      datasets: [{
        label: 'Estimated Mastery (%)',
        data,
        backgroundColor: 'rgba(37, 99, 235, 0.2)',
        borderColor: '#2563eb',
        borderWidth: 2,
        pointBackgroundColor: '#2563eb'
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        title: {
          display: true,
          text: 'Unit Mastery Map',
          font: { size: 14, weight: '600' }
        }
      },
      scales: {
        r: {
          beginAtZero: true,
          max: 100,
          ticks: { stepSize: 20 }
        }
      }
    }
  });
}

function generateColors(count) {
  const palette = [
    '#dc2626', '#ea580c', '#d97706', '#65a30d', '#059669',
    '#0891b2', '#2563eb', '#7c3aed', '#db2777', '#be123c'
  ];
  const colors = [];
  for (let i = 0; i < count; i++) {
    colors.push(palette[i % palette.length]);
  }
  return colors;
}
