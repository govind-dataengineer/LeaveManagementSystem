import React, { useState, useEffect } from 'react';
import { leaveService, employeeService } from '../services/api';
import '../styles/LeaveApplications.css';

export default function LeaveApplications() {
  const [applications, setApplications] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('pending');
  const [showApplyModal, setShowApplyModal] = useState(false);
  const [selectedApp, setSelectedApp] = useState(null);
  const [approvalReason, setApprovalReason] = useState('');
  const [formData, setFormData] = useState({
    employee_id: '',
    leave_type_id: '',
    from_date: '',
    to_date: '',
    reason: ''
  });

  useEffect(() => {
    loadData();
  }, [statusFilter]);

  const loadData = async () => {
    try {
      const [appsRes, empsRes] = await Promise.all([
        leaveService.getApplications({ status: statusFilter === 'all' ? null : statusFilter }),
        employeeService.getAll({})
      ]);
      setApplications(appsRes.data);
      setEmployees(empsRes.data);
      setLoading(false);
    } catch (error) {
      console.error('Failed to load data:', error);
      setLoading(false);
    }
  };

  const handleApply = async (e) => {
    e.preventDefault();
    try {
      await leaveService.apply(formData);
      setShowApplyModal(false);
      setFormData({ employee_id: '', leave_type_id: '', from_date: '', to_date: '', reason: '' });
      loadData();
    } catch (error) {
      alert(error.response?.data?.error || 'Failed to apply leave');
    }
  };

  const handleApprove = async (appId, status) => {
    try {
      await leaveService.approve(appId, status, approvalReason);
      setSelectedApp(null);
      setApprovalReason('');
      loadData();
    } catch (error) {
      alert(error.response?.data?.error || 'Failed to process leave');
    }
  };

  if (loading) return <div className="loading">Loading leave applications...</div>;

  return (
    <div className="leave-applications-container">
      <div className="header">
        <h1>Leave Applications</h1>
        <button onClick={() => setShowApplyModal(true)} className="btn-primary">Apply Leave</button>
      </div>

      <div className="filters">
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="filter-select">
          <option value="all">All Status</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
        </select>
      </div>

      <table className="applications-table">
        <thead>
          <tr>
            <th>Employee</th>
            <th>Leave Type</th>
            <th>From Date</th>
            <th>To Date</th>
            <th>Days</th>
            <th>Status</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {applications.map(app => (
            <tr key={app.id}>
              <td>{app.employee_name}</td>
              <td>{app.leave_type_code}</td>
              <td>{app.from_date}</td>
              <td>{app.to_date}</td>
              <td>{app.working_days_count}</td>
              <td><span className={`status-${app.status}`}>{app.status}</span></td>
              <td>
                {app.status === 'pending' && (
                  <button onClick={() => setSelectedApp(app)} className="btn-small">Action</button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {showApplyModal && (
        <div className="modal">
          <div className="modal-content">
            <h2>Apply for Leave</h2>
            <form onSubmit={handleApply}>
              <div className="form-group">
                <label>Employee</label>
                <select
                  value={formData.employee_id}
                  onChange={(e) => setFormData({...formData, employee_id: e.target.value})}
                  required
                >
                  <option value="">Select Employee</option>
                  {employees.map(emp => (
                    <option key={emp.id} value={emp.id}>{emp.name}</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label>Leave Type</label>
                <select
                  value={formData.leave_type_id}
                  onChange={(e) => setFormData({...formData, leave_type_id: e.target.value})}
                  required
                >
                  <option value="">Select Leave Type</option>
                  <option value="1">Earned Leave (EL)</option>
                  <option value="2">Casual Leave (CL)</option>
                  <option value="3">Half Pay Leave (HPL)</option>
                </select>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>From Date</label>
                  <input
                    type="date"
                    value={formData.from_date}
                    onChange={(e) => setFormData({...formData, from_date: e.target.value})}
                    required
                  />
                </div>
                <div className="form-group">
                  <label>To Date</label>
                  <input
                    type="date"
                    value={formData.to_date}
                    onChange={(e) => setFormData({...formData, to_date: e.target.value})}
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Reason</label>
                <textarea
                  value={formData.reason}
                  onChange={(e) => setFormData({...formData, reason: e.target.value})}
                />
              </div>

              <div className="form-actions">
                <button type="submit" className="btn-primary">Apply</button>
                <button type="button" className="btn-secondary" onClick={() => setShowApplyModal(false)}>Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {selectedApp && (
        <div className="modal">
          <div className="modal-content">
            <h2>Approve/Reject Application</h2>
            <p><strong>Employee:</strong> {selectedApp.employee_name}</p>
            <p><strong>From:</strong> {selectedApp.from_date} <strong>To:</strong> {selectedApp.to_date}</p>
            <p><strong>Days:</strong> {selectedApp.working_days_count}</p>
            
            <div className="form-group">
              <label>Reason (Optional)</label>
              <textarea
                value={approvalReason}
                onChange={(e) => setApprovalReason(e.target.value)}
              />
            </div>

            <div className="form-actions">
              <button onClick={() => handleApprove(selectedApp.id, 'approved')} className="btn-success">Approve</button>
              <button onClick={() => handleApprove(selectedApp.id, 'rejected')} className="btn-danger">Reject</button>
              <button onClick={() => setSelectedApp(null)} className="btn-secondary">Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
