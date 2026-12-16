import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';

export function exportApplicationsToExcel(applications, filename = 'applications_report.xlsx') {
  const rows = applications.map((app) => ({
    'Application ID': app.application_number,
    Name: app.name,
    'Applicant ID': app.applicant_id,
    Gender: app.gender,
    'Play Time': app.play_time,
    Phone: app.phone || '',
    Email: app.email || '',
    'Additional Info': app.additional_info || '',
    Status: app.status,
    'Registration Date': app.registration_date,
    'Registration Time': app.registration_time,
  }));

  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Applications');
  XLSX.writeFile(workbook, filename);
}

export function exportApplicationsToPDF(applications, title = 'Applications Report') {
  const doc = new jsPDF({ orientation: 'landscape' });
  doc.setFontSize(16);
  doc.text(title, 14, 16);
  doc.setFontSize(10);
  doc.text(`Generated: ${new Date().toLocaleString('en-GB', { timeZone: 'Asia/Phnom_Penh' })} (Asia/Phnom_Penh)`, 14, 23);

  autoTable(doc, {
    startY: 28,
    head: [['App ID', 'Name', 'Applicant ID', 'Gender', 'Play Time', 'Date', 'Time', 'Status']],
    body: applications.map((app) => [
      app.application_number,
      app.name,
      app.applicant_id,
      app.gender,
      app.play_time,
      app.registration_date,
      app.registration_time,
      app.status,
    ]),
    styles: { fontSize: 8 },
    headStyles: { fillColor: [91, 33, 182] },
  });

  doc.save(`${title.toLowerCase().replace(/\s+/g, '_')}.pdf`);
}

export function exportSingleApplicationPDF(app) {
  const doc = new jsPDF();
  doc.setFontSize(18);
  doc.setTextColor(91, 33, 182);
  doc.text('CV Application Record', 14, 20);

  doc.setFontSize(11);
  doc.setTextColor(40, 40, 40);
  const rows = [
    ['Application ID', app.application_number],
    ['Name', app.name],
    ['Applicant ID', app.applicant_id],
    ['Gender', app.gender],
    ['Play Time', app.play_time],
    ['Status', app.status],
    ['Registration Date', app.registration_date],
    ['Registration Time', app.registration_time],
  ];

  autoTable(doc, {
    startY: 28,
    body: rows,
    theme: 'grid',
    columnStyles: {
      0: { fontStyle: 'bold', cellWidth: 50, fillColor: [245, 243, 255] },
    },
  });

  doc.save(`${app.application_number}.pdf`);
}
