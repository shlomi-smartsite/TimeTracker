import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { timeEntriesAPI, projectsAPI, clientsAPI } from '../services/api';
import Layout from '../components/Layout';
import { Link } from 'react-router-dom';
import './Home.css';

function Home() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [recentEntries, setRecentEntries] = useState([]);
  const [projects, setProjects] = useState([]);
  const [clients, setClients] = useState([]);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      const [statsRes, entriesRes, projectsRes, clientsRes] = await Promise.all([
        timeEntriesAPI.getStats(),
        timeEntriesAPI.getAll(),
        projectsAPI.getAll(),
        clientsAPI.getAll()
      ]);
      setStats(statsRes.data);
      setRecentEntries(entriesRes.data.slice(0, 5));
      setProjects(projectsRes.data);
      setClients(clientsRes.data);
    } catch (error) {
      console.error('Error loading dashboard:', error);
    }
  };

  const formatDuration = (seconds) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    return `${hours}:${String(minutes).padStart(2, '0')}`;
  };

  const formatDate = (date) => {
    return new Date(date).toLocaleDateString('he-IL', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  };

  return (
    <Layout>
      <div className="home-container">
        <div className="page-header-home">
          <div>
            <h1>🏠 שלום, {user?.name}!</h1>
            <p>סקירה כללית על הפעילות שלך</p>
          </div>
          <Link to="/timer" className="quick-timer-btn">
            ⏱️ התחל טיימר
          </Link>
        </div>

        <main className="main-content">
          {stats && (
            <div className="stats-grid">
              <div className="stat-card blue">
                <div className="stat-icon">⏱️</div>
                <div className="stat-info">
                  <div className="stat-value">{formatDuration(stats.totalSeconds)}</div>
                  <div className="stat-label">סה"כ שעות</div>
                </div>
              </div>
              <div className="stat-card green">
                <div className="stat-icon">📁</div>
                <div className="stat-info">
                  <div className="stat-value">{projects.length}</div>
                  <div className="stat-label">פרויקטים</div>
                </div>
              </div>
              <div className="stat-card yellow">
                <div className="stat-icon">👥</div>
                <div className="stat-info">
                  <div className="stat-value">{clients.length}</div>
                  <div className="stat-label">לקוחות</div>
                </div>
              </div>
              <div className="stat-card red">
                <div className="stat-icon">📝</div>
                <div className="stat-info">
                  <div className="stat-value">{stats.totalEntries}</div>
                  <div className="stat-label">רשומות</div>
                </div>
              </div>
            </div>
          )}

          <div className="dashboard-grid">
            <div className="dashboard-section">
              <div className="section-header">
                <h3>📝 רשומות אחרונות</h3>
                <Link to="/timer" className="section-link">ראה הכל →</Link>
              </div>
              <div className="recent-entries">
                {recentEntries.length === 0 ? (
                  <div className="empty-small">
                    <p>אין רשומות עדיין</p>
                    <Link to="/timer" className="small-link">התחל לעקוב אחרי זמן →</Link>
                  </div>
                ) : (
                  recentEntries.map(entry => (
                    <div key={entry.id} className="entry-item">
                      <div className="entry-left">
                        <div className="entry-desc">
                          {entry.description || 'ללא תיאור'}
                        </div>
                        <div className="entry-meta-small">
                          {entry.project && (
                            <span style={{ color: entry.project.color }}>
                              📁 {entry.project.name}
                            </span>
                          )}
                          <span className="entry-date">{formatDate(entry.startTime)}</span>
                        </div>
                      </div>
                      <div className="entry-duration-small">
                        {entry.duration ? formatDuration(entry.duration) : '⏱️'}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="dashboard-section">
              <div className="section-header">
                <h3>📊 פרויקטים פעילים</h3>
                <Link to="/projects" className="section-link">נהל →</Link>
              </div>
              <div className="project-list">
                {projects.filter(p => p.isActive).slice(0, 5).map(project => (
                  <div key={project.id} className="project-item">
                    <div
                      className="project-color-dot"
                      style={{ backgroundColor: project.color }}
                    ></div>
                    <div className="project-item-info">
                      <div className="project-item-name">{project.name}</div>
                      {project.hourlyRate && (
                        <div className="project-item-rate">₪{project.hourlyRate}/שעה</div>
                      )}
                    </div>
                    <div className="project-item-count">
                      {project._count?.timeEntries || 0} רשומות
                    </div>
                  </div>
                ))}
                {projects.filter(p => p.isActive).length === 0 && (
                  <div className="empty-small">
                    <p>אין פרויקטים פעילים</p>
                    <Link to="/projects" className="small-link">צור פרויקט →</Link>
                  </div>
                )}
              </div>
            </div>
          </div>

          {stats && stats.byProject.length > 0 && (
            <div className="chart-section">
              <h3>📊 התפלגות שעות לפי פרויקט</h3>
              <div className="projects-chart">
                {stats.byProject.slice(0, 5).map(item => (
                  <div key={item.project.id} className="chart-item">
                    <div className="chart-header">
                      <div
                        className="chart-color"
                        style={{ backgroundColor: item.project.color }}
                      ></div>
                      <span className="chart-name">{item.project.name}</span>
                      <span className="chart-duration">{formatDuration(item.duration)}</span>
                    </div>
                    <div className="chart-bar">
                      <div
                        className="chart-fill"
                        style={{
                          width: `${(item.duration / stats.totalSeconds) * 100}%`,
                          backgroundColor: item.project.color
                        }}
                      ></div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </main>
      </div>
    </Layout>
  );
}

export default Home;
