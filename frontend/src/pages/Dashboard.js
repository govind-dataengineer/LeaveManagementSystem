import React, { useState, useEffect } from 'react';
import { Line, Bar, Pie } from 'react-chartjs-2';
import { dashboardService } from '../services/api';
import '../styles/Dashboard.css';

// Import required Chart.js components
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, BarElement, ArcElement, Tooltip, Legend } from 'chart.js';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, ArcElement, Tooltip, Legend);

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [onLeaveToday, setOnLeaveToday] = useState([]);
  const [recentApps, setRecentApps] = useState([]);
  const [chartsData, setChartsData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboard();
  }, []);

  const loadDashboard = async () => {
    try {
      console.log('Loading dashboard data...');
      const [statsRes, onLeavRes, recentRes, chartsRes] = await Promise.all([
        dashboardService.getStats(),
        dashboardService.getOnLeaveToday(),
        dashboardService.getRecentApplications(),
        dashboardService.getChartsData()
      ]);

      console.log('Dashboard data loaded:', { statsRes, onLeavRes, recentRes, chartsRes });
      setStats(statsRes.data);
      setOnLeaveToday(onLeavRes.data);
      setRecentApps(recentRes.data);
      setChartsData(chartsRes.data);
      setLoading(false);
    } catch (error) {
      console.error('Failed to load dashboard:', error);
      setLoading(false);
    }
  };

  if (loading) return <div className="loading">Loading dashboard...</div>;

  if (!stats) return <div className="error">Failed to load dashboard data</div>;

  return (
    <div className="dashboard">
      <h1>Dashboard</h1>

      {/* Stats Cards */}
      <div className="stats-grid">
        <div className="stat-card">
          <h3>Total Employees</h3>
          <div className="stat-value">{stats?.total_employees || 0}</div>
        </div>
        <div className="stat-card">
          <h3>Pending Approvals</h3>
          <div className="stat-value">{stats?.pending_approvals || 0}</div>
        </div>
        <div className="stat-card">
          <h3>On Leave Today</h3>
          <div className="stat-value">{stats?.on_leave_today || 0}</div>
        </div>
      </div>

      {/* Employees on Leave */}
      <div className="section">
        <h2>Employees On Leave Today</h2>
        <table className="data-table">
          <thead>
            <tr>
              <th>Employee Code</th>
              <th>Name</th>
              <th>Leave Type</th>
            </tr>
          </thead>
          <tbody>
            {onLeaveToday.map(emp => (
              <tr key={emp.id}>
                <td>{emp.employee_code}</td>
                <td>{emp.name}</td>
                <td>{emp.leave_type}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Charts */}
      <div className="charts-grid">
        {chartsData?.leave_usage && (
          <div className="chart-container">
            <h3>Leave Type Usage</h3>
            <Bar
              data={{
                labels: chartsData.leave_usage.map(l => l.code),
                datasets: [{
                  label: 'Applications',
                  data: chartsData.leave_usage.map(l => l.applications),
                  backgroundColor: '#4A90E2'
                }]
              }}
            />
          </div>
        )}

        {chartsData?.department_leave && (
          <div className="chart-container">
            <h3>Leave by Department</h3>
            <Bar
              data={{
                labels: chartsData.department_leave.map(d => d.department || 'Unknown'),
                datasets: [{
                  label: 'Leave Days',
                  data: chartsData.department_leave.map(d => d.total_leave_days || 0),
                  backgroundColor: '#10B981'
                }]
              }}
            />
          </div>
        )}
      </div>

      {/* Recent Applications */}
      <div className="section">
        <h2>Recent Leave Applications</h2>
        <table className="data-table">
          <thead>
            <tr>
              <th>Employee</th>
              <th>Leave Type</th>
              <th>From Date</th>
              <th>To Date</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {recentApps.map(app => (
              <tr key={app.id}>
                <td>{app.name}</td>
                <td>{app.leave_type}</td>
                <td>{app.from_date}</td>
                <td>{app.to_date}</td>
                <td><span className={`status-${app.status}`}>{app.status}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
