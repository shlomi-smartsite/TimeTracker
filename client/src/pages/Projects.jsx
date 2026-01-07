import { useState, useEffect } from 'react';
import { projectsAPI, clientsAPI } from '../services/api';
import Layout from '../components/Layout';
import './Projects.css';

function Projects() {
  const [projects, setProjects] = useState([]);
  const [clients, setClients] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [editingProject, setEditingProject] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    color: '#7ED321',
    hourlyRate: '',
    clientId: '',
    isActive: true
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [projectsRes, clientsRes] = await Promise.all([
        projectsAPI.getAll(),
        clientsAPI.getAll()
      ]);
      setProjects(projectsRes.data);
      setClients(clientsRes.data);
    } catch (error) {
      console.error('Error loading data:', error);
    }
  };

  const handleOpenModal = (project = null) => {
    if (project) {
      setEditingProject(project);
      setFormData({
        name: project.name,
        description: project.description || '',
        color: project.color || '#7ED321',
        hourlyRate: project.hourlyRate || '',
        clientId: project.clientId || '',
        isActive: project.isActive
      });
    } else {
      setEditingProject(null);
      setFormData({
        name: '',
        description: '',
        color: '#7ED321',
        hourlyRate: '',
        clientId: '',
        isActive: true
      });
    }
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setEditingProject(null);
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData({
      ...formData,
      [name]: type === 'checkbox' ? checked : value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingProject) {
        await projectsAPI.update(editingProject.id, formData);
      } else {
        await projectsAPI.create(formData);
      }
      loadData();
      handleCloseModal();
    } catch (error) {
      alert(error.response?.data?.error || 'שגיאה בשמירת הפרויקט');
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('האם אתה בטוח שברצונך למחוק פרויקט זה?')) {
      try {
        await projectsAPI.delete(id);
        loadData();
      } catch (error) {
        alert('שגיאה במחיקת הפרויקט');
      }
    }
  };

  const colors = [
    '#7ED321', '#4A90E2', '#F5A623', '#E94B3C',
    '#9013FE', '#50E3C2', '#BD10E0', '#F8E71C'
  ];

  return (
    <Layout>
      <div className="projects-page">
        <div className="page-header">
          <div>
            <h1>📁 ניהול פרויקטים</h1>
            <p>צור וערוך את הפרויקטים שלך</p>
          </div>
          <button className="add-btn" onClick={() => handleOpenModal()}>
            ➕ פרויקט חדש
          </button>
        </div>

        <div className="projects-grid">
          {projects.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">📁</div>
              <p>אין פרויקטים עדיין</p>
              <button className="empty-btn" onClick={() => handleOpenModal()}>
                ➕ צור פרויקט ראשון
              </button>
            </div>
          ) : (
            projects.map(project => (
              <div key={project.id} className="project-card">
                <div className="project-header">
                  <div
                    className="project-color-bar"
                    style={{ backgroundColor: project.color }}
                  ></div>
                  <div className="project-status">
                    {project.isActive ? (
                      <span className="status-badge active">✓ פעיל</span>
                    ) : (
                      <span className="status-badge inactive">⏸ לא פעיל</span>
                    )}
                  </div>
                </div>

                <div className="project-body">
                  <h3>{project.name}</h3>
                  {project.description && (
                    <p className="project-description">{project.description}</p>
                  )}

                  <div className="project-meta">
                    {project.client && (
                      <div className="meta-item">
                        <span className="meta-icon">👤</span>
                        <span>{project.client.name}</span>
                      </div>
                    )}
                    {project.hourlyRate && (
                      <div className="meta-item">
                        <span className="meta-icon">💰</span>
                        <span>₪{project.hourlyRate}/שעה</span>
                      </div>
                    )}
                    <div className="meta-item">
                      <span className="meta-icon">⏱️</span>
                      <span>{project._count?.timeEntries || 0} רשומות</span>
                    </div>
                  </div>
                </div>

                <div className="project-actions">
                  <button
                    className="edit-btn"
                    onClick={() => handleOpenModal(project)}
                  >
                    ✏️ ערוך
                  </button>
                  <button
                    className="delete-btn"
                    onClick={() => handleDelete(project.id)}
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
                <h2>{editingProject ? '✏️ ערוך פרויקט' : '➕ פרויקט חדש'}</h2>
                <button className="close-btn" onClick={handleCloseModal}>✕</button>
              </div>

              <form onSubmit={handleSubmit} className="modal-form">
                <div className="form-group">
                  <label htmlFor="name">שם הפרויקט *</label>
                  <input
                    type="text"
                    id="name"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    required
                    placeholder="שם הפרויקט"
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="description">תיאור</label>
                  <textarea
                    id="description"
                    name="description"
                    value={formData.description}
                    onChange={handleChange}
                    rows="3"
                    placeholder="תיאור הפרויקט..."
                  />
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="clientId">לקוח</label>
                    <select
                      id="clientId"
                      name="clientId"
                      value={formData.clientId}
                      onChange={handleChange}
                    >
                      <option value="">ללא לקוח</option>
                      {clients.map(client => (
                        <option key={client.id} value={client.id}>
                          {client.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="form-group">
                    <label htmlFor="hourlyRate">שכר לשעה (₪)</label>
                    <input
                      type="number"
                      id="hourlyRate"
                      name="hourlyRate"
                      value={formData.hourlyRate}
                      onChange={handleChange}
                      step="0.01"
                      min="0"
                      placeholder="0.00"
                    />
                  </div>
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

                <div className="form-group">
                  <label className="checkbox-label">
                    <input
                      type="checkbox"
                      name="isActive"
                      checked={formData.isActive}
                      onChange={handleChange}
                    />
                    <span>פרויקט פעיל</span>
                  </label>
                </div>

                <div className="modal-actions">
                  <button type="submit" className="submit-btn">
                    {editingProject ? '💾 שמור שינויים' : '➕ צור פרויקט'}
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

export default Projects;
