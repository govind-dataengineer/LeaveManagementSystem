import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, Link, useNavigate } from 'react-router-dom';
import { authService } from './services/api';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Employees from './pages/Employees';
import LeaveApplications from './pages/LeaveApplications';
import Reports from './pages/Reports';
import YearEnd from './pages/YearEnd';
import Holidays from './pages/Holidays';
import Backup from './pages/Backup';
import './styles/App.css';

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    verifyAuth();
  }, []);

  const verifyAuth = async () => {
    const token = localStorage.getItem('token');
    const storedUser = localStorage.getItem('user');

    if (token && storedUser) {
      try {
        await authService.verify();
        setUser(JSON.parse(storedUser));
        setIsAuthenticated(true);
      } catch (error) {
        console.error('Auth verification failed:', error);
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        setIsAuthenticated(false);
      }
    }
    setLoading(false);
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setIsAuthenticated(false);
    setUser(null);
  };

  if (loading) return <div className="loading-spinner">Loading...</div>;

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        
        {isAuthenticated ? (
          <Route path="/*" element={<MainApp user={user} onLogout={handleLogout} />} />
        ) : (
          <Route path="*" element={<Navigate to="/login" />} />
        )}
      </Routes>
    </BrowserRouter>
  );
}

function MainApp({ user, onLogout }) {
  const navigate = useNavigate();

  return (
    <div className="app-container">
      <nav className="navbar">
        <div className="navbar-brand">
          <h1>Leave Management System</h1>
        </div>
        <div className="navbar-menu">
          <Link to="/dashboard" className="nav-link">Dashboard</Link>
          {user?.role === 'admin' && (
            <>
              <Link to="/employees" className="nav-link">Employees</Link>
              <Link to="/leave" className="nav-link">Leave</Link>
              <Link to="/reports" className="nav-link">Reports</Link>
              <Link to="/year-end" className="nav-link">Year End</Link>
              <Link to="/holidays" className="nav-link">Holidays</Link>
              <Link to="/backup" className="nav-link">Backup</Link>
            </>
          )}
          {user?.role === 'manager' && (
            <>
              <Link to="/employees" className="nav-link">Employees</Link>
              <Link to="/leave" className="nav-link">Leave</Link>
              <Link to="/reports" className="nav-link">Reports</Link>
            </>
          )}
          {user?.role === 'employee' && (
            <Link to="/leave" className="nav-link">My Leave</Link>
          )}
        </div>
        <div className="navbar-user">
          <span>{user?.username}</span>
          <button onClick={onLogout} className="btn-logout">Logout</button>
        </div>
      </nav>

      <div className="page-content">
        <Routes>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/employees" element={<Employees />} />
          <Route path="/leave" element={<LeaveApplications />} />
          <Route path="/reports" element={<Reports />} />
          <Route path="/year-end" element={<YearEnd />} />
          <Route path="/holidays" element={<Holidays />} />
          <Route path="/backup" element={<Backup />} />
          <Route path="/" element={<Navigate to="/dashboard" />} />
        </Routes>
      </div>
    </div>
  );
}

export default App;
