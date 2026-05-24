/* ===== Settings Page ===== */
document.addEventListener('DOMContentLoaded', () => {
  initMatrixSliders();
  initReportParams();
  initFileUpload();
  initUISettings();
  initAccount();
  initGenerateReport();
});

/* --- Matrix Sliders --- */
function initMatrixSliders() {
  const sliders = document.querySelectorAll('.matrix-slider');
  const totalEl = document.getElementById('matrixTotal');
  if (!sliders.length || !totalEl) return;

  // Load saved values
  let initTotal = 0;
  sliders.forEach((slider, i) => {
    const key = 'pm_slider' + (i + 1);
    const saved = localStorage.getItem(key);
    const valEl = document.getElementById('value' + (i + 1));
    if (saved !== null) {
      slider.value = saved;
      if (valEl) valEl.textContent = saved;
    }
    initTotal += parseInt(slider.value);

    slider.addEventListener('input', () => {
      let total = 0;
      sliders.forEach(s => { total += parseInt(s.value); });
      const val = parseInt(slider.value);
      if (total > 100) {
        slider.value = 100 - (total - val);
      }
      if (valEl) valEl.textContent = slider.value;
      // Recalculate
      let newTotal = 0;
      sliders.forEach(s => { newTotal += parseInt(s.value); });
      totalEl.textContent = 'Total: ' + newTotal;
      totalEl.style.color = newTotal === 100 ? '' : 'var(--orange)';
    });
  });
  totalEl.textContent = 'Total: ' + initTotal;

  document.getElementById('saveMatrixBtn')?.addEventListener('click', () => {
    sliders.forEach((slider, i) => {
      localStorage.setItem('pm_slider' + (i + 1), slider.value);
    });
    showToast('Matrix weights saved!');
  });
}

/* --- Report Parameters --- */
function initReportParams() {
  const fields = ['paramStartDate', 'paramQualityDays', 'paramSample'];
  fields.forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    const saved = localStorage.getItem('pm_' + id);
    if (saved) el.value = saved;
  });

  document.getElementById('saveParamsBtn')?.addEventListener('click', () => {
    const msg = document.getElementById('paramsMessage');
    let valid = true;
    fields.forEach(id => {
      const el = document.getElementById(id);
      if (el && el.value) {
        localStorage.setItem('pm_' + id, el.value);
      } else {
        valid = false;
      }
    });
    if (msg) {
      msg.textContent = valid ? 'Parameters saved!' : 'Please fill all fields.';
      msg.style.color = valid ? 'var(--green)' : 'var(--red)';
    }
  });
}

/* --- File Upload --- */
function initFileUpload() {
  const fileIds = ['componentReplacementFile', 'faultsReportFile', 'jobcardsFile', 'workshopProductivityFile'];
  const uploadMsg = document.getElementById('uploadMessage');

  fileIds.forEach(id => {
    const input = document.getElementById(id);
    const clearBtn = document.getElementById('clear' + id.charAt(0).toUpperCase() + id.slice(1));
    if (!input || !clearBtn) return;

    const saved = localStorage.getItem('pm_' + id);
    if (saved) {
      input.disabled = true;
      clearBtn.style.display = 'inline-flex';
    }

    clearBtn.addEventListener('click', () => {
      const filename = localStorage.getItem('pm_' + id);
      if (!filename) return;
      fetch('/delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ filename })
      })
      .then(r => r.json())
      .then(() => {
        localStorage.removeItem('pm_' + id);
        input.disabled = false;
        input.value = '';
        clearBtn.style.display = 'none';
        if (uploadMsg) uploadMsg.textContent = 'File cleared.';
      })
      .catch(() => {
        if (uploadMsg) { uploadMsg.textContent = 'Error clearing file.'; uploadMsg.style.color = 'var(--red)'; }
      });
    });
  });

  document.getElementById('uploadFilesBtn')?.addEventListener('click', () => {
    const formData = new FormData();
    let hasFiles = false;
    fileIds.forEach(id => {
      const input = document.getElementById(id);
      if (input && input.files[0]) {
        formData.append('files', input.files[0]);
        hasFiles = true;
      }
    });
    if (!hasFiles) {
      if (uploadMsg) { uploadMsg.textContent = 'No files selected.'; uploadMsg.style.color = 'var(--orange)'; }
      return;
    }

    fetch('/upload', { method: 'POST', body: formData })
      .then(r => r.json())
      .then(data => {
        if (data.files) {
          data.files.forEach(f => {
            const matchId = fileIds.find(id => {
              const input = document.getElementById(id);
              return input?.files[0]?.name === f.originalname;
            });
            if (matchId) {
              localStorage.setItem('pm_' + matchId, f.originalname);
              const input = document.getElementById(matchId);
              if (input) input.disabled = true;
              const clearBtn = document.getElementById('clear' + matchId.charAt(0).toUpperCase() + matchId.slice(1));
              if (clearBtn) clearBtn.style.display = 'inline-flex';
            }
          });
          if (uploadMsg) { uploadMsg.textContent = 'Files uploaded!'; uploadMsg.style.color = 'var(--green)'; }
        }
      })
      .catch(() => {
        if (uploadMsg) { uploadMsg.textContent = 'Upload failed.'; uploadMsg.style.color = 'var(--red)'; }
      });
  });
}

/* --- UI Settings --- */
function initUISettings() {
  const darkToggle = document.getElementById('darkModeToggle');
  const fontSlider = document.getElementById('fontSizeSlider');
  const fontVal = document.getElementById('fontSizeValue');
  const lhSlider = document.getElementById('lineHeightSlider');
  const lhVal = document.getElementById('lineHeightValue');

  // --- Dark Mode Toggle ---
  // Load saved theme (default is dark, so toggle OFF = dark)
  const savedTheme = localStorage.getItem('pm_theme') || 'dark';
  applyTheme(savedTheme);
  if (darkToggle) {
    // Toggle ON = dark mode, OFF = light mode
    darkToggle.checked = savedTheme === 'dark';
    darkToggle.addEventListener('change', () => {
      const theme = darkToggle.checked ? 'dark' : 'light';
      applyTheme(theme);
      localStorage.setItem('pm_theme', theme);
    });
  }

  // Load saved font/line-height
  if (localStorage.getItem('pm_fontSize')) {
    const size = localStorage.getItem('pm_fontSize');
    if (fontSlider) fontSlider.value = parseInt(size);
    if (fontVal) fontVal.textContent = size;
  }
  if (localStorage.getItem('pm_lineHeight')) {
    const lh = localStorage.getItem('pm_lineHeight');
    if (lhSlider) lhSlider.value = parseFloat(lh);
    if (lhVal) lhVal.textContent = lh;
  }

  fontSlider?.addEventListener('input', () => {
    const v = fontSlider.value + 'px';
    if (fontVal) fontVal.textContent = v;
    document.documentElement.style.fontSize = v;
    localStorage.setItem('pm_fontSize', v);
  });

  lhSlider?.addEventListener('input', () => {
    const v = lhSlider.value;
    if (lhVal) lhVal.textContent = v;
    document.documentElement.style.setProperty('--line-height', v);
    localStorage.setItem('pm_lineHeight', v);
  });
}

function applyTheme(theme) {
  if (theme === 'light') {
    document.documentElement.setAttribute('data-theme', 'light');
  } else {
    document.documentElement.removeAttribute('data-theme');
  }
  // Update Chart.js instances with new theme colors
  updateChartColors(theme);
}

function updateChartColors(theme) {
  const tickColor = theme === 'light' ? '#5a5f78' : '#8b90a5';
  const gridColor = theme === 'light' ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.05)';
  const legendColor = tickColor;
  const doughnutBorder = theme === 'light' ? 'rgba(255,255,255,1)' : 'rgba(34,38,57,1)';

  // Update all Chart.js instances
  if (typeof Chart === 'undefined') return;
  Chart.helpers.each(Chart.instances, (chart) => {
    if (!chart) return;

    // Update scales
    if (chart.options.scales) {
      Object.values(chart.options.scales).forEach(scale => {
        if (scale.ticks) scale.ticks.color = tickColor;
        if (scale.grid) scale.grid.color = gridColor;
      });
    }

    // Update legend
    if (chart.options.plugins?.legend?.labels) {
      chart.options.plugins.legend.labels.color = legendColor;
    }

    // Update doughnut/pie border colors
    if (chart.config.type === 'doughnut' || chart.config.type === 'pie') {
      chart.data.datasets.forEach(ds => {
        ds.borderColor = doughnutBorder;
      });
    }

    chart.update('none'); // 'none' prevents animation on theme change
  });
}

/* --- Account --- */
function initAccount() {
  const picInput = document.getElementById('profilePicInput');
  picInput?.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const avatar = document.getElementById('profileAvatar');
      if (avatar) { avatar.innerHTML = `<img src="${ev.target.result}" alt="Profile">`; }
    };
    reader.readAsDataURL(file);
  });

  document.getElementById('saveNameBtn')?.addEventListener('click', () => {
    const name = document.getElementById('userName')?.value;
    if (name) {
      localStorage.setItem('pm_userName', name);
      const sidebarName = document.getElementById('sidebarUserName');
      if (sidebarName) sidebarName.textContent = name;
      const initials = name.split(' ').map(w => w[0]).join('').substring(0, 2).toUpperCase();
      const sidebarAvatar = document.getElementById('sidebarAvatar');
      if (sidebarAvatar && !sidebarAvatar.querySelector('img')) sidebarAvatar.textContent = initials;
      showToast('Name updated!');
    }
  });

  // Load saved name
  const savedName = localStorage.getItem('pm_userName');
  if (savedName) {
    const nameInput = document.getElementById('userName');
    if (nameInput) nameInput.value = savedName;
    const sidebarName = document.getElementById('sidebarUserName');
    if (sidebarName) sidebarName.textContent = savedName;
  }

  document.getElementById('changePasswordBtn')?.addEventListener('click', () => {
    const newPw = document.getElementById('newPassword')?.value;
    const confirmPw = document.getElementById('confirmPassword')?.value;
    if (!newPw || !confirmPw) { showToast('Please fill all password fields.', true); return; }
    if (newPw !== confirmPw) { showToast('Passwords do not match.', true); return; }
    showToast('Password changed successfully!');
  });
}

/* --- Generate Report --- */
function initGenerateReport() {
  const btn = document.getElementById('generateReportBtn');
  const display = document.getElementById('timerDisplay');
  const downloadArea = document.getElementById('reportDownloadArea');
  if (!btn || !display) return;

  btn.addEventListener('click', () => {
    btn.disabled = true;
    btn.innerHTML = `
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="vertical-align:middle;margin-right:6px;animation:spin 1s linear infinite"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>
      Generating...`;
    display.textContent = 'Building PDF report...';
    display.style.color = 'var(--accent)';

    // Small delay to let UI update before heavy PDF work
    setTimeout(() => {
      try {
        const filename = generatePDFReport();
        btn.disabled = false;
        btn.innerHTML = `
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="vertical-align:middle;margin-right:6px"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>
          Generate PDF Report`;
        display.textContent = '✓ Report downloaded!';
        display.style.color = 'var(--green)';

        if (downloadArea) {
          downloadArea.innerHTML = `
            <p style="color:var(--text-secondary);font-size:13px;margin-bottom:4px">
              Saved as: <strong style="color:var(--text-primary)">${filename}</strong>
            </p>
            <p style="color:var(--text-muted);font-size:11px">
              Check your Downloads folder • ${new Date().toLocaleTimeString('en-US', { hour:'2-digit', minute:'2-digit' })}
            </p>`;
        }
      } catch (err) {
        console.error('PDF generation error:', err);
        btn.disabled = false;
        btn.innerHTML = `
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="vertical-align:middle;margin-right:6px"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>
          Generate PDF Report`;
        display.textContent = 'Error: ' + (err.message || 'Failed to generate report');
        display.style.color = 'var(--red)';
      }
    }, 100);
  });
}

/* --- Toast Notification --- */
function showToast(message, isError = false) {
  const existing = document.querySelector('.toast');
  if (existing) existing.remove();

  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.textContent = message;
  Object.assign(toast.style, {
    position: 'fixed', bottom: '24px', right: '24px', zIndex: '9999',
    padding: '14px 24px', borderRadius: '8px',
    background: isError ? 'var(--red)' : 'var(--accent)',
    color: '#fff', fontSize: '14px', fontWeight: '500',
    boxShadow: '0 8px 32px rgba(0,0,0,0.3)',
    animation: 'fadeIn 0.3s ease',
    cursor: 'pointer'
  });
  toast.addEventListener('click', () => toast.remove());
  document.body.appendChild(toast);
  setTimeout(() => toast.remove(), 3000);
}
