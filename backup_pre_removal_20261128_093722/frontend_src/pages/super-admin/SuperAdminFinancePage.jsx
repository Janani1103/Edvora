import React, { useEffect, useState, useCallback } from 'react';
import API_CONFIG from '../../config/api';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';

const fmtLKR = (n) => `LKR ${(Number(n) || 0).toLocaleString()}`;

const SuperAdminFinancePage = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const token = localStorage.getItem('adminToken') || localStorage.getItem('token');

  const fetchData = useCallback(async () => {
    try {
      const res = await fetch(`${API_CONFIG.API_URL}/super-admin/overview`, {
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        }
      });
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
  const trend = data?.monthlyTrend || [];
  const teachers = data?.teacherPerformance || [];

  // Export Executive PDF Report
  const handleExportPDF = () => {
    const doc = new jsPDF();
    doc.setFillColor(36, 16, 68); // Royal Dark Violet
    doc.rect(0, 0, 210, 35, 'F');

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(18);
    doc.text('EDVORA • Executive P&L Statement', 14, 18);
    doc.setFontSize(10);
    doc.text(`Generated on: ${new Date().toLocaleDateString('en-GB')} | Owner Confidential`, 14, 28);

    doc.setTextColor(53, 32, 82);
    doc.setFontSize(12);
    doc.text('1. Financial Health Summary', 14, 45);

    autoTable(doc, {
      startY: 50,
      head: [['Metric', 'Financial Value', 'Notes']],
      body: [
        ['Gross Total Revenue', fmtLKR(kpis.totalRevenue), 'Class fees, admission, ID cards'],
        ['Total Expenses & Outflows', fmtLKR(kpis.totalExpenses), 'Operating, supplies & staff salaries'],
        ['Net Profit', fmtLKR(kpis.netProfit), `Net profit margin of ${kpis.profitMargin}%`],
        ['Staff / Teacher Salary Ratio', `${kpis.salaryRatio || 0}%`, 'Share of revenue paid to staff'],
        ['Overdue Receivables', fmtLKR(kpis.unpaidAmount), `${kpis.unpaidStudentsCount} students pending fees`]
      ],
      theme: 'grid',
      headStyles: { fillColor: [109, 40, 217] }
    });

    const nextY = doc.lastAutoTable.finalY + 12;
    doc.text('2. Revenue by Source', 14, nextY);

    autoTable(doc, {
      startY: nextY + 5,
      head: [['Source', 'Amount (LKR)']],
      body: breakdown.map((b) => [b.label, fmtLKR(b.amount)]),
      theme: 'grid',
      headStyles: { fillColor: [53, 32, 82] }
    });

    doc.save(`edvora-executive-pl-${new Date().toISOString().slice(0, 10)}.pdf`);
  };

  // Export Excel Report
  const handleExportExcel = () => {
    const summaryRows = [
      { Metric: 'Gross Total Revenue', Value: kpis.totalRevenue },
      { Metric: 'Total Expenses', Value: kpis.totalExpenses },
      { Metric: 'Net Profit', Value: kpis.netProfit },
      { Metric: 'Profit Margin %', Value: `${kpis.profitMargin}%` },
      { Metric: 'Salary Ratio %', Value: `${kpis.salaryRatio || 0}%` },
      { Metric: 'Overdue Receivables', Value: kpis.unpaidAmount }
    ];

    const wb = XLSX.utils.book_new();
    const ws1 = XLSX.utils.json_to_sheet(summaryRows);
    XLSX.utils.book_append_sheet(wb, ws1, 'P&L Summary');

    const ws2 = XLSX.utils.json_to_sheet(breakdown);
    XLSX.utils.book_append_sheet(wb, ws2, 'Revenue Breakdown');

    const ws3 = XLSX.utils.json_to_sheet(trend);
    XLSX.utils.book_append_sheet(wb, ws3, 'Monthly Trend');

    XLSX.writeFile(wb, `edvora-finance-report-${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  if (loading) {
    return <div style={{ color: '#64748B', padding: '3rem 1rem', textAlign: 'center', fontWeight: 600 }}>Loading Financial Control Data...</div>;
  }

  return (
    <div>
      {/* Action Header */}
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
            Executive Financial & Profit Control
          </h2>
          <p style={{ margin: 0, fontSize: '0.85rem', color: '#475569' }}>
            Owner's statement, salary payouts ratio, overdue student fees & formal P&L exports.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          <button
            onClick={handleExportPDF}
            style={{
              padding: '0.65rem 1.25rem',
              background: '#8B5CF6',
              color: '#ffffff',
              border: 'none',
              borderRadius: '10px',
              fontWeight: 700,
              fontSize: '0.84rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              boxShadow: '0 4px 14px rgba(139, 92, 246, 0.35)',
              transition: 'all 0.2s ease'
            }}
            onMouseEnter={(e) => { e.currentTarget.style.background = '#6D28D9'; }}
            onMouseLeave={(e) => { e.currentTarget.style.background = '#8B5CF6'; }}
          >
            📄 Export P&L (PDF)
          </button>
          <button
            onClick={handleExportExcel}
            style={{
              padding: '0.65rem 1.25rem',
              background: '#EDE5F5',
              border: '1px solid #ddd2eb',
              color: '#352052',
              borderRadius: '10px',
              fontWeight: 700,
              fontSize: '0.84rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              transition: 'all 0.2s ease'
            }}
            onMouseEnter={(e) => { e.currentTarget.style.background = '#dfd4ef'; }}
            onMouseLeave={(e) => { e.currentTarget.style.background = '#EDE5F5'; }}
          >
            📊 Export Data (Excel)
          </button>
        </div>
      </div>

      {/* Main Stats Grid */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
        gap: '1.25rem',
        marginBottom: '2rem'
      }}>
        {/* Gross Revenue */}
        <div style={{
          background: '#FFFFFF',
          border: '1px solid #EDE5F5',
          borderRadius: '16px',
          padding: '1.4rem',
          boxShadow: '0 4px 20px -2px rgba(36, 16, 68, 0.05)'
        }}>
          <div style={{ fontSize: '0.78rem', color: '#64748B', textTransform: 'uppercase', fontWeight: 700, marginBottom: '0.5rem' }}>
            Gross Revenue
          </div>
          <div style={{ fontSize: '1.65rem', fontWeight: 800, color: '#6D28D9' }}>{fmtLKR(kpis.totalRevenue)}</div>
          <div style={{ fontSize: '0.76rem', color: '#059669', marginTop: '0.35rem', fontWeight: 600 }}>Class fees + Admissions + ID Cards</div>
        </div>

        {/* Total Expenses */}
        <div style={{
          background: '#FFFFFF',
          border: '1px solid #EDE5F5',
          borderRadius: '16px',
          padding: '1.4rem',
          boxShadow: '0 4px 20px -2px rgba(36, 16, 68, 0.05)'
        }}>
          <div style={{ fontSize: '0.78rem', color: '#64748B', textTransform: 'uppercase', fontWeight: 700, marginBottom: '0.5rem' }}>
            Total Expenses
          </div>
          <div style={{ fontSize: '1.65rem', fontWeight: 800, color: '#352052' }}>{fmtLKR(kpis.totalExpenses)}</div>
          <div style={{ fontSize: '0.76rem', color: '#E11D48', marginTop: '0.35rem', fontWeight: 600 }}>Outflows, advances & utilities</div>
        </div>

        {/* Net Profit */}
        <div style={{
          background: '#FFFFFF',
          border: '1px solid #EDE5F5',
          borderRadius: '16px',
          padding: '1.4rem',
          boxShadow: '0 4px 20px -2px rgba(36, 16, 68, 0.05)'
        }}>
          <div style={{ fontSize: '0.78rem', color: '#64748B', textTransform: 'uppercase', fontWeight: 700, marginBottom: '0.5rem' }}>
            Net Profit
          </div>
          <div style={{ fontSize: '1.65rem', fontWeight: 800, color: '#352052' }}>{fmtLKR(kpis.netProfit)}</div>
          <div style={{ fontSize: '0.76rem', color: '#6D28D9', marginTop: '0.35rem', fontWeight: 600 }}>Net Profit Margin: {kpis.profitMargin}%</div>
        </div>

        {/* Overdue Receivable */}
        <div style={{
          background: '#FFFFFF',
          border: '1px solid #EDE5F5',
          borderRadius: '16px',
          padding: '1.4rem',
          boxShadow: '0 4px 20px -2px rgba(36, 16, 68, 0.05)'
        }}>
          <div style={{ fontSize: '0.78rem', color: '#64748B', textTransform: 'uppercase', fontWeight: 700, marginBottom: '0.5rem' }}>
            Overdue Receivable
          </div>
          <div style={{ fontSize: '1.65rem', fontWeight: 800, color: '#D97706' }}>{fmtLKR(kpis.unpaidAmount)}</div>
          <div style={{ fontSize: '0.76rem', color: '#475569', marginTop: '0.35rem', fontWeight: 600 }}>{kpis.unpaidStudentsCount} students currently unpaid</div>
        </div>
      </div>

      {/* Teacher Payouts & Revenue Matrix */}
      <div style={{
        background: '#FFFFFF',
        border: '1px solid #EDE5F5',
        borderRadius: '16px',
        padding: '1.5rem',
        marginBottom: '2rem',
        boxShadow: '0 4px 20px -2px rgba(36, 16, 68, 0.05)'
      }}>
        <h3 style={{ margin: '0 0 1.25rem 0', fontSize: '1.05rem', color: '#352052', fontWeight: 800 }}>
          👨‍🏫 Teacher Revenue Contribution & Enrollment Ratio
        </h3>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem', textAlign: 'left' }}>
            <thead>
              <tr style={{ background: '#F7F4FC', color: '#352052', borderBottom: '2px solid #EDE5F5' }}>
                <th style={{ padding: '0.85rem 1.1rem', fontWeight: 700 }}>Teacher</th>
                <th style={{ padding: '0.85rem 1.1rem', fontWeight: 700 }}>Subjects</th>
                <th style={{ padding: '0.85rem 1.1rem', fontWeight: 700 }}>Students</th>
                <th style={{ padding: '0.85rem 1.1rem', fontWeight: 700 }}>Classes</th>
                <th style={{ padding: '0.85rem 1.1rem', fontWeight: 700 }}>Est. Generated Revenue</th>
                <th style={{ padding: '0.85rem 1.1rem', fontWeight: 700 }}>Status</th>
              </tr>
            </thead>
            <tbody>
              {teachers.map((t) => (
                <tr key={t.id} style={{ borderBottom: '1px solid #EDE5F5', color: '#475569' }}>
                  <td style={{ padding: '1rem 1.1rem', fontWeight: 800, color: '#352052' }}>{t.name}</td>
                  <td style={{ padding: '1rem 1.1rem' }}>{t.subjects.join(', ') || 'General'}</td>
                  <td style={{ padding: '1rem 1.1rem', fontWeight: 600 }}>{t.studentCount}</td>
                  <td style={{ padding: '1rem 1.1rem', fontWeight: 600 }}>{t.classCount}</td>
                  <td style={{ padding: '1rem 1.1rem', fontWeight: 800, color: '#6D28D9' }}>{fmtLKR(t.estimatedRevenue)}</td>
                  <td style={{ padding: '1rem 1.1rem' }}>
                    <span style={{
                      padding: '0.2rem 0.6rem',
                      borderRadius: '6px',
                      fontSize: '0.72rem',
                      fontWeight: 700,
                      background: t.status === 'active' ? '#ECFDF5' : '#FFF1F2',
                      color: t.status === 'active' ? '#059669' : '#E11D48',
                      border: t.status === 'active' ? '1px solid #A7F3D0' : '1px solid #FECDD3'
                    }}>
                      {t.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default SuperAdminFinancePage;
