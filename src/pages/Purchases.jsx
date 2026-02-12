import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { Search, Plus, Eye, Calendar, User, Package } from 'lucide-react';

export default function Purchases() {
  const [view, setView] = useState('list'); // list, create, detail
  const [purchases, setPurchases] = useState([]);
  const [loading, setLoading] = useState(false);
  
  // Create state
  const [suppliers, setSuppliers] = useState([]);
  const [medicines, setMedicines] = useState([]);
  const [searchMed, setSearchMed] = useState('');
  const [medResults, setMedResults] = useState([]);
  
  const [formData, setFormData] = useState({
    supplier_id: '',
    invoice_number: '',
    purchase_date: new Date().toISOString().slice(0, 10),
    notes: ''
  });
  
  const [items, setItems] = useState([]);
  const [currentItem, setCurrentItem] = useState({
    medicine_id: '',
    medicine_name: '',
    batch_number: '',
    expiry_date: '',
    mfg_date: '',
    quantity: '',
    purchase_rate: '',
    selling_rate: '',
    mrp: ''
  });

  const [selectedPurchase, setSelectedPurchase] = useState(null);

  useEffect(() => {
    if (view === 'list') fetchPurchases();
    if (view === 'create') {
      fetchSuppliers();
      fetchMedicines();
    }
  }, [view]);

  const fetchPurchases = async () => {
    setLoading(true);
    try {
      const data = await api.get('/purchases');
      setPurchases(data);
    } finally {
      setLoading(false);
    }
  };

  const fetchSuppliers = async () => {
    const data = await api.get('/suppliers');
    setSuppliers(data);
  };

  const fetchMedicines = async () => {
    const data = await api.get('/medicines');
    setMedicines(data);
  };

  const handleSearchMed = (query) => {
    setSearchMed(query);
    if (!query) {
      setMedResults([]);
      return;
    }
    const lower = query.toLowerCase();
    const filtered = medicines.filter(m => 
      m.brand_name.toLowerCase().includes(lower) || 
      m.generic_name.toLowerCase().includes(lower)
    ).slice(0, 10);
    setMedResults(filtered);
  };

  const selectMedicine = (med) => {
    setCurrentItem({
      ...currentItem,
      medicine_id: med.id,
      medicine_name: med.brand_name,
      gst_percent: med.gst_percent
    });
    setSearchMed(med.brand_name);
    setMedResults([]);
  };

  const addItem = () => {
    if (!currentItem.medicine_id || !currentItem.batch_number || !currentItem.quantity || !currentItem.expiry_date) {
      alert('Please fill all required item fields');
      return;
    }
    setItems([...items, { ...currentItem, id: Date.now() }]);
    setCurrentItem({
      medicine_id: '',
      medicine_name: '',
      batch_number: '',
      expiry_date: '',
      mfg_date: '',
      quantity: '',
      purchase_rate: '',
      selling_rate: '',
      mrp: ''
    });
    setSearchMed('');
  };

  const removeItem = (id) => {
    setItems(items.filter(i => i.id !== id));
  };

  const handleSubmit = async () => {
    if (!formData.supplier_id) {
      alert('Please select a supplier');
      return;
    }
    if (items.length === 0) {
      alert('Please add at least one item');
      return;
    }

    try {
      await api.post('/purchases', {
        ...formData,
        items: items.map(i => ({
          medicine_id: i.medicine_id,
          batch_number: i.batch_number,
          expiry_date: i.expiry_date,
          mfg_date: i.mfg_date,
          quantity: parseInt(i.quantity),
          purchase_rate: parseFloat(i.purchase_rate),
          selling_rate: parseFloat(i.selling_rate),
          mrp: parseFloat(i.mrp)
        }))
      });
      setView('list');
      setItems([]);
      setFormData({
        supplier_id: '',
        invoice_number: '',
        purchase_date: new Date().toISOString().slice(0, 10),
        notes: ''
      });
    } catch (err) {
      alert(err.message);
    }
  };

  const viewDetail = async (id) => {
    try {
      const data = await api.get(`/purchases/${id}`);
      setSelectedPurchase(data);
      setView('detail');
    } catch (err) {
      console.error(err);
    }
  };

  if (view === 'create') {
    return (
      <div className="pb-8">
        <div className="toolbar">
          <button className="btn btn-secondary" onClick={() => setView('list')}>← Back</button>
          <h2 className="section-title mb-0">New Purchase Entry</h2>
          <div className="flex-1"></div>
          <button className="btn btn-primary" onClick={handleSubmit}>Save Purchase</button>
        </div>

        <div className="glass-card mb-4">
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Supplier *</label>
              <select 
                className="form-select"
                value={formData.supplier_id}
                onChange={e => setFormData({...formData, supplier_id: e.target.value})}
              >
                <option value="">Select Supplier</option>
                {suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Invoice Number</label>
              <input 
                type="text" 
                className="form-input"
                value={formData.invoice_number}
                onChange={e => setFormData({...formData, invoice_number: e.target.value})}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Purchase Date</label>
              <input 
                type="date" 
                className="form-input"
                value={formData.purchase_date}
                onChange={e => setFormData({...formData, purchase_date: e.target.value})}
              />
            </div>
          </div>
        </div>

        <div className="two-col mb-4">
          <div className="glass-card">
            <h3 className="text-sm font-semibold mb-3">Add Item</h3>
            <div className="form-group relative">
              <label className="form-label">Medicine Search *</label>
              <input 
                type="text" 
                className="form-input"
                placeholder="Type medicine name..."
                value={searchMed}
                onChange={e => handleSearchMed(e.target.value)}
              />
              {medResults.length > 0 && (
                <div className="autocomplete-dropdown">
                  {medResults.map(m => (
                    <div key={m.id} className="autocomplete-item" onClick={() => selectMedicine(m)}>
                      <div className="font-medium">{m.brand_name}</div>
                      <div className="item-subtitle">{m.company_name}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Batch No *</label>
                <input 
                  type="text" className="form-input"
                  value={currentItem.batch_number}
                  onChange={e => setCurrentItem({...currentItem, batch_number: e.target.value})}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Expiry Date *</label>
                <input 
                  type="date" className="form-input"
                  value={currentItem.expiry_date}
                  onChange={e => setCurrentItem({...currentItem, expiry_date: e.target.value})}
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Quantity *</label>
                <input 
                  type="number" className="form-input"
                  value={currentItem.quantity}
                  onChange={e => setCurrentItem({...currentItem, quantity: e.target.value})}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Purchase Rate</label>
                <input 
                  type="number" className="form-input"
                  value={currentItem.purchase_rate}
                  onChange={e => setCurrentItem({...currentItem, purchase_rate: e.target.value})}
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label">MRP</label>
                <input 
                  type="number" className="form-input"
                  value={currentItem.mrp}
                  onChange={e => setCurrentItem({...currentItem, mrp: e.target.value})}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Selling Rate</label>
                <input 
                  type="number" className="form-input"
                  value={currentItem.selling_rate}
                  onChange={e => setCurrentItem({...currentItem, selling_rate: e.target.value})}
                />
              </div>
            </div>

            <button className="btn btn-secondary w-full" onClick={addItem}>Add to List</button>
          </div>

          <div className="glass-card" style={{ padding: 0, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
            <div className="p-3 border-b border-gray-100 bg-gray-50">
              <h3 className="text-sm font-semibold">Items ({items.length})</h3>
            </div>
            <div className="overflow-y-auto flex-1 p-0">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Item</th>
                    <th>Batch</th>
                    <th>Qty</th>
                    <th>Total</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {items.map(item => (
                    <tr key={item.id}>
                      <td>{item.medicine_name}</td>
                      <td>{item.batch_number}</td>
                      <td>{item.quantity}</td>
                      <td>{(item.quantity * item.purchase_rate).toFixed(2)}</td>
                      <td>
                        <button className="text-red-500 hover:text-red-700" onClick={() => removeItem(item.id)}>×</button>
                      </td>
                    </tr>
                  ))}
                  {items.length === 0 && (
                    <tr><td colSpan="5" className="text-center py-8 text-muted">No items added yet</td></tr>
                  )}
                </tbody>
              </table>
            </div>
            <div className="p-3 bg-gray-50 border-t border-gray-100 text-right font-bold">
              Total: ₹{items.reduce((sum, i) => sum + (i.quantity * i.purchase_rate), 0).toFixed(2)}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (view === 'detail' && selectedPurchase) {
    return (
      <div>
        <div className="toolbar">
          <button className="btn btn-secondary" onClick={() => setView('list')}>← Back</button>
          <h2 className="section-title mb-0">Purchase Details #{selectedPurchase.id}</h2>
        </div>

        <div className="glass-card mb-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <div className="text-muted text-xs">Supplier</div>
              <div className="font-medium">{selectedPurchase.supplier_name}</div>
            </div>
            <div>
              <div className="text-muted text-xs">Invoice No</div>
              <div className="font-medium">{selectedPurchase.invoice_number}</div>
            </div>
            <div>
              <div className="text-muted text-xs">Date</div>
              <div className="font-medium">{selectedPurchase.purchase_date}</div>
            </div>
            <div>
              <div className="text-muted text-xs">Total Amount</div>
              <div className="font-bold text-lg text-primary">₹{selectedPurchase.total_amount.toFixed(2)}</div>
            </div>
          </div>
        </div>

        <div className="glass-card" style={{ padding: 0 }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Medicine</th>
                <th>Batch</th>
                <th>Expiry</th>
                <th>Qty</th>
                <th>Rate</th>
                <th>MRP</th>
                <th>Total</th>
              </tr>
            </thead>
            <tbody>
              {selectedPurchase.items && selectedPurchase.items.map((item, i) => (
                <tr key={i}>
                  <td>{item.brand_name}</td>
                  <td>{item.batch_number}</td>
                  <td>{item.expiry_date}</td>
                  <td>{item.quantity}</td>
                  <td>{item.purchase_rate}</td>
                  <td>{item.mrp}</td>
                  <td>{(item.quantity * item.purchase_rate).toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="toolbar">
        <h2 className="section-title">Purchase History</h2>
        <button className="btn btn-primary" onClick={() => setView('create')}>
          <Plus size={16} /> New Purchase
        </button>
      </div>

      <div className="glass-card" style={{ padding: 0 }}>
        <table className="data-table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Supplier</th>
              <th>Invoice No</th>
              <th>Items</th>
              <th>Total Amount</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan="6" className="text-center">Loading...</td></tr>
            ) : purchases.length === 0 ? (
              <tr><td colSpan="6" className="text-center">No purchases found</td></tr>
            ) : (
              purchases.map(p => (
                <tr key={p.id}>
                  <td>{p.purchase_date.slice(0, 10)}</td>
                  <td>{p.supplier_name}</td>
                  <td>{p.invoice_number}</td>
                  <td>-</td>
                  <td className="font-medium">₹{p.total_amount.toFixed(2)}</td>
                  <td>
                    <button className="btn btn-secondary btn-sm" onClick={() => viewDetail(p.id)}>
                      <Eye size={14} /> View
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
