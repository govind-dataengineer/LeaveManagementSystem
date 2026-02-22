import React, { useState, useEffect } from 'react';
import { holidayService, settingsService } from '../services/api';
import '../styles/Holidays.css';

export default function Holidays() {
  const [year, setYear] = useState(new Date().getFullYear());
  const [holidays, setHolidays] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    holiday_date: '',
    holiday_name: '',
    holiday_type: 'GH'
  });
  const [uploadFile, setUploadFile] = useState(null);
  const [message, setMessage] = useState('');

  useEffect(() => {
    loadHolidays();
  }, [year]);

  const loadHolidays = async () => {
    try {
      setLoading(true);
      const response = await holidayService.getAll({ year });
      setHolidays(response.data || []);
    } catch (error) {
      console.error('Failed to load holidays:', error);
      setMessage('Failed to load holidays');
    } finally {
      setLoading(false);
    }
  };

  const handleAddHoliday = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      await holidayService.create({
        ...formData,
        year
      });
      setFormData({ holiday_date: '', holiday_name: '', holiday_type: 'GH' });
      setShowForm(false);
      setMessage('Holiday added successfully');
      loadHolidays();
      setTimeout(() => setMessage(''), 3000);
    } catch (error) {
      console.error('Failed to add holiday:', error);
      setMessage('Failed to add holiday');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteHoliday = async (id) => {
    if (!window.confirm('Are you sure you want to delete this holiday?')) return;
    
    try {
      setLoading(true);
      await holidayService.delete(id);
      setMessage('Holiday deleted successfully');
      loadHolidays();
      setTimeout(() => setMessage(''), 3000);
    } catch (error) {
      console.error('Failed to delete holiday:', error);
      setMessage('Failed to delete holiday');
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        setLoading(true);
        const text = event.target.result;
        const lines = text.split('\n').filter(line => line.trim());
        
        const holidaysToAdd = lines.map(line => {
          const [date, name, type] = line.split(',').map(s => s.trim());
          return { holiday_date: date, holiday_name: name, holiday_type: type || 'GH', year };
        });

        for (const holiday of holidaysToAdd) {
          await holidayService.create(holiday);
        }

        setMessage(`Successfully uploaded ${holidaysToAdd.length} holidays`);
        loadHolidays();
        setUploadFile(null);
        setTimeout(() => setMessage(''), 3000);
      } catch (error) {
        console.error('Failed to upload holidays:', error);
        setMessage('Failed to upload holidays. Check file format.');
      } finally {
        setLoading(false);
      }
    };
    reader.readAsText(file);
  };

  const gazettedHolidays = holidays.filter(h => h.holiday_type === 'GH');
  const restrictedHolidays = holidays.filter(h => h.holiday_type === 'RH');

  return (
    <div className="holidays-container">
      <div className="holidays-header">
        <h1>Holiday Management</h1>
        <div className="header-controls">
          <div className="year-select">
            <label>Year:</label>
            <select value={year} onChange={(e) => setYear(parseInt(e.target.value))}>
              {[2025, 2026, 2027, 2028].map(y => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
          </div>
          <button onClick={() => setShowForm(!showForm)} className="btn-primary">
            {showForm ? 'Cancel' : 'Add Holiday'}
          </button>
        </div>
      </div>

      {message && <div className="message">{message}</div>}

      {/* Add Holiday Form */}
      {showForm && (
        <div className="form-container">
          <form onSubmit={handleAddHoliday}>
            <div className="form-group">
              <label>Holiday Date</label>
              <input
                type="date"
                value={formData.holiday_date}
                onChange={(e) => setFormData({ ...formData, holiday_date: e.target.value })}
                required
              />
            </div>
            <div className="form-group">
              <label>Holiday Name</label>
              <input
                type="text"
                value={formData.holiday_name}
                onChange={(e) => setFormData({ ...formData, holiday_name: e.target.value })}
                required
              />
            </div>
            <div className="form-group">
              <label>Holiday Type</label>
              <select
                value={formData.holiday_type}
                onChange={(e) => setFormData({ ...formData, holiday_type: e.target.value })}
              >
                <option value="GH">Gazetted Holiday (GH)</option>
                <option value="RH">Restricted Holiday (RH)</option>
              </select>
            </div>
            <button type="submit" className="btn-success" disabled={loading}>
              {loading ? 'Adding...' : 'Add Holiday'}
            </button>
          </form>
        </div>
      )}

      {/* Bulk Upload */}
      <div className="upload-container">
        <h3>Bulk Upload Holidays (CSV)</h3>
        <p className="hint">Format: date,name,type (one per line). Example: 2026-10-02,Gandhi Jayanti,GH</p>
        <input
          type="file"
          accept=".csv,.txt"
          onChange={handleFileUpload}
          disabled={loading}
        />
      </div>

      {/* Gazetted Holidays */}
      <div className="holidays-section">
        <h2>Gazetted Holidays ({gazettedHolidays.length})</h2>
        {loading ? (
          <div className="loading">Loading...</div>
        ) : gazettedHolidays.length > 0 ? (
          <table className="holidays-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Name</th>
                <th>Type</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {gazettedHolidays.map(h => (
                <tr key={h.id}>
                  <td>{new Date(h.holiday_date).toLocaleDateString()}</td>
                  <td>{h.holiday_name}</td>
                  <td><span className="badge badge-gh">GH</span></td>
                  <td>
                    <button
                      className="btn-delete"
                      onClick={() => handleDeleteHoliday(h.id)}
                      disabled={loading}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="no-data">No gazetted holidays found</p>
        )}
      </div>

      {/* Restricted Holidays */}
      <div className="holidays-section">
        <h2>Restricted Holidays ({restrictedHolidays.length})</h2>
        {restrictedHolidays.length > 0 ? (
          <table className="holidays-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Name</th>
                <th>Type</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {restrictedHolidays.map(h => (
                <tr key={h.id}>
                  <td>{new Date(h.holiday_date).toLocaleDateString()}</td>
                  <td>{h.holiday_name}</td>
                  <td><span className="badge badge-rh">RH</span></td>
                  <td>
                    <button
                      className="btn-delete"
                      onClick={() => handleDeleteHoliday(h.id)}
                      disabled={loading}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="no-data">No restricted holidays found</p>
        )}
      </div>
    </div>
  );
}
