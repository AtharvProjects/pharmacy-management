import React, { useState, useEffect, useMemo } from 'react';
import { api } from '../services/api';
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  PieChart, Pie, Cell, BarChart, Bar, Legend 
} from 'recharts';
import { 
  Download, Calendar, TrendingUp, AlertTriangle, IndianRupee, 
  CreditCard, Banknote, Users, Package, FileText, PieChart as PieIcon, ArrowUpRight,
  ChevronRight, LayoutDashboard, History, Filter, Phone
} from 'lucide-react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

export default function Reports() {
  const [activeTab, setActiveTab] = useState('sales');
  const [dateRange, setDateRange] = useState({
    from: new Date(new Date().setDate(new Date().getDate() - 30)).toISOString().slice(0, 10),
    to: new Date().toISOString().slice(0, 10)
  });

  const [data, setData] = useState({
    sales: [],
    profit: null,
    expiry: [],
    outstanding: []
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchData();
  }, [activeTab, dateRange]);

  const fetchData = async () => {
    setLoading(true);
    try {
      if (activeTab === 'sales') {
        const res = await api.get('/reports/sales', { from: dateRange.from, to: dateRange.to });
        setData(prev => ({ ...prev, sales: res.sort((a, b) => new Date(a.period) - new Date(b.period)) }));
      } else if (activeTab === 'profit') {
        const res = await api.get('/reports/profit', { from: dateRange.from, to: dateRange.to });
        setData(prev => ({ ...prev, profit: res }));
      } else if (activeTab === 'expiry') {
        const res = await api.get('/batches', { expiring: 180 });
        setData(prev => ({ ...prev, expiry: res }));
      } else if (activeTab === 'outstanding') {
        const res = await api.get('/reports/outstanding');
        setData(prev => ({ ...prev, outstanding: res }));
      }
    } catch (err) {
      console.error("Failed to fetch report data:", err);
    } finally {
      setLoading(false);
    }
  };

  const salesSummary = useMemo(() => {
    if (!data.sales.length) return { total: 0, cash: 0, upi: 0, credit: 0, gst: 0, count: 0 };
    return data.sales.reduce((acc, curr) => ({
      total: acc.total + curr.total,
      cash: acc.cash + curr.cash,
      upi: acc.upi + curr.upi,
      credit: acc.credit + curr.credit,
      gst: acc.gst + curr.gst,
      count: acc.count + curr.count
    }), { total: 0, cash: 0, upi: 0, credit: 0, gst: 0, count: 0 });
  }, [data.sales]);

    const exportPDF = () => {
    const doc = new jsPDF({ unit: 'mm', format: 'a4' });
    const pageWidth = doc.internal.pageSize.getWidth();
    const margin = 14;
    const primaryColor = [30, 58, 95];
    const accentColor = [167, 199, 231];
    const textColor = [50, 50, 50];

    // --- Header ---
    doc.setFillColor(...accentColor);
    doc.rect(margin, margin, pageWidth - (margin * 2), 20, 'F');
    
    doc.setTextColor(...primaryColor);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(18);
    doc.text('Shree Samarth Medical', pageWidth / 2, 24, { align: 'center' });
    
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...textColor);
    doc.text(`${activeTab.toUpperCase()} REPORT | PERIOD: ${dateRange.from} TO ${dateRange.to}`, pageWidth / 2, 30, { align: 'center' });

    let y = 45;

    // --- Summary Stats Section ---
    if (activeTab === 'sales') {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.text('Performance Summary', margin, y);
      y += 6;
      
      const stats = [
        { label: 'Total Revenue', value: fmt(salesSummary.total) },
        { label: 'GST Collected', value: fmt(salesSummary.gst) },
        { label: 'Cash Collection', value: fmt(salesSummary.cash) },
        { label: 'UPI Collection', value: fmt(salesSummary.upi) },
        { label: 'Credit Issued', value: fmt(salesSummary.credit) },
        { label: 'Total Bills', value: `${salesSummary.count} Invoices` }
      ];

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      stats.forEach((stat, i) => {
        const xPos = margin + (i % 2 === 0 ? 0 : 80);
        doc.text(`${stat.label}: ${stat.value}`, xPos, y);
        if (i % 2 !== 0) y += 5;
      });
      y += 10;
    }

    const tableOptions = {
      startY: y,
      headStyles: { fillColor: primaryColor, textColor: [255, 255, 255], fontSize: 9 },
      bodyStyles: { fontSize: 8, textColor: textColor },
      alternateRowStyles: { fillColor: [245, 247, 250] },
      margin: { left: margin, right: margin }
    };

    if (activeTab === 'sales') {
      autoTable(doc, {
        ...tableOptions,
        head: [['Date', 'Bills', 'GST', 'Cash', 'UPI', 'Credit', 'Total Revenue']],
        body: data.sales.map(r => [
          r.period, 
          r.count, 
          (r.gst || 0).toFixed(2), 
          (r.cash || 0).toFixed(2), 
          (r.upi || 0).toFixed(2), 
          (r.credit || 0).toFixed(2), 
          (r.total || 0).toFixed(2)
        ]),
      });
    } else if (activeTab === 'expiry') {
      autoTable(doc, {
        ...tableOptions,
        head: [['Medicine Name', 'Company', 'Batch', 'Expiry Date', 'Qty Left']],
        body: data.expiry.map(r => [
          r.brand_name || '-', 
          r.company_name || '-', 
          r.batch_number || '-', 
          r.expiry_date || '-', 
          r.quantity || 0
        ]),
      });
    } else if (activeTab === 'outstanding') {
      autoTable(doc, {
        ...tableOptions,
        head: [['Customer Name', 'Phone Number', 'Invoices', 'Pending Balance']],
        body: data.outstanding.map(r => [
          r.name || '-', 
          r.phone || '-', 
          r.credit_invoices || 0, 
          (r.credit_balance || 0).toFixed(2)
        ]),
      });
    }

    // --- Footer ---
    const pageCount = doc.internal.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i);
      doc.setFontSize(8);
      doc.setTextColor(150);
      doc.text(`Generated on: ${new Date().toLocaleString()}`, margin, doc.internal.pageSize.getHeight() - 10);
      doc.text(`Page ${i} of ${pageCount}`, pageWidth - margin, doc.internal.pageSize.getHeight() - 10, { align: 'right' });
    }


    if (window.require) {
      try {
        const fs = window.require('fs');
        const path = window.require('path');
        const os = window.require('os');
        const { shell } = window.require('electron');
        
        const homeDir = os.homedir();
        const downloadsPath = path.join(homeDir, 'Downloads');
        const fileName = `Samarth_Medical_${activeTab}_Report.pdf`;
        const filePath = path.join(downloadsPath, fileName);
        
        const pdfOutput = doc.output('arraybuffer');
        fs.writeFileSync(filePath, Buffer.from(pdfOutput));
        
        shell.showItemInFolder(filePath);
      } catch (e) {
        console.error('Electron save error', e);
        doc.save(`Samarth_Medical_${activeTab}_Report.pdf`);
      }
    } else {
      doc.save(`Samarth_Medical_${activeTab}_Report.pdf`);
    }
  };

  const fmt = (n) => '₹' + Number(n || 0).toLocaleString('en-IN');

  return (
    <div style={{ maxWidth: 1200, margin: '0 auto' }}>
      {/* Header */}
      <div className="toolbar" style={{ marginBottom: 32 }}>
        <div className="toolbar-left">
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--accent-blue)', fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 1 }}>
              <LayoutDashboard size={14} />
              Analytics Engine
            </div>
            <h1 style={{ fontSize: 28, fontWeight: 800, color: 'var(--text-primary)', margin: '4px 0' }}>Business Intelligence</h1>
          </div>
        </div>
        
        <div className="toolbar-right">
          {(activeTab === 'sales' || activeTab === 'profit') && (
            <div className="glass-card" style={{ padding: '6px 12px', display: 'flex', alignItems: 'center', gap: 10 }}>
              <Filter size={16} color="var(--text-muted)" />
              <input type="date" value={dateRange.from} onChange={e => setDateRange({...dateRange, from: e.target.value})} className="form-input" style={{ width: 130, padding: '4px 8px', background: 'transparent', border: 'none' }} />
              <span style={{ color: 'var(--text-muted)' }}>→</span>
              <input type="date" value={dateRange.to} onChange={e => setDateRange({...dateRange, to: e.target.value})} className="form-input" style={{ width: 130, padding: '4px 8px', background: 'transparent', border: 'none' }} />
            </div>
          )}
          <button onClick={exportPDF} className="btn btn-primary" style={{ padding: '10px 20px', borderRadius: 12 }}>
            <Download size={18} />
            Export Report
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="tabs" style={{ background: 'rgba(0,0,0,0.05)', padding: 4, borderRadius: 16, marginBottom: 32 }}>
        {[
          { id: 'sales', label: 'Revenue', icon: TrendingUp },
          { id: 'profit', label: 'Profitability', icon: PieIcon },
          { id: 'expiry', label: 'Stock Alerts', icon: AlertTriangle },
          { id: 'outstanding', label: 'Market Credits', icon: Users }
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`tab ${activeTab === tab.id ? 'active' : ''}`}
            style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, padding: '12px 0', fontSize: 13 }}
          >
            <tab.icon size={18} />
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="empty-state" style={{ padding: '100px 0' }}>
          <div className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p>Processing data intelligence...</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 32 }}>
          {/* --- REVENUE VIEW --- */}
          {activeTab === 'sales' && (
            <>
                <div className="report-summary-grid">
                  <div className="glass-card stat-card stat-blue">
                    <span className="label">Gross Revenue</span>
                    <span className="value">{fmt(salesSummary.total)}</span>
                    <span className="trend trend-up">Incl. GST {fmt(salesSummary.gst)}</span>
                  </div>
                  <div className="glass-card stat-card stat-green">
                    <span className="label">Cash Collected</span>
                    <span className="value">{fmt(salesSummary.cash)}</span>
                  </div>
                  <div className="glass-card stat-card stat-purple">
                    <span className="label">Digital (UPI)</span>
                    <span className="value">{fmt(salesSummary.upi)}</span>
                  </div>
                  <div className="glass-card stat-card stat-rose">
                    <span className="label">Credit Issued</span>
                    <span className="value">{fmt(salesSummary.credit)}</span>
                  </div>
                </div>


              <div className="reports-grid">
                <div className="glass-card" style={{ padding: 24 }}>
                  <div className="section-title flex items-center gap-2">
                    <History size={18} /> Sales Trend
                  </div>
                  <div style={{ height: 300, marginTop: 20 }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={data.sales}>
                        <defs>
                          <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#A7C7E7" stopOpacity={0.3}/>
                            <stop offset="95%" stopColor="#A7C7E7" stopOpacity={0}/>
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(0,0,0,0.05)" />
                        <XAxis dataKey="period" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 10}} />
                        <YAxis axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 10}} tickFormatter={(v) => '₹' + (v/1000).toFixed(0) + 'k'} />
                        <Tooltip contentStyle={{borderRadius: '12px', border: 'none', boxShadow: 'var(--shadow-md)'}} />
                        <Area type="monotone" dataKey="total" stroke="#A7C7E7" strokeWidth={3} fill="url(#colorSales)" />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="glass-card" style={{ padding: 24 }}>
                  <div className="section-title flex items-center gap-2">
                    <PieIcon size={18} /> Payment Methods
                  </div>
                  <div style={{ height: 220, marginTop: 20 }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={[
                            { name: 'Cash', value: salesSummary.cash },
                            { name: 'UPI', value: salesSummary.upi },
                            { name: 'Credit', value: salesSummary.credit }
                          ]}
                          cx="50%" cy="50%" innerRadius={60} outerRadius={80} paddingAngle={8} dataKey="value"
                        >
                          <Cell fill="var(--accent-mint)" />
                          <Cell fill="var(--accent-blue)" />
                          <Cell fill="var(--accent-peach)" />
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div style={{ marginTop: 20, display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                      <span className="flex items-center gap-2"><div style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--accent-mint)' }}></div> Cash</span>
                      <span style={{ fontWeight: 700 }}>{fmt(salesSummary.cash)}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                      <span className="flex items-center gap-2"><div style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--accent-blue)' }}></div> Digital</span>
                      <span style={{ fontWeight: 700 }}>{fmt(salesSummary.upi)}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                      <span className="flex items-center gap-2"><div style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--accent-peach)' }}></div> Credit</span>
                      <span style={{ fontWeight: 700 }}>{fmt(salesSummary.credit)}</span>
                    </div>
                  </div>
                </div>
              </div>

                <div className="glass-card">
                  <div className="section-title" style={{ padding: '10px 20px 0' }}>Daily Sales Breakdown</div>
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th style={{ paddingLeft: 24 }}>Date</th>
                        <th>Bills</th>
                        <th className="text-right">GST Collected</th>
                        <th className="text-right">Cash</th>
                        <th className="text-right">UPI</th>
                        <th className="text-right">Credit</th>
                        <th className="text-right" style={{ paddingRight: 24 }}>Total Amount</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.sales.slice().reverse().map((row, i) => (
                        <tr key={i}>
                          <td style={{ paddingLeft: 24, fontWeight: 600 }}>{row.period}</td>
                          <td><span className="badge badge-blue">{row.count} Invoices</span></td>
                          <td className="text-right">{fmt(row.gst)}</td>
                          <td className="text-right">{fmt(row.cash)}</td>
                          <td className="text-right">{fmt(row.upi)}</td>
                          <td className="text-right">{fmt(row.credit)}</td>
                          <td className="text-right" style={{ paddingRight: 24, fontWeight: 700, color: 'var(--text-primary)' }}>{fmt(row.total)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

            </>
          )}

          {/* --- PROFIT VIEW --- */}
          {activeTab === 'profit' && data.profit && (
            <>
              <div className="report-summary-grid">
                <div className="glass-card huge-card indigo">
                  <div>
                    <span className="label">Gross Sales</span>
                    <div className="value">{fmt(data.profit.sales)}</div>
                  </div>
                  <span className="subtext">Total revenue generated</span>
                </div>
                <div className="glass-card huge-card rose">
                  <div>
                    <span className="label">Total Purchases</span>
                    <div className="value">{fmt(data.profit.purchases)}</div>
                  </div>
                  <span className="subtext">Stock procurement value</span>
                </div>
                <div className={`glass-card huge-card ${data.profit.profit >= 0 ? 'emerald' : 'rose'}`}>
                  <div>
                    <span className="label">Gross Profit</span>
                    <div className="value">{fmt(data.profit.profit)}</div>
                  </div>
                  <span className="subtext">Estimated net earnings</span>
                </div>
              </div>

              <div className="glass-card" style={{ padding: 32 }}>
                <div className="section-title">Revenue vs Procurement Analysis</div>
                <div style={{ height: 350, marginTop: 24 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={[
                      { name: 'Revenue', amount: data.profit.sales, fill: 'var(--accent-blue)' },
                      { name: 'Purchases', amount: data.profit.purchases, fill: 'var(--accent-peach)' },
                      { name: 'Net Profit', amount: Math.max(0, data.profit.profit), fill: 'var(--accent-mint)' }
                    ]}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(0,0,0,0.05)" />
                      <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: 'var(--text-muted)', fontWeight: 600}} />
                      <YAxis axisLine={false} tickLine={false} tick={{fill: 'var(--text-muted)', fontSize: 10}} />
                      <Tooltip />
                      <Bar dataKey="amount" radius={[8, 8, 0, 0]} barSize={80} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </>
          )}

          {/* --- EXPIRY VIEW --- */}
          {activeTab === 'expiry' && (
            <>
              <div className="risk-banner">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <h2>{data.expiry.length} Items at Risk</h2>
                    <p>Medicines expiring within the next 180 days. Take immediate action.</p>
                  </div>
                  <AlertTriangle size={64} style={{ opacity: 0.4 }} />
                </div>
              </div>

              <div className="glass-card">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th style={{ paddingLeft: 24 }}>Medicine</th>
                      <th>Batch</th>
                      <th>Expiry Date</th>
                      <th className="text-center">Available Stock</th>
                      <th className="text-right" style={{ paddingRight: 24 }}>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.expiry.map((item, i) => {
                      const daysLeft = Math.ceil((new Date(item.expiry_date) - new Date()) / (1000 * 60 * 60 * 24));
                      const isExpired = daysLeft < 0;
                      return (
                        <tr key={i}>
                          <td style={{ paddingLeft: 24 }}>
                            <div style={{ fontWeight: 700 }}>{item.brand_name}</div>
                            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{item.company_name}</div>
                          </td>
                          <td><code style={{ background: 'rgba(0,0,0,0.05)', padding: '2px 6px', borderRadius: 4 }}>{item.batch_number}</code></td>
                          <td style={{ fontWeight: 600 }}>{item.expiry_date}</td>
                          <td className="text-center" style={{ fontWeight: 800, fontSize: 18 }}>{item.quantity}</td>
                          <td className="text-right" style={{ paddingRight: 24 }}>
                            <span className={`badge ${isExpired ? 'badge-red' : 'badge-yellow'}`}>
                              {isExpired ? 'EXPIRED' : `${daysLeft} days left`}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {/* --- OUTSTANDING VIEW --- */}
          {activeTab === 'outstanding' && (
            <>
              <div className="glass-card huge-card indigo" style={{ minHeight: 140 }}>
                <div>
                  <span className="label">Total Market Outstanding (Udhaari)</span>
                  <div className="value" style={{ fontSize: 48 }}>{fmt(data.outstanding.reduce((s, i) => s + i.credit_balance, 0))}</div>
                </div>
                <span className="subtext">Collection pending from {data.outstanding.length} customers</span>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 20 }}>
                {data.outstanding.map((cust, i) => (
                  <div key={i} className="glass-card" style={{ padding: 20 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
                      <div style={{ width: 40, height: 40, borderRadius: 12, background: 'var(--accent-blue)', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800 }}>
                        {cust.name.charAt(0)}
                      </div>
                      <div className="text-right">
                        <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Pending</div>
                        <div style={{ fontSize: 20, fontWeight: 800, color: 'var(--accent-rose)' }}>{fmt(cust.credit_balance)}</div>
                      </div>
                    </div>
                    <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 4 }}>{cust.name}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 6, marginBottom: 16 }}>
                      <Phone size={12} /> {cust.phone || 'No phone'}
                    </div>
                    <button className="btn btn-secondary" style={{ width: '100%', justifyContent: 'center', borderRadius: 10 }}>
                      View Ledger <ChevronRight size={14} />
                    </button>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
