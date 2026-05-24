/* ===== PDF Report Generator ===== */

/**
 * Generates a comprehensive PDF report containing all dashboard data,
 * chart snapshots, and data tables from the Productivity Matrix app.
 * Uses jsPDF + jspdf-autotable for client-side PDF generation.
 */
function generatePDFReport() {
  // Temporarily show all pages/tabs so hidden charts can be captured
  const allPages = document.querySelectorAll('.page');
  const allPanels = document.querySelectorAll('.tab-panel');
  const savedPageStates = [];
  const savedPanelStates = [];
  allPages.forEach(p => { savedPageStates.push(p.style.display); p.style.display = 'block'; });
  allPanels.forEach(p => { savedPanelStates.push(p.style.display); p.style.display = 'block'; });

  // eslint-disable-next-line no-undef
  if (!window.jspdf) {
    throw new Error('jsPDF library failed to load. Check your internet connection and refresh the page.');
  }
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });

  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const margin = 14;
  const contentW = pageW - margin * 2;
  let y = margin;

  // Color palette matching the app theme
  const colors = {
    bg: [15, 17, 23],
    cardBg: [34, 38, 57],
    accent: [108, 92, 231],
    green: [0, 206, 201],
    blue: [9, 132, 227],
    orange: [243, 156, 18],
    red: [231, 76, 60],
    textPrimary: [232, 234, 240],
    textSecondary: [139, 144, 165],
    border: [46, 51, 72]
  };

  // --- Helper Functions ---

  function addPageBackground() {
    doc.setFillColor(...colors.bg);
    doc.rect(0, 0, pageW, pageH, 'F');
  }

  function ensureSpace(needed) {
    if (y + needed > pageH - margin) {
      doc.addPage();
      addPageBackground();
      y = margin;
    }
  }

  function drawSectionHeader(title) {
    ensureSpace(16);
    // Accent bar
    doc.setFillColor(...colors.accent);
    doc.roundedRect(margin, y, 4, 10, 1, 1, 'F');
    doc.setTextColor(...colors.textPrimary);
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text(title, margin + 8, y + 7.5);
    y += 16;
  }

  function drawStatBox(x, w, label, value, color) {
    // Card background
    doc.setFillColor(...colors.cardBg);
    doc.roundedRect(x, y, w, 22, 3, 3, 'F');
    // Color indicator
    doc.setFillColor(...color);
    doc.roundedRect(x + 6, y + 5, 3, 12, 1.5, 1.5, 'F');
    // Value
    doc.setTextColor(...colors.textPrimary);
    doc.setFontSize(16);
    doc.setFont('helvetica', 'bold');
    doc.text(String(value), x + 14, y + 11);
    // Label
    doc.setTextColor(...colors.textSecondary);
    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    doc.text(label, x + 14, y + 18);
  }

  function addChart(canvasId, title, x, targetW, targetH) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;

    ensureSpace(targetH + 14);

    // Card background
    doc.setFillColor(...colors.cardBg);
    doc.roundedRect(x, y, targetW, targetH + 10, 3, 3, 'F');

    // Title
    doc.setTextColor(...colors.textSecondary);
    doc.setFontSize(9);
    doc.setFont('helvetica', 'bold');
    doc.text(title, x + 6, y + 7);

    // Chart image
    try {
      const imgData = canvas.toDataURL('image/png', 1.0);
      doc.addImage(imgData, 'PNG', x + 4, y + 10, targetW - 8, targetH - 4);
    } catch (e) {
      doc.setTextColor(...colors.textSecondary);
      doc.setFontSize(8);
      doc.text('Chart could not be captured', x + 10, y + targetH / 2 + 5);
    }
  }

  function buildTableFromDOM(tableId) {
    const table = document.getElementById(tableId);
    if (!table) return { head: [], body: [] };

    const head = [];
    const headerRow = table.querySelector('thead tr');
    if (headerRow) {
      headerRow.querySelectorAll('th').forEach(th => {
        head.push(th.textContent.trim());
      });
    }

    const body = [];
    table.querySelectorAll('tbody tr').forEach(tr => {
      const row = [];
      tr.querySelectorAll('td').forEach(td => {
        row.push(td.textContent.trim());
      });
      if (row.length > 0) body.push(row);
    });

    return { head: [head], body };
  }

  function addTable(tableId, title) {
    const { head, body } = buildTableFromDOM(tableId);
    if (body.length === 0) return;

    drawSectionHeader(title);

    // eslint-disable-next-line no-undef
    doc.autoTable({
      startY: y,
      head: head,
      body: body,
      margin: { left: margin, right: margin },
      theme: 'plain',
      styles: {
        font: 'helvetica',
        fontSize: 7.5,
        textColor: colors.textPrimary,
        cellPadding: { top: 3, right: 4, bottom: 3, left: 4 },
        lineColor: colors.border,
        lineWidth: 0.2,
        overflow: 'linebreak',
        fillColor: false
      },
      headStyles: {
        fillColor: colors.cardBg,
        textColor: colors.textSecondary,
        fontStyle: 'bold',
        fontSize: 7,
        halign: 'left'
      },
      alternateRowStyles: {
        fillColor: [26, 29, 39]
      },
      columnStyles: {},
      didDrawPage: function () {
        // no-op
      },
      willDrawPage: function (data) {
        // Only draw background on new pages the table overflows onto
        if (data.pageNumber > 1) {
          addPageBackground();
        }
      }
    });

    y = doc.lastAutoTable.finalY + 8;
  }

  // Also build employee table from all loaded CSV data
  function addEmployeeTable() {
    // Try to get data from the global allRows array (employees.js)
    if (typeof allRows === 'undefined' || !allRows || allRows.length === 0) return;

    drawSectionHeader('Employee Directory');

    const head = [['Name', 'Employee ID', 'Position', 'Department', 'Experience (Yrs)', 'Phone', 'Email']];
    const body = allRows.map(row => row.split(',').map(c => c.trim()));

    doc.autoTable({
      startY: y,
      head: head,
      body: body,
      margin: { left: margin, right: margin },
      theme: 'plain',
      styles: {
        font: 'helvetica',
        fontSize: 7,
        textColor: colors.textPrimary,
        cellPadding: { top: 2.5, right: 3, bottom: 2.5, left: 3 },
        lineColor: colors.border,
        lineWidth: 0.2,
        overflow: 'linebreak',
        fillColor: false
      },
      headStyles: {
        fillColor: colors.cardBg,
        textColor: colors.textSecondary,
        fontStyle: 'bold',
        fontSize: 7
      },
      alternateRowStyles: {
        fillColor: [26, 29, 39]
      },
      willDrawPage: function (data) {
        if (data.pageNumber > 1) {
          addPageBackground();
        }
      }
    });

    y = doc.lastAutoTable.finalY + 8;
  }

  // --- Build Report ---

  // Page 1 – Cover / Summary
  addPageBackground();

  // Header gradient bar
  doc.setFillColor(...colors.accent);
  doc.roundedRect(margin, y, contentW, 30, 4, 4, 'F');

  // Overlay gradient effect
  doc.setFillColor(138, 122, 241);
  doc.roundedRect(margin + contentW * 0.5, y, contentW * 0.5, 30, 0, 4, 'F');

  // Title text
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(22);
  doc.setFont('helvetica', 'bold');
  doc.text('Productivity Matrix Report', margin + 10, y + 14);

  // Subtitle
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  const now = new Date();
  const dateStr = now.toLocaleDateString('en-GB', {
    day: '2-digit', month: 'long', year: 'numeric'
  });
  const timeStr = now.toLocaleTimeString('en-US', {
    hour: '2-digit', minute: '2-digit'
  });
  doc.text(`Generated on ${dateStr} at ${timeStr}`, margin + 10, y + 22);

  // User name on the right
  const userName = localStorage.getItem('pm_userName') || 'Manager';
  doc.setFontSize(9);
  doc.text(`Prepared by: ${userName}`, pageW - margin - 10, y + 22, { align: 'right' });

  y += 38;

  // Summary Stats
  drawSectionHeader('Overview');

  const totalEmployees = document.getElementById('totalEmployees')?.textContent || '—';
  const avgProductivity = document.getElementById('avgProductivity')?.textContent || '—';
  const totalIncidents = document.getElementById('totalIncidents')?.textContent || '—';
  const totalDepartments = document.getElementById('totalDepartments')?.textContent || '—';

  const boxW = (contentW - 12) / 4;
  drawStatBox(margin, boxW, 'Total Technicians', totalEmployees, colors.blue);
  drawStatBox(margin + boxW + 4, boxW, 'Avg Productivity', avgProductivity, colors.green);
  drawStatBox(margin + (boxW + 4) * 2, boxW, 'Recent Incidents', totalIncidents, colors.orange);
  drawStatBox(margin + (boxW + 4) * 3, boxW, 'Departments', totalDepartments, colors.accent);
  y += 30;

  // Dashboard Charts side-by-side
  drawSectionHeader('Dashboard Charts');
  const chartH = 55;
  const chartW = (contentW - 8) / 2;
  addChart('deptProductivityChart', 'Productivity by Department', margin, chartW, chartH);
  addChart('incidentChart', 'Incident Distribution', margin + chartW + 8, chartW, chartH);
  y += chartH + 16;

  // Incident Table
  addTable('incidentTable', 'Recent Incident Reports');

  // Efficiency Charts
  drawSectionHeader('Efficiency Charts');
  ensureSpace(chartH + 16);
  addChart('orderTypeChart', 'Maintenance Orders by Type', margin, chartW, chartH);
  addChart('productivityDistChart', 'Productivity Distribution', margin + chartW + 8, chartW, chartH);
  y += chartH + 16;

  // Maintenance Orders Table
  addTable('maintenanceTable', 'Maintenance Orders');

  // Work Log Table
  addTable('workLogTable', 'Technician Work Log');

  // Employee Directory
  addEmployeeTable();

  // --- Footer on each page ---
  const totalPages = doc.internal.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    // Reapply background (in case didDrawPage didn't fire for first page)
    if (i === 1) {
      // First page bg already applied
    }
    // Footer line
    doc.setDrawColor(...colors.border);
    doc.setLineWidth(0.3);
    doc.line(margin, pageH - 10, pageW - margin, pageH - 10);
    // Footer text
    doc.setTextColor(...colors.textSecondary);
    doc.setFontSize(7);
    doc.setFont('helvetica', 'normal');
    doc.text('Productivity Matrix — Confidential Report', margin, pageH - 6);
    doc.text(`Page ${i} of ${totalPages}`, pageW - margin, pageH - 6, { align: 'right' });
  }

  // Restore page/tab visibility
  allPages.forEach((p, i) => { p.style.display = savedPageStates[i]; });
  allPanels.forEach((p, i) => { p.style.display = savedPanelStates[i]; });

  // Save & download
  const filename = `Productivity_Report_${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}.pdf`;
  doc.save(filename);

  return filename;
}
