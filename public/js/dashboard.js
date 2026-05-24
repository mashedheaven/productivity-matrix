/* ===== Dashboard Page ===== */
document.addEventListener('DOMContentLoaded', () => {
  // Sample incident data (from original app)
  const incidents = [
    { date:'15/03/2024', time:'07:22', service:'101', bus:'BUS2001X', zone:'North Depot', system:'Door', symptom:'Rear door sensor malfunction', status:'Exchange' },
    { date:'15/03/2024', time:'10:45', service:'205', bus:'BUS2034Y', zone:'North Depot', system:'Door', symptom:'Front door slow to open', status:'Exchange' },
    { date:'16/03/2024', time:'06:15', service:'312', bus:'BUS2087Z', zone:'East Depot', system:'Electrical', symptom:'Interior lights flickering', status:'Rectified' },
    { date:'16/03/2024', time:'08:30', service:'418', bus:'BUS2105A', zone:'East Depot', system:'Engine', symptom:'Unusual engine vibration at idle', status:'Rectified' },
    { date:'17/03/2024', time:'09:10', service:'507', bus:'BUS2156B', zone:'West Depot', system:'Brakes', symptom:'Brake pedal feels spongy', status:'Rectified' },
    { date:'17/03/2024', time:'14:00', service:'603', bus:'BUS2198C', zone:'West Depot', system:'HVAC', symptom:'AC not cooling rear section', status:'Rectified' }
  ];

  // Populate incident table
  const tbody = document.getElementById('incidentTableBody');
  incidents.forEach(inc => {
    const statusClass = inc.status === 'Rectified' ? 'color:var(--green)' : 'color:var(--orange)';
    tbody.innerHTML += `<tr>
      <td>${inc.date}</td><td>${inc.time}</td><td>${inc.service}</td><td>${inc.bus}</td>
      <td>${inc.zone}</td><td>${inc.system}</td><td>${inc.symptom}</td>
      <td style="${statusClass};font-weight:600">${inc.status}</td>
    </tr>`;
  });
  document.getElementById('totalIncidents').textContent = incidents.length;

  // Load employee count from sample data
  fetch('/data/sample_technicians.csv')
    .then(r => r.text())
    .then(data => {
      const rows = data.trim().split('\n').slice(1).filter(r => r.trim());
      document.getElementById('totalEmployees').textContent = rows.length;
      const depts = [...new Set(rows.map(r => r.split(',')[3]?.trim()))];
      document.getElementById('totalDepartments').textContent = depts.length;
    })
    .catch(() => {
      document.getElementById('totalEmployees').textContent = '25';
    });

  // Department Productivity Chart
  const deptCtx = document.getElementById('deptProductivityChart');
  if (deptCtx) {
    new Chart(deptCtx, {
      type: 'bar',
      data: {
        labels: ['Mechanical', 'Electrical', 'Body & Paint', 'Air-Con'],
        datasets: [{
          label: 'Productivity %',
          data: [82, 76, 88, 71],
          backgroundColor: [
            'rgba(108, 92, 231, 0.7)', 'rgba(9, 132, 227, 0.7)',
            'rgba(0, 206, 201, 0.7)', 'rgba(243, 156, 18, 0.7)'
          ],
          borderColor: [
            'rgb(108, 92, 231)', 'rgb(9, 132, 227)',
            'rgb(0, 206, 201)', 'rgb(243, 156, 18)'
          ],
          borderWidth: 2,
          borderRadius: 6,
          borderSkipped: false
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: true,
        plugins: { legend: { display: false } },
        scales: {
          y: { beginAtZero: true, max: 100, grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#8b90a5' } },
          x: { grid: { display: false }, ticks: { color: '#8b90a5' } }
        }
      }
    });
  }

  // Incident Distribution Chart
  const incCtx = document.getElementById('incidentChart');
  if (incCtx) {
    const systemCounts = {};
    incidents.forEach(i => { systemCounts[i.system] = (systemCounts[i.system] || 0) + 1; });
    new Chart(incCtx, {
      type: 'doughnut',
      data: {
        labels: Object.keys(systemCounts),
        datasets: [{
          data: Object.values(systemCounts),
          backgroundColor: ['rgba(108,92,231,0.8)', 'rgba(243,156,18,0.8)', 'rgba(0,206,201,0.8)'],
          borderColor: 'rgba(34,38,57,1)',
          borderWidth: 3
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: true,
        plugins: {
          legend: { position: 'bottom', labels: { color: '#8b90a5', padding: 16, usePointStyle: true } }
        },
        cutout: '65%'
      }
    });
  }
});
