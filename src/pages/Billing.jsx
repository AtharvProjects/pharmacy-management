import React, { useState, useEffect, useRef } from 'react';
import { api } from '../services/api';
import { useToast } from '../App';
import { Search, Plus, Trash2, Printer, FileText, Send, X, UserPlus, Stethoscope } from 'lucide-react';
import { generateInvoicePDF } from '../services/pdf';

export default function Billing() {
  const [medicines, setMedicines] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [items, setItems] = useState([]);
  const [medSearch, setMedSearch] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [paymentMode, setPaymentMode] = useState('Cash');
  const [discount, setDiscount] = useState(0);
  const [custSearch, setCustSearch] = useState('');
  const [docSearch, setDocSearch] = useState('');
  const [showCustDropdown, setShowCustDropdown] = useState(false);
  const [showDocDropdown, setShowDocDropdown] = useState(false);
  const [saving, setSaving] = useState(false);
  const [showNewCust, setShowNewCust] = useState(false);
  const [showNewDoc, setShowNewDoc] = useState(false);
  const [lastInvoice, setLastInvoice] = useState(null);
  const searchRef = useRef();
  const showToast = useToast();

  useEffect(() => {
    api.getMedicines().then(setMedicines);
    api.getCustomers().then(setCustomers);
    api.getDoctors().then(setDoctors);
  }, []);

  useEffect(() => {
    if (!medSearch.trim()) { setSuggestions([]); return; }
    const q = medSearch.toLowerCase();
    const filtered = medicines.filter(m =>
      m.brand_name.toLowerCase().includes(q) || m.generic_name?.toLowerCase().includes(q) || m.company_name?.toLowerCase().includes(q)
    ).slice(0, 10);
    setSuggestions(filtered);
    setShowSuggestions(filtered.length > 0);
  }, [medSearch, medicines]);

  const addMedicine = async (medicine) => {
    setMedSearch('');
    setShowSuggestions(false);
    const data = await api.getMedicine(medicine.id);
    const availableBatches = (data.batches || []).filter(b => b.quantity > 0 && new Date(b.expiry_date) > new Date());
    if (availableBatches.length === 0) {
      return showToast('No available stock for this medicine', 'error');
    }
    const batch = availableBatches[0];
    const existing = items.find(i => i.batch_id === batch.id);
    if (existing) {
      if (existing.quantity >= batch.quantity) return showToast('Max stock reached', 'error');
      setItems(prev => prev.map(i => i.batch_id === batch.id ? { ...i, quantity: i.quantity + 1 } : i));
    } else {
      setItems(prev => [...prev, {
        medicine_id: medicine.id,
        batch_id: batch.id,
        brand_name: medicine.brand_name,
        company_name: medicine.company_name,
        batch_number: batch.batch_number,
        expiry_date: batch.expiry_date,
        unit_price: batch.selling_rate,
        mrp: batch.mrp,
        gst_percent: medicine.gst_percent || 12,
        discount_percent: 0,
        quantity: 1,
        max_qty: batch.quantity,
      }]);
    }
    searchRef.current?.focus();
  };

  const updateItem = (idx, field, value) => {
    setItems(prev => prev.map((item, i) => {
      if (i !== idx) return item;
      const updated = { ...item, [field]: value };
      if (field === 'quantity' && value > item.max_qty) {
        showToast(`Max available: ${item.max_qty}`, 'error');
        return item;
      }
      if (field === 'quantity' && value < 1) return item;
      return updated;
    }));
  };

  const removeItem = (idx) => setItems(prev => prev.filter((_, i) => i !== idx));

  const subtotal = items.reduce((sum, item) => {
    const lineTotal = item.quantity * item.unit_price * (1 - item.discount_percent / 100);
    return sum + lineTotal;
  }, 0);

  const gstAmount = items.reduce((sum, item) => {
    const lineTotal = item.quantity * item.unit_price * (1 - item.discount_percent / 100);
    return sum + lineTotal * item.gst_percent / (100 + item.gst_percent);
  }, 0);

  const totalAmount = subtotal - discount;
  const baseAmount = subtotal - gstAmount;

  useEffect(() => {
    const handleSaveShortcut = (e) => {
      if (e.key === 'F12') {
        e.preventDefault();
        handleSave();
      }
    };
    window.addEventListener('keydown', handleSaveShortcut);
    return () => window.removeEventListener('keydown', handleSaveShortcut);
  }, [items, selectedCustomer, selectedDoctor, paymentMode, discount]);

  const handleSave = async () => {
    if (items.length === 0) return showToast('Add at least one item', 'error');
    if (paymentMode === 'Udhaari' && !selectedCustomer) return showToast('Select a customer for credit billing', 'error');
    setSaving(true);
    try {
      const invoiceData = {
        customer_id: selectedCustomer?.id || null,
        doctor_id: selectedDoctor?.id || null,
        items: items.map(i => ({
          medicine_id: i.medicine_id,
          batch_id: i.batch_id,
          quantity: i.quantity,
          unit_price: i.unit_price,
          gst_percent: i.gst_percent,
          discount_percent: i.discount_percent,
        })),
        payment_mode: paymentMode,
        discount_amount: discount,
        amount_paid: paymentMode === 'Udhaari' ? 0 : totalAmount,
      };
      const result = await api.createInvoice(invoiceData);
      const fullInvoice = await api.getInvoice(result.id);
      const settings = await api.getSettings();
      setLastInvoice({ ...fullInvoice, settings });
      showToast(`Invoice ${result.invoice_number} created! Total: ₹${result.total_amount.toFixed(2)}`);
      setItems([]);
      setSelectedCustomer(null);
      setSelectedDoctor(null);
      setDiscount(0);
      setPaymentMode('Cash');
      setCustSearch('');
      setDocSearch('');
      api.getMedicines().then(setMedicines);
    } catch (err) { showToast(err.message, 'error'); }
    setSaving(false);
  };

  const handlePrint = () => lastInvoice && generateInvoicePDF(lastInvoice, lastInvoice.settings, 'print');
  const handlePDF = () => lastInvoice && generateInvoicePDF(lastInvoice, lastInvoice.settings, 'save');
  const handleWhatsApp = () => {
    if (!lastInvoice) return;
    const phone = lastInvoice.customer_phone || '';
    const msg = encodeURIComponent(`Invoice: ${lastInvoice.invoice_number}\nShree Samarth Medical\nTotal: ₹${lastInvoice.total_amount.toFixed(2)}\nPayment: ${lastInvoice.payment_mode}\nThank you for your purchase!`);
    const url = phone ? `https://wa.me/91${phone.replace(/\D/g, '')}?text=${msg}` : `https://web.whatsapp.com/send?text=${msg}`;
    window.open(url, '_blank');
  };

  const filteredCustomers = custSearch ? customers.filter(c => c.name.toLowerCase().includes(custSearch.toLowerCase()) || c.phone.includes(custSearch)) : customers;
  const filteredDoctors = docSearch ? doctors.filter(d => d.name.toLowerCase().includes(docSearch.toLowerCase())) : doctors;

  return (
    <div className="billing-layout">
      <div className="billing-items">
        <div className="glass-card mb-4" style={{ position: 'relative' }}>
          <div className="search-box" style={{ maxWidth: '100%' }}>
            <Search />
            <input ref={searchRef} className="form-input" placeholder="Type medicine name to add..." value={medSearch} onChange={e => setMedSearch(e.target.value)} onFocus={() => medSearch && setShowSuggestions(true)} onBlur={() => setTimeout(() => setShowSuggestions(false), 200)} autoFocus />
          </div>
          {showSuggestions && (
            <div className="autocomplete-dropdown">
              {suggestions.map(m => (
                <div key={m.id} className="autocomplete-item" onMouseDown={() => addMedicine(m)}>
                  <div style={{ fontWeight: 500 }}>{m.brand_name}</div>
                  <div className="item-subtitle">{m.company_name} | Stock: {m.total_stock} | GST: {m.gst_percent}%</div>
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="glass-card">
          {items.length === 0 ? <div className="empty-state"><p>Search and add medicines above</p></div> : (
            <table className="data-table">
              <thead><tr><th>Medicine</th><th>Batch</th><th>Expiry</th><th style={{ width: 70 }}>Qty</th><th>Rate</th><th style={{ width: 70 }}>Disc%</th><th>GST%</th><th className="text-right">Total</th><th></th></tr></thead>
              <tbody>
                {items.map((item, idx) => (
                  <tr key={idx}>
                    <td style={{ fontWeight: 500, fontSize: 12.5 }}>{item.brand_name}<br/><span className="text-muted" style={{ fontSize: 11 }}>{item.company_name}</span></td>
                    <td style={{ fontSize: 12 }}>{item.batch_number}</td>
                    <td style={{ fontSize: 12 }}>{item.expiry_date}</td>
                    <td><input type="number" className="form-input" style={{ width: 60, padding: '4px 6px', textAlign: 'center' }} value={item.quantity} onChange={e => updateItem(idx, 'quantity', parseInt(e.target.value) || 1)} min={1} max={item.max_qty} /></td>
                    <td>₹{item.unit_price.toFixed(2)}</td>
                    <td><input type="number" className="form-input" style={{ width: 60, padding: '4px 6px', textAlign: 'center' }} value={item.discount_percent} onChange={e => updateItem(idx, 'discount_percent', Number(e.target.value) || 0)} min={0} max={100} /></td>
                    <td>{item.gst_percent}%</td>
                    <td className="text-right" style={{ fontWeight: 600 }}>₹{(item.quantity * item.unit_price * (1 - item.discount_percent / 100)).toFixed(2)}</td>
                    <td><button className="btn btn-danger btn-sm" onClick={() => removeItem(idx)} style={{ padding: '3px 6px' }}><Trash2 size={13}/></button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
      <div className="billing-summary" style={{ gap: 16 }}>
        <div className="glass-card">
          <div className="flex justify-between items-center mb-4"><span className="card-title" style={{ margin: 0 }}>Customer</span><button className="btn btn-secondary btn-sm" onClick={() => setShowNewCust(true)}><UserPlus size={13}/></button></div>
          <div style={{ position: 'relative' }}>
            <input className="form-input" placeholder="Search customer..." value={selectedCustomer ? selectedCustomer.name : custSearch} onChange={e => { setCustSearch(e.target.value); setSelectedCustomer(null); setShowCustDropdown(true); }} onFocus={() => setShowCustDropdown(true)} onBlur={() => setTimeout(() => setShowCustDropdown(false), 200)} />
            {selectedCustomer && <button style={{ position: 'absolute', right: 8, top: 8, background: 'none', border: 'none', cursor: 'pointer' }} onClick={() => { setSelectedCustomer(null); setCustSearch(''); }}><X size={14}/></button>}
            {showCustDropdown && !selectedCustomer && (
              <div className="autocomplete-dropdown">
                {filteredCustomers.slice(0, 8).map(c => <div key={c.id} className="autocomplete-item" onMouseDown={() => { setSelectedCustomer(c); setCustSearch(''); setShowCustDropdown(false); }}>{c.name} {c.phone && <span className="text-muted"> - {c.phone}</span>}{c.credit_balance > 0 && <span className="badge badge-red" style={{ marginLeft: 6 }}>₹{c.credit_balance}</span>}</div>)}
              </div>
            )}
          </div>
        </div>
        <div className="glass-card">
          <div className="flex justify-between items-center mb-4"><span className="card-title" style={{ margin: 0 }}>Doctor</span><button className="btn btn-secondary btn-sm" onClick={() => setShowNewDoc(true)}><Stethoscope size={13}/></button></div>
          <div style={{ position: 'relative' }}>
            <input className="form-input" placeholder="Search doctor..." value={selectedDoctor ? selectedDoctor.name : docSearch} onChange={e => { setDocSearch(e.target.value); setSelectedDoctor(null); setShowDocDropdown(true); }} onFocus={() => setShowDocDropdown(true)} onBlur={() => setTimeout(() => setShowDocDropdown(false), 200)} />
            {selectedDoctor && <button style={{ position: 'absolute', right: 8, top: 8, background: 'none', border: 'none', cursor: 'pointer' }} onClick={() => { setSelectedDoctor(null); setDocSearch(''); }}><X size={14}/></button>}
            {showDocDropdown && !selectedDoctor && (
              <div className="autocomplete-dropdown">
                {filteredDoctors.slice(0, 8).map(d => <div key={d.id} className="autocomplete-item" onMouseDown={() => { setSelectedDoctor(d); setDocSearch(''); setShowDocDropdown(false); }}>Dr. {d.name} <span className="text-muted">{d.hospital && ` - ${d.hospital}`}</span></div>)}
              </div>
            )}
          </div>
        </div>
        <div className="glass-card">
          <div className="card-title">Payment Mode</div>
          <div className="flex gap-2">{['Cash', 'UPI', 'Udhaari'].map(mode => <button key={mode} className={`btn ${paymentMode === mode ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setPaymentMode(mode)} style={{ flex: 1 }}>{mode}</button>)}</div>
        </div>
        <div className="glass-card" style={{ flex: 1 }}>
          <div className="card-title">Bill Summary</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 13.5 }}>
            <div className="flex justify-between"><span className="text-secondary">Base Amount</span><span>₹{baseAmount.toFixed(2)}</span></div>
            <div className="flex justify-between"><span className="text-secondary">GST</span><span>₹{gstAmount.toFixed(2)}</span></div>
            <div className="flex justify-between items-center"><span className="text-secondary">Discount</span><input type="number" className="form-input" style={{ width: 80, padding: '3px 8px', textAlign: 'right' }} value={discount} onChange={e => setDiscount(Number(e.target.value) || 0)} min={0} /></div>
            <div style={{ borderTop: '1px solid rgba(0,0,0,0.08)', paddingTop: 8, marginTop: 4 }}><div className="flex justify-between" style={{ fontSize: 18, fontWeight: 700 }}><span>Total</span><span>₹{totalAmount.toFixed(2)}</span></div></div>
          </div>
        </div>
        <div className="flex gap-2" style={{ flexWrap: 'wrap' }}><button className="btn btn-success" onClick={handleSave} disabled={saving || items.length === 0} style={{ flex: 1 }}>{saving ? 'Saving...' : 'Save Bill'}</button></div>
        {lastInvoice && (
          <div className="flex gap-2" style={{ flexWrap: 'wrap' }}>
            <button className="btn btn-primary btn-sm" onClick={handlePrint} style={{ flex: 1 }}><Printer size={14}/> Print</button>
            <button className="btn btn-secondary btn-sm" onClick={handlePDF} style={{ flex: 1 }}><FileText size={14}/> PDF</button>
            <button className="btn btn-success btn-sm" onClick={handleWhatsApp} style={{ flex: 1 }}><Send size={14}/> WhatsApp</button>
          </div>
        )}
      </div>
      {showNewCust && <QuickCustomerModal onClose={() => setShowNewCust(false)} onSave={(c) => { setCustomers(prev => [...prev, c]); setSelectedCustomer(c); setShowNewCust(false); showToast('Customer added'); }} />}
      {showNewDoc && <QuickDoctorModal onClose={() => setShowNewDoc(false)} onSave={(d) => { setDoctors(prev => [...prev, d]); setSelectedDoctor(d); setShowNewDoc(false); showToast('Doctor added'); }} />}
    </div>
  );
}

function QuickCustomerModal({ onClose, onSave }) {
  const [form, setForm] = useState({ name: '', phone: '', address: '' });
  const [saving, setSaving] = useState(false);
  const showToast = useToast();
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return showToast('Name required', 'error');
    setSaving(true);
    try { const c = await api.createCustomer(form); onSave(c); } catch (err) { showToast(err.message, 'error'); }
    setSaving(false);
  };
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" style={{ maxWidth: 400 }} onClick={e => e.stopPropagation()}>
        <div className="modal-header"><h2>New Customer</h2><button className="modal-close" onClick={onClose}><X size={18}/></button></div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="form-group"><label className="form-label">Name *</label><input className="form-input" value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} autoFocus /></div>
            <div className="form-group"><label className="form-label">Phone</label><input className="form-input" value={form.phone} onChange={e => setForm(p => ({ ...p, phone: e.target.value }))} /></div>
            <div className="form-group"><label className="form-label">Address</label><input className="form-input" value={form.address} onChange={e => setForm(p => ({ ...p, address: e.target.value }))} /></div>
          </div>
          <div className="modal-footer"><button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button><button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Add'}</button></div>
        </form>
      </div>
    </div>
  );
}

function QuickDoctorModal({ onClose, onSave }) {
  const [form, setForm] = useState({ name: '', hospital: '', phone: '', specialization: '' });
  const [saving, setSaving] = useState(false);
  const showToast = useToast();
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return showToast('Name required', 'error');
    setSaving(true);
    try { const d = await api.createDoctor(form); onSave(d); } catch (err) { showToast(err.message, 'error'); }
    setSaving(false);
  };
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" style={{ maxWidth: 400 }} onClick={e => e.stopPropagation()}>
        <div className="modal-header"><h2>New Doctor</h2><button className="modal-close" onClick={onClose}><X size={18}/></button></div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="form-group"><label className="form-label">Name *</label><input className="form-input" value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} autoFocus /></div>
            <div className="form-group"><label className="form-label">Hospital</label><input className="form-input" value={form.hospital} onChange={e => setForm(p => ({ ...p, hospital: e.target.value }))} /></div>
            <div className="form-group"><label className="form-label">Phone</label><input className="form-input" value={form.phone} onChange={e => setForm(p => ({ ...p, phone: e.target.value }))} /></div>
            <div className="form-group"><label className="form-label">Specialization</label><input className="form-input" value={form.specialization} onChange={e => setForm(p => ({ ...p, specialization: e.target.value }))} /></div>
          </div>
          <div className="modal-footer"><button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button><button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Add'}</button></div>
        </form>
      </div>
    </div>
  );
}
