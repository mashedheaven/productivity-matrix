/* ===== SPA Router & Global App Logic ===== */
document.addEventListener('DOMContentLoaded', () => {
  const sidebar = document.getElementById('sidebar');
  const mainContent = document.getElementById('mainContent');
  const mobileMenuBtn = document.getElementById('mobileMenuBtn');
  const navLinks = document.querySelectorAll('.nav-link');
  const pages = document.querySelectorAll('.page');
  const pageTitle = document.getElementById('pageTitle');
  const timeEl = document.getElementById('currentTime');

  // Create overlay for mobile
  const overlay = document.createElement('div');
  overlay.className = 'sidebar-overlay';
  document.body.appendChild(overlay);

  // Titles map
  const titles = {
    dashboard: 'Dashboard',
    employees: 'Employee Directory',
    efficiency: 'Efficiency Report',
    settings: 'Settings'
  };

  // Route to page
  function navigate(page) {
    pages.forEach(p => p.classList.remove('active'));
    navLinks.forEach(l => l.classList.remove('active'));
    const target = document.getElementById('page-' + page);
    const link = document.querySelector(`[data-page="${page}"]`);
    if (target) target.classList.add('active');
    if (link) link.classList.add('active');
    pageTitle.textContent = titles[page] || 'Dashboard';
    closeMobileMenu();
  }

  // Hash-based routing
  function handleHash() {
    const hash = window.location.hash.replace('#', '') || 'dashboard';
    navigate(hash);
  }
  window.addEventListener('hashchange', handleHash);
  handleHash();

  // Nav link clicks
  navLinks.forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const page = link.dataset.page;
      window.location.hash = page;
    });
  });

  // Mobile menu
  function closeMobileMenu() {
    sidebar.classList.remove('open');
    overlay.classList.remove('active');
  }
  mobileMenuBtn.addEventListener('click', () => {
    sidebar.classList.toggle('open');
    overlay.classList.toggle('active');
  });
  overlay.addEventListener('click', closeMobileMenu);

  // Tabs (generic)
  document.querySelectorAll('.tab-bar').forEach(bar => {
    bar.querySelectorAll('.tab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const tabId = btn.dataset.tab;
        const parent = bar.parentElement;
        bar.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
        parent.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
        btn.classList.add('active');
        const panel = document.getElementById(tabId);
        if (panel) panel.classList.add('active');
      });
    });
  });

  // Clock
  function updateClock() {
    const now = new Date();
    timeEl.textContent = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  }
  updateClock();
  setInterval(updateClock, 30000);

  // Apply saved UI settings on load
  const savedFont = localStorage.getItem('pm_fontSize');
  if (savedFont) document.documentElement.style.fontSize = savedFont;
  const savedLH = localStorage.getItem('pm_lineHeight');
  if (savedLH) document.documentElement.style.setProperty('--line-height', savedLH);

  // Apply saved theme on load (prevent flash of wrong theme)
  const savedTheme = localStorage.getItem('pm_theme') || 'dark';
  if (savedTheme === 'light') {
    document.documentElement.setAttribute('data-theme', 'light');
  } else {
    document.documentElement.removeAttribute('data-theme');
  }
});
