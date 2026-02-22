import React, { useState, useEffect } from 'react';
import { reportService } from '../services/api';
import '../styles/Reports.css';

export default function Reports() {
  const [reportType, setReportType] = useState('leave-balance');
  const [reportData, setReportData] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadReport();
  }, [reportType]);

  const loadReport = async () => {
    setLoading(true);
    try {
      let response;
      switch (reportType) {
        case 'leave-balance':
          response = await reportService.getLeaveBalance();
          break;
        case 'utilization':
          response = await reportService.getUtilization();
          break;
        case 'department':
          response = await reportService.getDepartmentWise();
          break;
        case 'year-end':
          response = await reportService.getYearEndSummary();
          break;
        default:
          response = { data: [] };
      }
      setReportData(response.data);
    } catch (error) {
      console.error('Failed to load report:', error);
    }
    setLoading(false);
  };

  const handleExport = async (format) => {
    try {
      await reportService.export({ report_type: reportType, format });
      alert('Report exported successfully');
    } catch (error) {
      alert(error.response?.data?.error || 'Export failed');
    }
  };

  return (
    <div className="reports-container">
      <h1>Leave Reports</h1>

      <div className="report-selector">
        <select value={reportType} onChange={(e) => setReportType(e.target.value)} className="filter-select">
          <option value="leave-balance">Leave Balance Report</option>
          <option value="utilization">Leave Utilization Report</option>
          <option value="department">Department-wise Report</option>
          <option value="year-end">Year-end Summary</option>
        </select>

        <div className="export-buttons">
          <button onClick={() => handleExport('pdf')} className="btn-secondary">Export PDF</button>
          <button onClick={() => handleExport('excel')} className="btn-secondary">Export Excel</button>
        </div>
      </div>

      {loading ? (
        <div className="loading">Loading report...</div>
      ) : (
        <table className="report-table">
          <thead>
            <tr>
              {reportData.length > 0 && Object.keys(reportData[0]).map(key => (
                <th key={key}>{key.replace(/_/g, ' ').toUpperCase()}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {reportData.map((row, idx) => (
              <tr key={idx}>
                {Object.values(row).map((val, i) => (
                  <td key={i}>{val || '-'}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
