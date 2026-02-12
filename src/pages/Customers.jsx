import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { Search, Plus, Edit, Phone, MapPin, User, IndianRupee, Trash2, X } from 'lucide-react';

export default function Customers() {
  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showPayModal, setShowPayModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [selectedCust, setSelectedCust] = useState(null);
  const [payAmount, setPayAmount] = useState('');
  const [formData, setFormData] = useState({ name: '', phone: '', address: '' });

  const fetchCustomers = async () => {
    try {
      setLoading(true);
      const data = await api.get('/customers', { search });
      setCustomers(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomers();
  }, [search]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editing) {
        await api.put(`/customers/${editing.id}`, formData);
      } else {
        await api.post('/customers', formData);
      }
      setShowModal(false);
      setEditing(null);
      setFormData({ name: '', phone: '', address: '' });
      fetchCustomers();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleEdit = (customer) => {
    setEditing(customer);
    setFormData({ name: customer.name, phone: customer.phone, address: customer.address });
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this customer?')) return;
    try {
      await api.delete(`/customers/${id}`);
      fetchCustomers();
    } catch (err) {
      alert(err.message);
    }
  };

  const handlePayCredit = async (e) => {
    e.preventDefault();
    if (!payAmount || isNaN(payAmount)) return;
    try {
      await api.post(`/customers/${selectedCust.id}/pay-credit`, { amount: parseFloat(payAmount) });
      setShowPayModal(false);
      setPayAmount('');
      fetchCustomers();
    } catch (err) {
      alert(err.message);
    }
  };

  return (
    <div>
      <div className="toolbar">
        <div className="toolbar-left">
          <h2 className="section-title">Customers</h2>
          <div className="search-box">
            <Search />
            <input 
              type="text" 
              placeholder="Search customers..." 
              className="form-input"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
        </div>
        <div className="toolbar-right">
          <button className="btn btn-primary" onClick={() => { setEditing(null); setFormData({ name: '', phone: '', address: '' }); setShowModal(true); }}>
            <Plus size={16} /> New Customer
          </button>
        </div>
      </div>

      <div className="glass-card" style={{ padding: 0, overflow: 'hidden' }}>
        <table className="data-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Phone</th>
              <th>Address</th>
              <th>Credit Balance</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan="5" className="text-center">Loading...</td></tr>
            ) : customers.length === 0 ? (
              <tr><td colSpan="5" className="text-center">No customers found</td></tr>
            ) : (
              customers.map(c => (
                <tr key={c.id}>
                  <td>
                    <div className="flex items-center gap-2">
                      <User size={16} className="text-muted" />
                      <span style={{ fontWeight: 500 }}>{c.name}</span>
                    </div>
                  </td>
                  <td>{c.phone}</td>
                  <td>{c.address}</td>
                  <td>
                    {c.credit_balance > 0 ? (
                      <span className="badge badge-red">₹{c.credit_balance.toFixed(2)}</span>
                    ) : (
                      <span className="text-muted">-</span>
                    )}
                  </td>
                  <td>
                    <div className="flex gap-2">
                      <button className="btn btn-secondary btn-sm" onClick={() => handleEdit(c)}>
                        <Edit size={14} />
                      </button>
                      <button className="btn btn-danger btn-sm" onClick={() => handleDelete(c.id)}>
                        <Trash2 size={14} />
                      </button>
                      {c.credit_balance > 0 && (
                        <button className="btn btn-success btn-sm" onClick={() => { setSelectedCust(c); setShowPayModal(true); }} title="Pay Credit">
                          <IndianRupee size={14} /> Pay
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2>{editing ? 'Edit Customer' : 'Add Customer'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}><X /></button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Customer Name *</label>
                  <input 
                    type="text" 
                    required 
                    className="form-input" 
                    value={formData.name}
                    onChange={e => setFormData({...formData, name: e.target.value})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone Number</label>
                  <input 
                    type="text" 
                    className="form-input" 
                    value={formData.phone}
                    onChange={e => setFormData({...formData, phone: e.target.value})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Address</label>
                  <textarea 
                    className="form-textarea" 
                    value={formData.address}
                    onChange={e => setFormData({...formData, address: e.target.value})}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Save Customer</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showPayModal && (
        <div className="modal-overlay">
          <div className="modal" style={{ maxWidth: 400 }}>
            <div className="modal-header">
              <h2>Pay Credit: {selectedCust?.name}</h2>
              <button className="modal-close" onClick={() => setShowPayModal(false)}><X /></button>
            </div>
            <form onSubmit={handlePayCredit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Credit Balance: ₹{selectedCust?.credit_balance.toFixed(2)}</label>
                  <label className="form-label">Amount to Pay</label>
                  <input 
                    type="number" 
                    step="0.01"
                    required 
                    className="form-input" 
                    value={payAmount}
                    onChange={e => setPayAmount(e.target.value)}
                    autoFocus
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowPayModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-success">Record Payment</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
