import React, { useEffect, useState, useCallback } from 'react';
import API_CONFIG from '../../config/api';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';

const fmtLKR = (n) => `LKR ${(Number(n) || 0).toLocaleString()}`;

const SuperAdminReportsPage = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const token = localStorage.getItem('adminToken') || localStorage.getItem('token');
  const headers = { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` };

  const fetchData = useCallback(async () => {
    try {
      const res = await fetch(`${API_CONFIG.API_URL}/super-admin/overview`, { headers });
      const json = await res.json();
      if (json.success) setData(json.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const kpis = data?.kpis || {};
  const breakdown = data?.revenueBreakdown || [];
  const teachers = data?.teacherPerformance || [];
  const students = data?.students || [];

  // Generate Executive Comprehensive PDF Report
  const generateComprehensiveReport = () => {
    const doc = new jsPDF();
    doc.setFillColor(36, 16, 68);
    doc.rect(0, 0, 210, 36, 'F');

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(18);
    doc.text('EDVORA Institute • Executive Master Report', 14, 18);
    doc.setFontSize(10);
    doc.text(`Generated: ${new Date().toLocaleDateString('en-GB')} | Scope: Academic & Financial Health`, 14, 28);

    doc.setTextColor(53, 32, 82);
    doc.setFontSize(12);
    doc.text('1. Executive Institutional Metrics', 14, 46);

    autoTable(doc, {
      startY: 52,
      head: [['Metric', 'Figure', 'Classification']],
      body: [
        ['Total Student Enrollment', String(kpis.totalStudents || 0), 'Active in curriculum'],
        ['Instructional Faculty (Teachers)', String(kpis.totalEmployees || 0), 'Permanent & visiting'],
        ['Active Subjects & Courses', String(kpis.activeSubjects || 0), 'Accredited curriculum'],
        ['Gross Monthly Revenue', fmtLKR(kpis.totalRevenue), 'Tuition + Admissions'],
        ['Total Expenditures', fmtLKR(kpis.totalExpenses), 'Operating + Salaries'],
        ['Net Institute Profit', fmtLKR(kpis.netProfit), `Net Margin: ${kpis.profitMargin}%`]
      ],
      theme: 'grid',
      headStyles: { fillColor: [109, 40, 217] }
    });

    const nextY = doc.lastAutoTable.finalY + 12;
    doc.text('2. Revenue Streams Breakdown', 14, nextY);

    autoTable(doc, {
      startY: nextY + 6,
      head: [['Source', 'Amount (LKR)']],
      body: breakdown.map((b) => [b.label, fmtLKR(b.amount)]),
      theme: 'grid',
      headStyles: { fillColor: [53, 32, 82] }
    });

    doc.save(`edvora-executive-master-report-${new Date().toISOString().slice(0, 10)}.pdf`);
  };

  // Export Excel Master Sheets
  const generateExcelReport = () => {
    const wb = XLSX.utils.book_new();

    const summaryData = [
      { Metric: 'Total Students', Value: kpis.totalStudents },
      { Metric: 'Total Faculty', Value: kpis.totalEmployees },
      { Metric: 'Total Revenue', Value: kpis.totalRevenue },
      { Metric: 'Total Expenses', Value: kpis.totalExpenses },
      { Metric: 'Net Profit', Value: kpis.netProfit },
      { Metric: 'Profit Margin %', Value: `${kpis.profitMargin}%` }
    ];
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(summaryData), 'Summary');

    if (teachers.length > 0) {
      const teacherData = teachers.map((t) => ({
        Name: t.name,
        Subjects: t.subjects.join(', '),
        Students: t.studentCount,
        Classes: t.classCount,
        EstimatedRevenue: t.estimatedRevenue,
        Status: t.status
      }));
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(teacherData), 'Faculty Performance');
    }

    if (students.length > 0) {
      const studentData = students.map((s) => ({
        ID: s.studentId,
        Name: s.name,
        Grade: s.grade,
        Stream: s.stream,
        Mobile: s.mobile || s.whatsappNumber,
        Status: s.registrationStatus
      }));
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(studentData), 'Students');
    }

    XLSX.writeFile(wb, `edvora-master-analytics-${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  if (loading) {
    return <div style={{ color: '#64748B', padding: '3rem', textAlign: 'center', fontWeight: 600 }}>Loading Reports Engine...</div>;
  }

  const reports = [
    {
      title: '📊 Executive Financial & P&L Statement',
      category: 'Financial',
      description: 'Monthly gross revenue, teacher payout ratios, operating expenses and net institutional profit margins.',
      formats: ['PDF', 'Excel'],
      action: generateComprehensiveReport
    },
    {
      title: '🎓 Student Enrollment & Demographic Census',
      category: 'Academic',
      description: 'Comprehensive roster of all students grouped by grade, stream, payment card status, and enrollment date.',
      formats: ['Excel', 'PDF'],
      action: generateExcelReport
    },
    {
      title: '👨‍🏫 Teacher Revenue & Student Allocation Matrix',
      category: 'Operational',
      description: 'Performance breakdown per instructor: student headcounts, class schedules, and estimated revenue generation.',
      formats: ['Excel', 'PDF'],
      action: generateExcelReport
    },
    {
      title: '⏱️ Daily Gate Attendance & Absenteeism Log',
      category: 'Attendance',
      description: 'Institutional check-in records, staff punctuality, and student absence frequency analysis.',
      formats: ['PDF', 'Excel'],
      action: generateComprehensiveReport
    }
  ];

  return (
    <div style={{ paddingBottom: '3rem' }}>
      {/* Header */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '1.75rem',
        flexWrap: 'wrap',
        gap: '1rem'
      }}>
        <div>
          <h2 style={{ fontSize: '1.4rem', fontWeight: 800, color: '#352052', margin: '0 0 0.25rem 0' }}>
            Executive Reports & Analytics Engine
          </h2>
          <p style={{ margin: 0, fontSize: '0.85rem', color: '#475569' }}>
            Instant single-click generation of formal PDF and Excel reports for financial auditors, academic boards, and executive review.
          </p>
        </div>

        <button
          onClick={generateComprehensiveReport}
          style={{
            padding: '0.65rem 1.35rem',
            background: '#8B5CF6',
            color: '#ffffff',
            border: 'none',
            borderRadius: '10px',
            fontWeight: 700,
            fontSize: '0.86rem',
            cursor: 'pointer',
            boxShadow: '0 4px 14px rgba(139, 92, 246, 0.35)',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            transition: 'all 0.2s ease'
          }}
          onMouseEnter={(e) => { e.currentTarget.style.background = '#6D28D9'; }}
          onMouseLeave={(e) => { e.currentTarget.style.background = '#8B5CF6'; }}
        >
          📄 Generate Master P&L Statement (PDF)
        </button>
      </div>

      {/* Reports Grid (Pure White Cards with Soft Lavender border) */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
        gap: '1.5rem',
        marginBottom: '2rem'
      }}>
        {reports.map((rep, idx) => (
          <div key={idx} style={{
            background: '#FFFFFF',
            border: '1px solid #EDE5F5',
            borderRadius: '16px',
            padding: '1.5rem',
            boxShadow: '0 4px 20px -2px rgba(36, 16, 68, 0.05)',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between'
          }}>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                <span style={{
                  fontSize: '0.74rem',
                  fontWeight: 700,
                  padding: '0.15rem 0.55rem',
                  borderRadius: '6px',
                  background: '#EDE5F5',
                  color: '#6D28D9'
                }}>
                  {rep.category}
                </span>
                <span style={{ fontSize: '0.74rem', color: '#64748B', fontWeight: 600 }}>
                  Ready to Export
                </span>
              </div>
              <h3 style={{ margin: '0 0 0.5rem 0', fontSize: '1.05rem', color: '#352052', fontWeight: 800 }}>
                {rep.title}
              </h3>
              <p style={{ margin: 0, fontSize: '0.82rem', color: '#475569', lineHeight: 1.5 }}>
                {rep.description}
              </p>
            </div>

            <div style={{ marginTop: '1.5rem', display: 'flex', gap: '0.65rem' }}>
              <button
                onClick={rep.action}
                style={{
                  flex: 1,
                  padding: '0.55rem 1rem',
                  background: '#8B5CF6',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '8px',
                  fontWeight: 700,
                  fontSize: '0.82rem',
                  cursor: 'pointer',
                  boxShadow: '0 2px 8px rgba(139, 92, 246, 0.3)',
                  transition: 'all 0.2s ease'
                }}
                onMouseEnter={(e) => { e.currentTarget.style.background = '#6D28D9'; }}
                onMouseLeave={(e) => { e.currentTarget.style.background = '#8B5CF6'; }}
              >
                📄 Export PDF
              </button>
              <button
                onClick={generateExcelReport}
                style={{
                  flex: 1,
                  padding: '0.55rem 1rem',
                  background: '#EDE5F5',
                  border: '1px solid #DDD2EB',
                  color: '#352052',
                  borderRadius: '8px',
                  fontWeight: 700,
                  fontSize: '0.82rem',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease'
                }}
                onMouseEnter={(e) => { e.currentTarget.style.background = '#dfd4ef'; }}
                onMouseLeave={(e) => { e.currentTarget.style.background = '#EDE5F5'; }}
              >
                📊 Export Excel
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default SuperAdminReportsPage;
