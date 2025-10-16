import React, { useState, useEffect, useCallback } from 'react';
import { Navbar, Nav, Container, Form, Button, Alert, Card, Row, Col, Badge, Table } from 'react-bootstrap';
import api from '../services/api';
import ReportForm from './ReportForm';
import RatingForm from './RatingForm';
import ReportList from './ReportList';
import CourseManager from './CourseManager';
import ClassManager from './ClassManager';

const Dashboard = ({ user, setUser }) => {
  const safeUser = user || { 
    id: '', 
    username: 'Unknown User', 
    role: '', 
    stream: '' 
  };

  const [reports, setReports] = useState([]);
  const [search, setSearch] = useState('');
  const [message, setMessage] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('reports');

  const fetchReports = useCallback(async () => {
    try {
      setIsLoading(true);
      const res = await api.get('/reports/view');
      setReports(res.data);
    } catch (error) {
      console.error('Failed to fetch reports:', error);
      setMessage('Failed to load reports');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (safeUser.id) {
      fetchReports();
    }
  }, [safeUser.id, fetchReports]);

  const getWelcomeMessage = () => {
    const hour = new Date().getHours();
    let greeting = 'Good evening';
    if (hour < 12) greeting = 'Good morning';
    else if (hour < 18) greeting = 'Good afternoon';

    return `${greeting}, ${safeUser.username}!`;
  };

  const getRoleDisplay = (role) => {
    const roles = {
      'student': 'Student',
      'lecturer': 'Lecturer', 
      'prl': 'PRL',
      'pl': 'Program Leader',
      'fmg': 'Faculty Management'
    };
    return roles[role] || role;
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'No date';
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString();
    } catch (error) {
      return 'Invalid date';
    }
  };

  const getReportStats = () => {
    const total = reports.length;
    const pending = reports.filter(r => r.status === 'pending' || !r.status).length;
    const completed = reports.filter(r => r.status === 'completed' || r.status === 'reviewed').length;
    const thisWeek = reports.filter(r => {
      const reportDate = new Date(r.createdAt || r.date);
      const oneWeekAgo = new Date();
      oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
      return reportDate >= oneWeekAgo;
    }).length;
    
    return { total, pending, completed, thisWeek };
  };

  const stats = getReportStats();

  const getReportsByStatus = () => {
    const statusCounts = {};
    reports.forEach(report => {
      const status = report.status || 'pending';
      statusCounts[status] = (statusCounts[status] || 0) + 1;
    });
    return statusCounts;
  };

  const statusCounts = getReportsByStatus();

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
    window.location.href = '/login';
  };

  return (
    <div className={`dashboard-container role-${safeUser.role}`}>
      <Navbar bg="dark" variant="dark" expand="lg" className="glass-card">
        <Container>
          <Navbar.Brand className="fw-bold">
            LUCT Academic Portal
          </Navbar.Brand>
          <Nav className="ms-auto">
            <Nav.Link onClick={handleLogout} className="text-white">
              Logout
            </Nav.Link>
          </Nav>
        </Container>
      </Navbar>
      
      <Container className="mt-4">
        {/* Welcome Banner */}
        <div className="welcome-banner glass-card">
          <Row className="align-items-center">
            <Col md={8}>
              <h2 className="fw-bold mb-2">{getWelcomeMessage()}</h2>
              <p className="mb-0">
                Welcome to the LUCT Academic Management System. 
                You are logged in as <span className="role-badge badge-glass">{getRoleDisplay(safeUser.role)}</span>
                {safeUser.stream && <span className="role-badge badge-glass ms-2">Stream: {safeUser.stream}</span>}
              </p>
            </Col>
            <Col md={4} className="text-end">
              <div className="profile-avatar">
                {safeUser.username?.charAt(0).toUpperCase()}
              </div>
            </Col>
          </Row>
        </div>

        {/* Search Bar */}
        <Card className="glass-card mb-4">
          <Card.Body>
            <Row>
              <Col md={8}>
                <Form.Control
                  placeholder="Search reports by week, status, or description..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  className="form-control-glass border-0"
                />
              </Col>
              <Col md={4} className="text-end">
                <Button className="btn-gradient me-2">Search</Button>
                <Button variant="outline-secondary" onClick={() => {
                  if (safeUser.id) {
                    fetchReports();
                    setMessage('Data refreshed successfully');
                  }
                }}>Refresh</Button>
              </Col>
            </Row>
          </Card.Body>
        </Card>

        {message && (
          <Alert variant={message.includes('success') ? 'success' : 'danger'} dismissible onClose={() => setMessage('')}
                 className="alert-glass border-0">
            {message}
          </Alert>
        )}

        {/* Tab System */}
        <div className="mb-4">
          <Nav variant="tabs" className="nav-tabs-custom" activeKey={activeTab} onSelect={setActiveTab}>
            <Nav.Item><Nav.Link eventKey="reports">Reports</Nav.Link></Nav.Item>
            <Nav.Item><Nav.Link eventKey="monitoring">Reports Overview</Nav.Link></Nav.Item>
            <Nav.Item><Nav.Link eventKey="rating">Evaluation</Nav.Link></Nav.Item>
            {['prl', 'pl'].includes(safeUser.role) && <Nav.Item><Nav.Link eventKey="courses">Courses</Nav.Link></Nav.Item>}
            {['prl', 'pl'].includes(safeUser.role) && <Nav.Item><Nav.Link eventKey="classes">Classes</Nav.Link></Nav.Item>}
          </Nav>
          
          <div className="border-0 p-4 glass-card mt-0">
            {activeTab === 'reports' && (
              <div>
                {['lecturer', 'pl', 'prl', 'student'].includes(safeUser.role) && (
                  <Card className="glass-card border-0 mb-4">
                    <Card.Header className="bg-transparent border-0">
                      <h5 className="mb-0">
                        {safeUser.role === 'student' ? 'Submit Student Report' : 'Create New Report'}
                      </h5>
                    </Card.Header>
                    <Card.Body>
                      <ReportForm user={safeUser} onSubmitSuccess={() => { 
                        fetchReports();
                      }} />
                    </Card.Body>
                  </Card>
                )}

                <Card className="glass-card border-0">
                  <Card.Header className="bg-transparent border-0 d-flex justify-content-between align-items-center">
                    <h5 className="mb-0">{safeUser.role === 'student' ? 'My Reports' : 'All Reports'}</h5>
                    <Button 
                      className="btn-gradient" 
                      onClick={() => {
                        api.get('/reports/export/excel', { responseType: 'blob' })
                          .then(res => {
                            const url = window.URL.createObjectURL(new Blob([res.data]));
                            const link = document.createElement('a');
                            link.href = url;
                            link.setAttribute('download', `LUCT_Reports_${new Date().toISOString().split('T')[0]}.xlsx`);
                            document.body.appendChild(link);
                            link.click();
                            link.remove();
                            setMessage('Excel report generated successfully!');
                          })
                          .catch(err => {
                            console.error('Excel generation failed:', err);
                            setMessage('Failed to generate Excel report');
                          });
                      }}
                      disabled={reports.length === 0}
                    >
                      Generate Excel Report
                    </Button>
                  </Card.Header>
                  <Card.Body>
                    {isLoading ? (
                      <div className="text-center p-4">
                        <div className="spinner-border text-primary" role="status">
                          <span className="visually-hidden">Loading...</span>
                        </div>
                        <p className="mt-2 text-muted">Loading reports...</p>
                      </div>
                    ) : (
                      <ReportList reports={reports} user={safeUser} onUpdate={fetchReports} />
                    )}
                  </Card.Body>
                </Card>
              </div>
            )}
            
            {activeTab === 'monitoring' && (
              <div>
                {/* Report Statistics */}
                <Row className="mb-4">
                  <Col md={3}>
                    <Card className="stats-card text-center">
                      <Card.Body>
                        <h3 className="text-primary">{stats.total}</h3>
                        <p className="text-muted mb-0">Total Reports</p>
                      </Card.Body>
                    </Card>
                  </Col>
                  <Col md={3}>
                    <Card className="stats-card text-center">
                      <Card.Body>
                        <h3 className="text-warning">{stats.pending}</h3>
                        <p className="text-muted mb-0">Pending Review</p>
                      </Card.Body>
                    </Card>
                  </Col>
                  <Col md={3}>
                    <Card className="stats-card text-center">
                      <Card.Body>
                        <h3 className="text-success">{stats.completed}</h3>
                        <p className="text-muted mb-0">Completed</p>
                      </Card.Body>
                    </Card>
                  </Col>
                  <Col md={3}>
                    <Card className="stats-card text-center">
                      <Card.Body>
                        <h3 className="text-info">{stats.thisWeek}</h3>
                        <p className="text-muted mb-0">This Week</p>
                      </Card.Body>
                    </Card>
                  </Col>
                </Row>

                {/* Status Breakdown */}
                <Card className="glass-card border-0 mb-4">
                  <Card.Header className="bg-transparent border-0">
                    <h5 className="mb-0">Status Breakdown</h5>
                  </Card.Header>
                  <Card.Body>
                    <Row>
                      {Object.entries(statusCounts).map(([status, count]) => (
                        <Col md={4} key={status} className="mb-3">
                          <div className="d-flex justify-content-between align-items-center p-2 border rounded">
                            <Badge 
                              bg={
                                status === 'completed' || status === 'reviewed' 
                                  ? 'success' 
                                  : status === 'pending' 
                                  ? 'warning' 
                                  : 'info'
                              }
                              className="badge-glass"
                            >
                              {status}
                            </Badge>
                            <span className="fw-bold">{count}</span>
                          </div>
                        </Col>
                      ))}
                    </Row>
                  </Card.Body>
                </Card>

                {/* Reports Summary Table */}
                <Card className="glass-card border-0">
                  <Card.Header className="bg-transparent border-0">
                    <h5 className="mb-0">Recent Reports</h5>
                  </Card.Header>
                  <Card.Body>
                    {isLoading ? (
                      <div className="text-center p-4">
                        <div className="spinner-border text-primary" role="status">
                          <span className="visually-hidden">Loading...</span>
                        </div>
                        <p className="mt-2 text-muted">Loading reports...</p>
                      </div>
                    ) : reports.length === 0 ? (
                      <Alert variant="info" className="alert-glass text-center">
                        No reports found. Create your first report to see it here.
                      </Alert>
                    ) : (
                      <Table responsive striped hover className="table-custom">
                        <thead>
                          <tr>
                            <th>Week</th>
                            <th>Report Type</th>
                            <th>Description</th>
                            <th>Status</th>
                            <th>Submitted Date</th>
                            <th>Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {reports.slice(0, 10).map((report) => (
                            <tr key={report._id || report.id}>
                              <td>Week {report.week || 'N/A'}</td>
                              <td>
                                <Badge bg="secondary" className="badge-glass">
                                  {report.reportType || 'Weekly'}
                                </Badge>
                              </td>
                              <td>
                                {report.description 
                                  ? (report.description.length > 50 
                                      ? `${report.description.substring(0, 50)}...` 
                                      : report.description)
                                  : 'No description'
                                }
                              </td>
                              <td>
                                <Badge 
                                  bg={
                                    report.status === 'completed' || report.status === 'reviewed' 
                                      ? 'success' 
                                      : report.status === 'pending' 
                                      ? 'warning' 
                                      : 'secondary'
                                  }
                                  className="badge-glass"
                                >
                                  {report.status || 'pending'}
                                </Badge>
                              </td>
                              <td>{formatDate(report.createdAt || report.date)}</td>
                              <td>
                                <Button 
                                  variant="outline-primary" 
                                  size="sm"
                                  className="btn-gradient"
                                  onClick={() => {
                                    console.log('View report:', report);
                                    setMessage(`Viewing report for Week ${report.week}`);
                                  }}
                                >
                                  View
                                </Button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </Table>
                    )}
                  </Card.Body>
                </Card>

                {/* Quick Actions */}
                <Card className="glass-card border-0 mt-4">
                  <Card.Header className="bg-transparent border-0">
                    <h5 className="mb-0">Quick Actions</h5>
                  </Card.Header>
                  <Card.Body>
                    <Row>
                      <Col md={4}>
                        <Button 
                          variant="outline-primary" 
                          className="btn-gradient w-100 mb-2"
                          onClick={fetchReports}
                        >
                          Refresh Data
                        </Button>
                      </Col>
                      <Col md={4}>
                        <Button 
                          variant="outline-success" 
                          className="btn-gradient w-100 mb-2"
                          onClick={() => setActiveTab('reports')}
                        >
                          View All Reports
                        </Button>
                      </Col>
                      <Col md={4}>
                        <Button 
                          variant="outline-info" 
                          className="btn-gradient w-100 mb-2"
                          onClick={() => {
                            if (['lecturer', 'pl', 'prl', 'student'].includes(safeUser.role)) {
                              setActiveTab('reports');
                            }
                          }}
                        >
                          Create New Report
                        </Button>
                      </Col>
                    </Row>
                  </Card.Body>
                </Card>
              </div>
            )}
            
            {activeTab === 'rating' && <RatingForm user={safeUser} setMessage={setMessage} />}
            {activeTab === 'courses' && <CourseManager user={safeUser} />}
            {activeTab === 'classes' && <ClassManager user={safeUser} />}
          </div>
        </div>
      </Container>
    </div>
  );
};

export default Dashboard;