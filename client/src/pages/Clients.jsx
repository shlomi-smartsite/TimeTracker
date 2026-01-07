import { useState, useEffect } from 'react';
import { clientsAPI } from '../services/api';
import Layout from '../components/Layout';
import './Clients.css';

function Clients() {
  const [clients, setClients] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [editingClient, setEditingClient] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    color: '#4A90E2'
  });

  useEffect(() => {
    loadClients();
  }, []);

  const loadClients = async () => {
    try {
      const response = await clientsAPI.getAll();
      setClients(response.data);
    } catch (error) {
      console.error('Error loading clients:', error);
    }
  };

  const handleOpenModal = (client = null) => {
    if (client) {
      setEditingClient(client);
      setFormData({
        name: client.name,
        email: client.email || '',
        phone: client.phone || '',
        color: client.color || '#4A90E2'
      });
    } else {
      setEditingClient(null);
      setFormData({
        name: '',
        email: '',
        phone: '',
        color: '#4A90E2'
      });
    }
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setEditingClient(null);
  };

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingClient) {
        await clientsAPI.update(editingClient.id, formData);
      } else {
        await clientsAPI.create(formData);
      }
      loadClients();
      handleCloseModal();
    } catch (error) {
      alert(error.response?.data?.error || 'שגיאה בשמירת הלקוח');
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('האם אתה בטוח שברצונך למחוק לקוח זה?')) {
      try {
        await clientsAPI.delete(id);
        loadClients();
      } catch (error) {
        alert('שגיאה במחיקת הלקוח');
      }
    }
  };

  const colors = [
    '#4A90E2', '#7ED321', '#F5A623', '#E94B3C',
    '#9013FE', '#50E3C2', '#BD10E0', '#F8E71C'
  ];

  return (
    <Layout>
      <div className="clients-page">
        <div className="page-header">
          <div>
            <h1>👥 ניהול לקוחות</h1>
            <p>נהל את הלקוחות שלך</p>
          </div>
          <button className="add-btn" onClick={() => handleOpenModal()}>
            ➕ לקוח חדש
          </button>
        </div>

        <div className="clients-grid">
          {clients.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">👥</div>
              <p>אין לקוחות עדיין</p>
              <button className="empty-btn" onClick={() => handleOpenModal()}>
                ➕ הוסף לקוח ראשון
              </button>
            </div>
          ) : (
            clients.map(client => (
              <div key={client.id} className="client-card">
                <div
                  className="client-header"
                  style={{ background: `linear-gradient(135deg, ${client.color}, ${client.color}dd)` }}
                >
                  <div className="client-avatar">
                    {client.name.charAt(0).toUpperCase()}
                  </div>
                </div>

                <div className="client-body">
                  <h3>{client.name}</h3>
                  
                  <div className="client-info">
                    {client.email && (
                      <div className="info-item">
                        <span className="info-icon">📧</span>
                        <span className="info-text">{client.email}</span>
                      </div>
                    )}
                    {client.phone && (
                      <div className="info-item">
                        <span className="info-icon">📱</span>
                        <span className="info-text">{client.phone}</span>
                      </div>
                    )}
                  </div>

                  <div className="client-stats">
                    <div className="stat-item">
                      <span className="stat-icon">📁</span>
                      <span>{client._count?.projects || 0} פרויקטים</span>
                    </div>
                    <div className="stat-item">
                      <span className="stat-icon">⏱️</span>
                      <span>{client._count?.timeEntries || 0} רשומות</span>
                    </div>
                  </div>
                </div>

                <div className="client-actions">
                  <button
                    className="edit-btn"
                    onClick={() => handleOpenModal(client)}
                  >
                    ✏️ ערוך
                  </button>
                  <button
                    className="delete-btn"
                    onClick={() => handleDelete(client.id)}
                  >
                    🗑️ מחק
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {showModal && (
          <div className="modal-overlay" onClick={handleCloseModal}>
            <div className="modal" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h2>{editingClient ? '✏️ ערוך לקוח' : '➕ לקוח חדש'}</h2>
                <button className="close-btn" onClick={handleCloseModal}>✕</button>
              </div>

              <form onSubmit={handleSubmit} className="modal-form">
                <div className="form-group">
                  <label htmlFor="name">שם הלקוח *</label>
                  <input
                    type="text"
                    id="name"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    required
                    placeholder="שם הלקוח"
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="email">אימייל</label>
                  <input
                    type="email"
                    id="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="client@example.com"
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="phone">טלפון</label>
                  <input
                    type="tel"
                    id="phone"
                    name="phone"
                    value={formData.phone}
                    onChange={handleChange}
                    placeholder="050-1234567"
                  />
                </div>

                <div className="form-group">
                  <label>צבע</label>
                  <div className="color-picker">
                    {colors.map(color => (
                      <div
                        key={color}
                        className={`color-option ${formData.color === color ? 'selected' : ''}`}
                        style={{ backgroundColor: color }}
                        onClick={() => setFormData({ ...formData, color })}
                      />
                    ))}
                  </div>
                </div>

                <div className="modal-actions">
                  <button type="submit" className="submit-btn">
                    {editingClient ? '💾 שמור שינויים' : '➕ הוסף לקוח'}
                  </button>
                  <button type="button" className="cancel-btn" onClick={handleCloseModal}>
                    ❌ ביטול
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}

export default Clients;
