import { useState, useEffect } from 'react';
import { timeEntriesAPI, projectsAPI } from '../services/api';
import Timer from '../components/Timer';
import Layout from '../components/Layout';
import './TimeTracker.css';

function TimeTracker() {
  const [timeEntries, setTimeEntries] = useState([]);
  const [stats, setStats] = useState(null);
  const [filterProject, setFilterProject] = useState('');
  const [projects, setProjects] = useState([]);
  const [expandedSessions, setExpandedSessions] = useState(new Set());
  const [activeTimerId, setActiveTimerId] = useState(null);

  useEffect(() => {
    loadData();
    checkActiveTimer();
    
    // Listen for timer updates
    window.addEventListener('timeEntryUpdated', () => {
      loadData();
      checkActiveTimer();
    });
    return () => window.removeEventListener('timeEntryUpdated', loadData);
  }, [filterProject]);

  const checkActiveTimer = async () => {
    try {
      const response = await timeEntriesAPI.getActive();
      if (response.data) {
        setActiveTimerId(response.data.id);
      } else {
        setActiveTimerId(null);
      }
    } catch (error) {
      console.error('Error checking active timer:', error);
      setActiveTimerId(null);
    }
  };

  const loadData = async () => {
    try {
      const params = filterProject ? { projectId: filterProject } : {};
      const [entriesRes, statsRes, projectsRes] = await Promise.all([
        timeEntriesAPI.getAll(params),
        timeEntriesAPI.getStats(params),
        projectsAPI.getAll()
      ]);
      setTimeEntries(entriesRes.data);
      setStats(statsRes.data);
      setProjects(projectsRes.data);
    } catch (error) {
      console.error('Error loading data:', error);
    }
  };

  // Group entries by sessionId
  const groupEntriesBySession = () => {
    const sessions = {};
    const standalone = [];

    timeEntries.forEach(entry => {
      if (entry.sessionId) {
        if (!sessions[entry.sessionId]) {
          sessions[entry.sessionId] = [];
        }
        sessions[entry.sessionId].push(entry);
      } else {
        standalone.push(entry);
      }
    });

    // Convert to array and calculate totals
    const sessionGroups = Object.entries(sessions).map(([sessionId, entries]) => {
      const sortedEntries = entries.sort((a, b) => new Date(a.startTime) - new Date(b.startTime));
      const totalDuration = entries.reduce((sum, e) => sum + (e.duration || 0), 0);
      return {
        sessionId,
        entries: sortedEntries,
        totalDuration,
        firstEntry: sortedEntries[0],
        isGroup: true
      };
    });

    // Combine and sort by start time
    const combined = [
      ...sessionGroups,
      ...standalone.map(e => ({ ...e, isGroup: false }))
    ];

    return combined.sort((a, b) => {
      const aTime = a.isGroup ? a.firstEntry.startTime : a.startTime;
      const bTime = b.isGroup ? b.firstEntry.startTime : b.startTime;
      return new Date(bTime) - new Date(aTime);
    });
  };

  const toggleSession = (sessionId) => {
    const newExpanded = new Set(expandedSessions);
    if (newExpanded.has(sessionId)) {
      newExpanded.delete(sessionId);
    } else {
      newExpanded.add(sessionId);
    }
    setExpandedSessions(newExpanded);
  };

  const handleContinue = async (entry) => {
    // Check if there's already an active timer
    if (activeTimerId !== null) {
      alert('יש כבר טיימר פעיל. עצור אותו לפני שתמשיך אחר.');
      return;
    }

    try {
      const tagsArray = entry.tags ? JSON.parse(entry.tags) : null;
      await timeEntriesAPI.start({
        description: entry.description || null,
        projectId: entry.projectId || null,
        tags: tagsArray,
        sessionId: entry.sessionId || `session-${entry.id}` // Create or continue session
      });
      
      // Trigger refresh for Timer component and list
      window.dispatchEvent(new Event('timeEntryUpdated'));
      loadData();
      checkActiveTimer();
    } catch (error) {
      alert(error.response?.data?.error || 'שגיאה בהמשך הטיימר');
    }
  };

  const formatDuration = (seconds) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return `${hours}:${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const formatDate = (date) => {
    return new Date(date).toLocaleDateString('he-IL', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  };

  const formatTime = (date) => {
    return new Date(date).toLocaleTimeString('he-IL', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const handleDelete = async (id) => {
    if (window.confirm('האם אתה בטוח שברצונך למחוק רשומה זו?')) {
      try {
        await timeEntriesAPI.delete(id);
        loadData();
      } catch (error) {
        alert('שגיאה במחיקת הרשומה');
      }
    }
  };

  return (
    <Layout>
      <div className="time-tracker-container">
        <div className="page-header-simple">
          <h1>⏱️ טיימר</h1>
          <p>מעקב אחרי שעות העבודה שלך</p>
        </div>

        <main className="main-content">
        <Timer />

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
              <div className="stat-icon">📝</div>
              <div className="stat-info">
                <div className="stat-value">{stats.totalEntries}</div>
                <div className="stat-label">רשומות</div>
              </div>
            </div>
            <div className="stat-card yellow">
              <div className="stat-icon">📊</div>
              <div className="stat-info">
                <div className="stat-value">{stats.byProject.length}</div>
                <div className="stat-label">פרויקטים</div>
              </div>
            </div>
            <div className="stat-card red">
              <div className="stat-icon">👥</div>
              <div className="stat-info">
                <div className="stat-value">{stats.byClient.length}</div>
                <div className="stat-label">לקוחות</div>
              </div>
            </div>
          </div>
        )}

        <div className="entries-section">
          <div className="section-header">
            <h3>רשומות אחרונות</h3>
            <select
              value={filterProject}
              onChange={(e) => setFilterProject(e.target.value)}
              className="filter-select"
            >
              <option value="">כל הפרויקטים</option>
              {projects.map(project => (
                <option key={project.id} value={project.id}>
                  {project.name}
                </option>
              ))}
            </select>
          </div>

          <div className="entries-list">
            {groupEntriesBySession().length === 0 ? (
              <div className="empty-state">
                <div className="empty-icon">📭</div>
                <p>אין רשומות עדיין</p>
                <p className="empty-subtitle">התחל לעקוב אחרי הזמן שלך!</p>
              </div>
            ) : (
              groupEntriesBySession().map((item, idx) => {
                if (item.isGroup) {
                  const isExpanded = expandedSessions.has(item.sessionId);
                  const firstEntry = item.firstEntry;
                  const hasActiveTimer = item.entries.some(e => e.id === activeTimerId);
                  
                  return (
                    <div key={item.sessionId} className="session-group">
                      <div className={`entry-card session-header ${hasActiveTimer ? 'active-entry' : ''}`}>
                        <div className="entry-main">
                          <div className="entry-left">
                            <button 
                              className="expand-btn"
                              onClick={() => toggleSession(item.sessionId)}
                            >
                              {isExpanded ? '▼' : '▶'}
                            </button>
                            <div className="entry-description">
                              {hasActiveTimer && <span className="running-badge">🔴 רץ</span>}
                              {firstEntry.description || 'ללא תיאור'} 
                              <span className="session-badge">📊 {item.entries.length} פעימות</span>
                            </div>
                            <div className="entry-meta">
                              {firstEntry.project && (
                                <span className="entry-badge project" style={{ borderColor: firstEntry.project.color }}>
                                  📁 {firstEntry.project.name}
                                </span>
                              )}
                              {firstEntry.client && (
                                <span className="entry-badge client" style={{ borderColor: firstEntry.client.color }}>
                                  👤 {firstEntry.client.name}
                                </span>
                              )}
                              {firstEntry.tags && JSON.parse(firstEntry.tags).map((tag, idx) => (
                                <span key={idx} className="entry-badge tag">
                                  🏷️ {tag}
                                </span>
                              ))}
                            </div>
                          </div>
                          <div className="entry-right">
                            <div className="entry-duration total">
                              {formatDuration(item.totalDuration)}
                            </div>
                            <div className="entry-time">
                              {formatDate(firstEntry.startTime)}
                            </div>
                            <button
                              onClick={() => handleContinue(firstEntry)}
                              className="continue-btn"
                              title="המשך טיימר"
                              disabled={activeTimerId !== null && !hasActiveTimer}
                            >
                              ▶️
                            </button>
                            <button
                              onClick={() => handleDelete(firstEntry.id)}
                              className="delete-btn"
                            >
                              🗑️
                            </button>
                          </div>
                        </div>
                      </div>
                      
                      {isExpanded && (
                        <div className="session-details">
                          {item.entries.map(entry => (
                            <div key={entry.id} className="entry-card sub-entry">
                              <div className="entry-main">
                                <div className="entry-left">
                                  <div className="entry-time-range">
                                    {formatTime(entry.startTime)}
                                    {entry.endTime && ` - ${formatTime(entry.endTime)}`}
                                  </div>
                                </div>
                                <div className="entry-right">
                                  <div className="entry-duration">
                                    {entry.duration ? formatDuration(entry.duration) : '⏱️ רץ'}
                                  </div>
                                  <button
                                    onClick={() => handleDelete(entry.id)}
                                    className="delete-btn small"
                                  >
                                    🗑️
                                  </button>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                } else {
                  // Standalone entry
                  const isActive = item.id === activeTimerId;
                  
                  return (
                    <div key={item.id} className={`entry-card ${isActive ? 'active-entry' : ''}`}>
                      <div className="entry-main">
                        <div className="entry-left">
                          <div className="entry-description">
                            {isActive && <span className="running-badge">🔴 רץ</span>}
                            {item.description || 'ללא תיאור'}
                          </div>
                          <div className="entry-meta">
                            {item.project && (
                              <span className="entry-badge project" style={{ borderColor: item.project.color }}>
                                📁 {item.project.name}
                              </span>
                            )}
                            {item.client && (
                              <span className="entry-badge client" style={{ borderColor: item.client.color }}>
                                👤 {item.client.name}
                              </span>
                            )}
                            {item.tags && JSON.parse(item.tags).map((tag, idx) => (
                              <span key={idx} className="entry-badge tag">
                                🏷️ {tag}
                              </span>
                            ))}
                          </div>
                        </div>
                        <div className="entry-right">
                          <div className="entry-duration">
                            {item.duration ? formatDuration(item.duration) : '⏱️ רץ'}
                          </div>
                          <div className="entry-time">
                            {formatDate(item.startTime)} • {formatTime(item.startTime)}
                            {item.endTime && ` - ${formatTime(item.endTime)}`}
                          </div>
                          <button
                            onClick={() => handleContinue(item)}
                            className="continue-btn"
                            title="המשך טיימר"
                            disabled={activeTimerId !== null && !isActive}
                          >
                            ▶️
                          </button>
                          <button
                            onClick={() => handleDelete(item.id)}
                            className="delete-btn"
                          >
                            🗑️
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                }
              })
            )}
          </div>
        </div>

        {stats && stats.byProject.length > 0 && (
          <div className="projects-stats-section">
            <h3>סטטיסטיקות לפי פרויקט</h3>
            <div className="projects-stats-grid">
              {stats.byProject.map((item) => (
                <div key={item.project.id} className="project-stat-card">
                  <div className="project-header">
                    <div
                      className="project-color"
                      style={{ backgroundColor: item.project.color }}
                    ></div>
                    <div className="project-name">{item.project.name}</div>
                  </div>
                  <div className="project-stats">
                    <div className="project-stat">
                      <span className="stat-label">זמן:</span>
                      <span className="stat-value">{formatDuration(item.duration)}</span>
                    </div>
                    <div className="project-stat">
                      <span className="stat-label">רשומות:</span>
                      <span className="stat-value">{item.count}</span>
                    </div>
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

export default TimeTracker;