import { useState, useEffect } from 'react';
import { profileAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import Layout from '../components/Layout';
import './Profile.css';

function Profile() {
  const { user, login } = useAuth();
  const [formData, setFormData] = useState({
    name: '',
    bio: '',
    phone: '',
    hourlyRate: ''
  });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    try {
      const response = await profileAPI.getMe();
      setFormData({
        name: response.data.name || '',
        bio: response.data.bio || '',
        phone: response.data.phone || '',
        hourlyRate: response.data.hourlyRate || ''
      });
    } catch (error) {
      console.error('Error loading profile:', error);
    }
  };

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');

    try {
      const response = await profileAPI.updateMe(formData);
      
      // Update user in context
      const token = localStorage.getItem('token');
      login(token, response.data);
      
      setMessage('הפרופיל עודכן בהצלחה! ✅');
      setTimeout(() => setMessage(''), 3000);
    } catch (error) {
      setMessage('שגיאה בעדכון הפרופיל ❌');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Layout>
      <div className="profile-page">
        <div className="page-header">
          <h1>👤 הפרופיל שלי</h1>
          <p>ערוך את הפרטים האישיים שלך</p>
        </div>

        <div className="profile-container">
          <div className="profile-card">
            <div className="profile-avatar-section">
              <div className="profile-avatar-large">
                {user?.avatar ? (
                  <img src={user.avatar} alt={user.name} />
                ) : (
                  <div className="avatar-placeholder-large">
                    {user?.name?.charAt(0).toUpperCase()}
                  </div>
                )}
              </div>
              <div className="profile-info-header">
                <h2>{user?.name}</h2>
                <p>{user?.email}</p>
                <span className="role-badge">
                  {user?.role === 'employee' ? '👨‍💼 עובד' : user?.role}
                </span>
              </div>
            </div>

            {message && (
              <div className={`message ${message.includes('✅') ? 'success' : 'error'}`}>
                {message}
              </div>
            )}

            <form onSubmit={handleSubmit} className="profile-form">
              <div className="form-section">
                <h3>פרטים אישיים</h3>
                
                <div className="form-group">
                  <label htmlFor="name">שם מלא *</label>
                  <input
                    type="text"
                    id="name"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    required
                    placeholder="הכנס את שמך המלא"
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
                  <label htmlFor="bio">תיאור</label>
                  <textarea
                    id="bio"
                    name="bio"
                    value={formData.bio}
                    onChange={handleChange}
                    rows="4"
                    placeholder="ספר קצת על עצמך..."
                  />
                </div>
              </div>

              <div className="form-section">
                <h3>הגדרות עבודה</h3>
                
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
                  <small className="form-hint">
                    שכר ברירת מחדל לפרויקטים ללא תעריף ספציפי
                  </small>
                </div>
              </div>

              <div className="form-actions">
                <button type="submit" className="save-btn" disabled={loading}>
                  {loading ? '💾 שומר...' : '💾 שמור שינויים'}
                </button>
                <button type="button" className="cancel-btn" onClick={loadProfile}>
                  ❌ בטל
                </button>
              </div>
            </form>
          </div>

          <div className="stats-sidebar">
            <div className="stat-box">
              <div className="stat-icon">📅</div>
              <div className="stat-content">
                <div className="stat-label">חבר מאז</div>
                <div className="stat-value">
                  {user?.createdAt ? new Date(user.createdAt).toLocaleDateString('he-IL') : '-'}
                </div>
              </div>
            </div>

            <div className="stat-box">
              <div className="stat-icon">💰</div>
              <div className="stat-content">
                <div className="stat-label">שכר לשעה</div>
                <div className="stat-value">
                  {formData.hourlyRate ? `₪${formData.hourlyRate}` : 'לא מוגדר'}
                </div>
              </div>
            </div>

            <div className="stat-box">
              <div className="stat-icon">🎯</div>
              <div className="stat-content">
                <div className="stat-label">תפקיד</div>
                <div className="stat-value">
                  {user?.role === 'employee' ? 'עובד' : user?.role}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}

export default Profile;
