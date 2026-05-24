/* ===== Efficiency Report Page ===== */
document.addEventListener('DOMContentLoaded', () => {
  // Sample maintenance orders
  const orders = [
    { center:'NDEP-A', location:'BUS2001X', order:'30010001', desc:'Drive belt replacement — alternator', start:'15/03/2024', finish:'15/03/2024', status:'TECO', type:'RCM1' },
    { center:'NDEP-A', location:'BUS2034Y', order:'30010002', desc:'Door mechanism overhaul — front', start:'15/03/2024', finish:'15/03/2024', status:'TECO', type:'BTS' },
    { center:'EDEP-B', location:'BUS2087Z', order:'30010003', desc:'Interior lighting circuit repair', start:'16/03/2024', finish:'16/03/2024', status:'TECO', type:'SC1' },
    { center:'EDEP-B', location:'BUS2105A', order:'30010004', desc:'Engine mount inspection & tighten', start:'16/03/2024', finish:'17/03/2024', status:'TECO', type:'RCM1' },
    { center:'WDEP-C', location:'BUS2156B', order:'30010005', desc:'Brake fluid flush & pad check', start:'17/03/2024', finish:'17/03/2024', status:'TECO', type:'BTS' },
    { center:'WDEP-C', location:'BUS2198C', order:'30010006', desc:'AC compressor recharge — rear', start:'17/03/2024', finish:'17/03/2024', status:'PCNF', type:'RCM1' },
    { center:'NDEP-A', location:'BUS2210D', order:'30010007', desc:'PM body section full inspection', start:'18/03/2024', finish:'18/03/2024', status:'TECO', type:'SC1' },
    { center:'EDEP-B', location:'BUS2245E', order:'30010008', desc:'Fuel cover latch replacement', start:'18/03/2024', finish:'18/03/2024', status:'TECO', type:'SC1' }
  ];

  // Sample work log
  const workLogs = [
    { code:'60101', name:'Rajesh Kumar', date:'15/03/2024', login:'07:50', logout:'17:30', orderNo:'30010001', desc:'Drive belt replacement', hours:'7.90', productivity:'79.55' },
    { code:'60102', name:'Mark Tan', date:'15/03/2024', login:'08:00', logout:'17:45', hours:'8.50', orderNo:'30010002', desc:'Door mechanism overhaul', productivity:'85.20' },
    { code:'60103', name:'Arjun Singh', date:'16/03/2024', login:'07:45', logout:'17:15', hours:'8.20', orderNo:'30010003', desc:'Lighting circuit repair', productivity:'91.30' },
    { code:'60104', name:'Daniel Lim', date:'16/03/2024', login:'08:10', logout:'17:40', hours:'7.90', orderNo:'30010004', desc:'Engine mount service', productivity:'72.10' },
    { code:'60105', name:'Farhan Ali', date:'17/03/2024', login:'07:55', logout:'17:50', hours:'9.00', orderNo:'30010005', desc:'Brake system service', productivity:'88.40' },
    { code:'60106', name:'Jason Ng', date:'17/03/2024', login:'08:00', logout:'17:00', hours:'7.50', orderNo:'30010006', desc:'AC compressor recharge', productivity:'68.90' }
  ];

  // Render maintenance orders table
  const orderTbody = document.getElementById('maintenanceTableBody');
  if (orderTbody) {
    orders.forEach(o => {
      orderTbody.innerHTML += `<tr><td>${o.center}</td><td>${o.location}</td><td>${o.order}</td><td>${o.desc}</td><td>${o.start}</td><td>${o.finish}</td><td>${o.status}</td><td><span style="color:var(--accent);font-weight:600">${o.type}</span></td></tr>`;
    });
  }

  // Render work log table
  const logTbody = document.getElementById('workLogTableBody');
  if (logTbody) {
    workLogs.forEach(w => {
      const prodColor = parseFloat(w.productivity) >= 80 ? 'var(--green)' : parseFloat(w.productivity) >= 70 ? 'var(--orange)' : 'var(--red)';
      logTbody.innerHTML += `<tr><td>${w.code}</td><td>${w.name}</td><td>${w.date}</td><td>${w.login}</td><td>${w.logout}</td><td>${w.orderNo}</td><td>${w.desc}</td><td>${w.hours}</td><td style="color:${prodColor};font-weight:700">${w.productivity}%</td></tr>`;
    });
  }

  // Order Type Chart
  const orderCtx = document.getElementById('orderTypeChart');
  if (orderCtx) {
    const typeCounts = {};
    orders.forEach(o => { typeCounts[o.type] = (typeCounts[o.type] || 0) + 1; });
    new Chart(orderCtx, {
      type: 'bar',
      data: {
        labels: Object.keys(typeCounts),
        datasets: [{
          label: 'Orders',
          data: Object.values(typeCounts),
          backgroundColor: ['rgba(108,92,231,0.7)', 'rgba(0,206,201,0.7)', 'rgba(243,156,18,0.7)'],
          borderColor: ['rgb(108,92,231)', 'rgb(0,206,201)', 'rgb(243,156,18)'],
          borderWidth: 2, borderRadius: 6, borderSkipped: false
        }]
      },
      options: {
        responsive: true, plugins: { legend: { display: false } },
        scales: {
          y: { beginAtZero: true, ticks: { stepSize: 1, color: '#8b90a5' }, grid: { color: 'rgba(255,255,255,0.05)' } },
          x: { grid: { display: false }, ticks: { color: '#8b90a5' } }
        }
      }
    });
  }

  // Productivity Distribution Chart
  const prodCtx = document.getElementById('productivityDistChart');
  if (prodCtx) {
    new Chart(prodCtx, {
      type: 'bar',
      data: {
        labels: workLogs.map(w => w.name.split(' ')[0]),
        datasets: [{
          label: 'Productivity %',
          data: workLogs.map(w => parseFloat(w.productivity)),
          backgroundColor: workLogs.map(w => {
            const v = parseFloat(w.productivity);
            if (v >= 80) return 'rgba(0,206,201,0.7)';
            if (v >= 70) return 'rgba(243,156,18,0.7)';
            return 'rgba(231,76,60,0.7)';
          }),
          borderRadius: 6, borderSkipped: false
        }]
      },
      options: {
        indexAxis: 'y', responsive: true,
        plugins: { legend: { display: false } },
        scales: {
          x: { beginAtZero: true, max: 100, grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#8b90a5' } },
          y: { grid: { display: false }, ticks: { color: '#8b90a5' } }
        }
      }
    });
  }
});
