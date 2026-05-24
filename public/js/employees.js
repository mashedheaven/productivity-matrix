/* ===== Employees Page ===== */
let currentPage = 1;
const rowsPerPage = 10;
let allRows = [];
let currentRows = [];

document.addEventListener('DOMContentLoaded', () => {
  loadCSV('/data/sample_technicians.csv');

  document.querySelectorAll('#employeeTable th[data-sort]').forEach(th => {
    th.addEventListener('click', () => sortTable(parseInt(th.dataset.sort)));
  });

  document.getElementById('searchInput').addEventListener('keyup', searchTable);
  document.getElementById('positionFilter').addEventListener('change', searchTable);
  document.getElementById('departmentFilter').addEventListener('change', searchTable);

  // CSV upload via drag-drop zone
  const zone = document.getElementById('csvUploadZone');
  const fileInput = document.getElementById('csvFileInput');
  if (zone) {
    zone.addEventListener('dragover', e => { e.preventDefault(); zone.style.borderColor = 'var(--accent)'; });
    zone.addEventListener('dragleave', () => { zone.style.borderColor = ''; });
    zone.addEventListener('drop', e => {
      e.preventDefault(); zone.style.borderColor = '';
      const file = e.dataTransfer.files[0];
      if (file && file.name.endsWith('.csv')) handleCSVFile(file);
    });
    fileInput.addEventListener('change', () => {
      if (fileInput.files[0]) handleCSVFile(fileInput.files[0]);
    });
  }
});

function handleCSVFile(file) {
  const reader = new FileReader();
  reader.onload = (e) => {
    const text = e.target.result;
    const rows = text.trim().split('\n').slice(1).filter(r => r.trim());
    allRows = rows.map(r => r.split(',').map(c => c.trim()).join(','));
    currentRows = [...allRows];
    currentPage = 1;
    populateFilters();
    renderTable();
  };
  reader.readAsText(file);
}

function loadCSV(url) {
  fetch(url)
    .then(r => r.text())
    .then(data => {
      const rows = data.trim().split('\n').slice(1).filter(r => r.trim());
      allRows = rows.map(r => r.split(',').map(c => c.trim()).join(','));
      currentRows = [...allRows];
      populateFilters();
      renderTable();
    })
    .catch(err => console.error('Error loading CSV:', err));
}

function populateFilters() {
  const posFilter = document.getElementById('positionFilter');
  const deptFilter = document.getElementById('departmentFilter');
  // Reset
  posFilter.innerHTML = '<option value="">All Positions</option>';
  deptFilter.innerHTML = '<option value="">All Departments</option>';

  const positions = [...new Set(allRows.map(r => r.split(',')[2]?.trim()).filter(Boolean))];
  const departments = [...new Set(allRows.map(r => r.split(',')[3]?.trim()).filter(Boolean))];

  positions.sort().forEach(p => {
    posFilter.innerHTML += `<option value="${p}">${p}</option>`;
  });
  departments.sort().forEach(d => {
    deptFilter.innerHTML += `<option value="${d}">${d}</option>`;
  });
}

function renderTable() {
  const tbody = document.getElementById('employeeTableBody');
  tbody.innerHTML = '';
  const start = (currentPage - 1) * rowsPerPage;
  const pageRows = currentRows.slice(start, start + rowsPerPage);

  pageRows.forEach(row => {
    const cols = row.split(',');
    const tr = document.createElement('tr');
    cols.forEach(col => {
      const td = document.createElement('td');
      td.textContent = col.trim();
      tr.appendChild(td);
    });
    tbody.appendChild(tr);
  });

  const pageCount = Math.max(1, Math.ceil(currentRows.length / rowsPerPage));
  document.getElementById('page_number').textContent = `Page ${currentPage} of ${pageCount}`;
  document.getElementById('btn_prev').disabled = currentPage <= 1;
  document.getElementById('btn_next').disabled = currentPage >= pageCount;
}

// Pagination
document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('btn_prev').addEventListener('click', () => {
    if (currentPage > 1) { currentPage--; renderTable(); }
  });
  document.getElementById('btn_next').addEventListener('click', () => {
    const pageCount = Math.ceil(currentRows.length / rowsPerPage);
    if (currentPage < pageCount) { currentPage++; renderTable(); }
  });
});

function searchTable() {
  const input = document.getElementById('searchInput').value.toUpperCase();
  const position = document.getElementById('positionFilter').value;
  const department = document.getElementById('departmentFilter').value;

  currentRows = allRows.filter(row => {
    const cols = row.split(',');
    const matchesSearch = !input || cols.some(c => c.toUpperCase().includes(input));
    const matchesPos = !position || cols[2]?.trim() === position;
    const matchesDept = !department || cols[3]?.trim() === department;
    return matchesSearch && matchesPos && matchesDept;
  });

  currentPage = 1;
  renderTable();
}

function sortTable(colIdx) {
  const isNumeric = currentRows.length > 0 && !isNaN(currentRows[0].split(',')[colIdx]);
  currentRows.sort((a, b) => {
    const va = a.split(',')[colIdx]?.trim() || '';
    const vb = b.split(',')[colIdx]?.trim() || '';
    if (isNumeric) return parseFloat(va) - parseFloat(vb);
    return va.localeCompare(vb);
  });
  currentPage = 1;
  renderTable();
}

function exportToCSV() {
  let csv = 'Name,Employee ID,Position,Department,Experience (Years),Phone Number,Email\n';
  currentRows.forEach(row => { csv += row + '\n'; });
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = 'employee_data.csv'; a.click();
  URL.revokeObjectURL(url);
}
