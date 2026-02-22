import React, { useState, useEffect } from 'react';
import { yearEndService } from '../services/api';
import '../styles/YearEnd.css';

export default function YearEnd() {
  const [preview, setPreview] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showPreview, setShowPreview] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [previewRes, historyRes] = await Promise.all([
        yearEndService.preview(),
        yearEndService.getHistory()
      ]);
      setPreview(previewRes.data);
      setHistory(historyRes.data);
    } catch (error) {
      console.error('Failed to load year-end data:', error);
    }
    setLoading(false);
  };

  const handleProcess = async () => {
    if (window.confirm('Are you sure you want to process year-end? This cannot be undone.')) {
      try {
        await yearEndService.process();
        alert('Year-end processing completed successfully');
        loadData();
      } catch (error) {
        alert(error.response?.data?.error || 'Year-end processing failed');
      }
    }
  };

  if (loading) return <div className="loading">Loading year-end data...</div>;

  return (
    <div className="year-end-container">
      <h1>Year-End Processing</h1>

      <div className="year-end-actions">
        <button onClick={() => setShowPreview(!showPreview)} className="btn-primary">
          {showPreview ? 'Hide Preview' : 'Show Preview'}
        </button>
        <button onClick={handleProcess} className="btn-danger">Process Year-End</button>
      </div>

      {showPreview && preview && (
        <div className="preview-section">
          <h2>Year-End Preview (Current Year: {preview.current_year})</h2>
          <table className="preview-table">
            <thead>
              <tr>
                <th>Employee</th>
                <th>Leave Type</th>
                <th>Current Balance</th>
                <th>Carry Forward Limit</th>
                <th>Eligible to Carry Forward</th>
                <th>New Entitlement</th>
              </tr>
            </thead>
            <tbody>
              {preview.preview.map((row, idx) => (
                <tr key={idx}>
                  <td>{row.name}</td>
                  <td>{row.leave_type}</td>
                  <td>{row.current_balance}</td>
                  <td>{row.carry_forward_limit}</td>
                  <td>{row.carry_forward_amount}</td>
                  <td>{row.new_entitlement}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <h2>Processing History</h2>
      <table className="history-table">
        <thead>
          <tr>
            <th>Year</th>
            <th>Processed Date</th>
            <th>Status</th>
            <th>Summary</th>
          </tr>
        </thead>
        <tbody>
          {history.map(h => (
            <tr key={h.id}>
              <td>{h.year}</td>
              <td>{h.processed_date}</td>
              <td>{h.status}</td>
              <td>{h.summary}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
