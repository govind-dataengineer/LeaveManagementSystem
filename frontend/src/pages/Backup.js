import React, { useState, useEffect } from 'react';
import { settingsService } from '../services/api';
import '../styles/Backup.css';

export default function Backup() {
  const [backups, setBackups] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    loadBackups();
  }, []);

  const loadBackups = async () => {
    try {
      setLoading(true);
      // Get backup info from local storage or API
      const backupList = JSON.parse(localStorage.getItem('backups') || '[]');
      setBackups(backupList);
    } catch (error) {
      console.error('Failed to load backups:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateBackup = async () => {
    try {
      setLoading(true);
      setMessage('Creating backup...');

      // Call backend to create backup
      const response = await settingsService.backup();
      
      if (response.data && response.data.backup_data) {
        // Create backup object
        const backup = {
          id: Date.now(),
          timestamp: new Date().toISOString(),
          size: new Blob([JSON.stringify(response.data.backup_data)]).size,
          data: response.data.backup_data
        };

        // Save to local storage
        const existingBackups = JSON.parse(localStorage.getItem('backups') || '[]');
        const updatedBackups = [backup, ...existingBackups].slice(0, 10); // Keep last 10
        localStorage.setItem('backups', JSON.stringify(updatedBackups));

        setBackups(updatedBackups);
        setMessage('Backup created successfully!');
      }
      
      setTimeout(() => setMessage(''), 3000);
    } catch (error) {
      console.error('Failed to create backup:', error);
      setMessage('Failed to create backup');
      setTimeout(() => setMessage(''), 3000);
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadBackup = (backup) => {
    try {
      const dataStr = JSON.stringify(backup.data, null, 2);
      const dataBlob = new Blob([dataStr], { type: 'application/json' });
      const url = URL.createObjectURL(dataBlob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `leave_backup_${new Date(backup.timestamp).toISOString().split('T')[0]}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      setMessage('Backup downloaded successfully!');
      setTimeout(() => setMessage(''), 3000);
    } catch (error) {
      console.error('Failed to download backup:', error);
      setMessage('Failed to download backup');
    }
  };

  const handleDeleteBackup = (id) => {
    if (!window.confirm('Are you sure you want to delete this backup?')) return;

    const updatedBackups = backups.filter(b => b.id !== id);
    localStorage.setItem('backups', JSON.stringify(updatedBackups));
    setBackups(updatedBackups);
    setMessage('Backup deleted successfully!');
    setTimeout(() => setMessage(''), 3000);
  };

  const formatBytes = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
  };

  return (
    <div className="backup-container">
      <div className="backup-header">
        <h1>Leave Management Backup</h1>
        <p className="subtitle">Create and manage backups of your leave data</p>
      </div>

      {message && <div className="message">{message}</div>}

      <div className="backup-controls">
        <button 
          onClick={handleCreateBackup} 
          className="btn-primary" 
          disabled={loading}
        >
          {loading ? 'Creating Backup...' : '🔄 Create Backup Now'}
        </button>
      </div>

      <div className="backup-info">
        <div className="info-card">
          <h3>📊 Total Backups</h3>
          <p className="info-value">{backups.length}</p>
        </div>
        <div className="info-card">
          <h3>💾 Total Size</h3>
          <p className="info-value">
            {formatBytes(backups.reduce((sum, b) => sum + (b.size || 0), 0))}
          </p>
        </div>
        <div className="info-card">
          <h3>⏱️ Last Backup</h3>
          <p className="info-value">
            {backups.length > 0 
              ? new Date(backups[0].timestamp).toLocaleDateString() 
              : 'Never'}
          </p>
        </div>
      </div>

      <div className="backup-list">
        <h2>Backup History</h2>
        {loading ? (
          <div className="loading">Loading backups...</div>
        ) : backups.length > 0 ? (
          <table className="backups-table">
            <thead>
              <tr>
                <th>Date & Time</th>
                <th>Size</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {backups.map(backup => (
                <tr key={backup.id}>
                  <td>
                    <strong>{new Date(backup.timestamp).toLocaleString()}</strong>
                  </td>
                  <td>{formatBytes(backup.size || 0)}</td>
                  <td className="actions">
                    <button
                      className="btn-download"
                      onClick={() => handleDownloadBackup(backup)}
                      title="Download backup"
                    >
                      ⬇️ Download
                    </button>
                    <button
                      className="btn-delete"
                      onClick={() => handleDeleteBackup(backup.id)}
                      title="Delete backup"
                    >
                      🗑️ Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className="no-backups">
            <p>No backups created yet</p>
            <p className="hint">Click "Create Backup Now" to create your first backup</p>
          </div>
        )}
      </div>

      <div className="backup-guidelines">
        <h3>📋 Backup Guidelines</h3>
        <ul>
          <li>✅ Create backups regularly (at least weekly)</li>
          <li>✅ Keep multiple backup copies in different locations</li>
          <li>✅ Test backup restoration regularly</li>
          <li>✅ Store backups securely with restricted access</li>
          <li>✅ Keep up to 10 most recent backups automatically</li>
        </ul>
      </div>
    </div>
  );
}
