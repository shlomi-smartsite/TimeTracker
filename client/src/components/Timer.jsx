import { useState, useEffect } from 'react';
import { timeEntriesAPI, projectsAPI } from '../services/api';
import './Timer.css';

function Timer() {
  const [isRunning, setIsRunning] = useState(false);
  const [activeEntry, setActiveEntry] = useState(null);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [description, setDescription] = useState('');
  const [selectedProject, setSelectedProject] = useState('');
  const [tags, setTags] = useState('');
  const [projects, setProjects] = useState([]);

  useEffect(() => {
    loadData();
    checkActiveTimer();

    // Listen for timer updates from other components
    const handleTimerUpdate = () => {
      checkActiveTimer();
    };

    window.addEventListener('timeEntryUpdated', handleTimerUpdate);
    return () => window.removeEventListener('timeEntryUpdated', handleTimerUpdate);
  }, []);

  useEffect(() => {
    let interval;
    if (isRunning && activeEntry) {
      interval = setInterval(() => {
        const elapsed = Math.floor((Date.now() - new Date(activeEntry.startTime)) / 1000);
        setElapsedTime(elapsed);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isRunning, activeEntry]);

  const loadData = async () => {
    try {
      const projectsRes = await projectsAPI.getAll();
      setProjects(projectsRes.data);
    } catch (error) {
      console.error('Error loading data:', error);
    }
  };

  const checkActiveTimer = async () => {
    try {
      const response = await timeEntriesAPI.getActive();
      if (response.data) {
        setActiveEntry(response.data);
        setIsRunning(true);
        setDescription(response.data.description || '');
        setSelectedProject(response.data.projectId || '');
        if (response.data.tags) {
          const parsedTags = JSON.parse(response.data.tags);
          setTags(parsedTags.join(', '));
        }
      }
    } catch (error) {
      console.error('Error checking active timer:', error);
    }
  };

  const handleStart = async () => {
    try {
      const tagsArray = tags.split(',').map(t => t.trim()).filter(t => t);
      const response = await timeEntriesAPI.start({
        description: description || null,
        projectId: selectedProject ? parseInt(selectedProject) : null,
        tags: tagsArray.length > 0 ? tagsArray : null
      });
      setActiveEntry(response.data);
      setIsRunning(true);
      setElapsedTime(0);
    } catch (error) {
      alert(error.response?.data?.error || 'שגיאה בהפעלת הטיימר');
    }
  };

  const handleStop = async () => {
    try {
      await timeEntriesAPI.stop(activeEntry.id);
      setIsRunning(false);
      setActiveEntry(null);
      setElapsedTime(0);
      setDescription('');
      setSelectedProject('');
      setTags('');
      // Trigger refresh of time entries list
      window.dispatchEvent(new Event('timeEntryUpdated'));
    } catch (error) {
      alert(error.response?.data?.error || 'שגיאה בעצירת הטיימר');
    }
  };

  const formatTime = (seconds) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  return (
    <div className="timer-card">
      <div className="timer-display">
        <div className="time-text">{formatTime(elapsedTime)}</div>
        <div className={`status-indicator ${isRunning ? 'running' : ''}`}>
          {isRunning ? '⏱️ רץ' : '⏸️ מושהה'}
        </div>
      </div>

      {isRunning && activeEntry && (
        <div className="active-timer-info">
          <div className="active-label">🔴 טיימר פעיל:</div>
          <div className="active-details">
            <strong>{activeEntry.description || 'ללא תיאור'}</strong>
            {activeEntry.project && (
              <span className="active-project">
                📁 {activeEntry.project.name}
              </span>
            )}
          </div>
        </div>
      )}

      <div className="timer-form">
        <div className="form-row">
          <input
            type="text"
            placeholder="מה אתה עובד עליו?"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            disabled={isRunning}
            className="description-input"
          />
        </div>

        <div className="form-row">
          <select
            value={selectedProject}
            onChange={(e) => setSelectedProject(e.target.value)}
            disabled={isRunning}
            className="select-input"
          >
            <option value="">בחר פרויקט</option>
            {projects.map(project => (
              <option key={project.id} value={project.id}>
                {project.name}
              </option>
            ))}
          </select>
        </div>

        <div className="form-row">
          <input
            type="text"
            placeholder="תגיות (מופרדות בפסיקים)"
            value={tags}
            onChange={(e) => setTags(e.target.value)}
            disabled={isRunning}
            className="tags-input"
          />
        </div>

        <button
          onClick={isRunning ? handleStop : handleStart}
          className={`timer-button ${isRunning ? 'stop' : 'start'}`}
        >
          {isRunning ? '⏹️ עצור' : '▶️ התחל'}
        </button>
      </div>
    </div>
  );
}

export default Timer;
