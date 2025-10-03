import React from 'react';
import { Table, Button, Alert, Badge } from 'react-bootstrap';
import api from '../services/api';
import FeedbackForm from './FeedbackForm';

const ReportList = ({ reports, user, monitoringMode }) => {
  const download = (id) => {
    api.get(`/reports/download/${id}`, { responseType: 'blob' })
      .then(res => {
        const url = window.URL.createObjectURL(new Blob([res.data]));
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', `report_${id}.xlsx`);
        document.body.appendChild(link);
        link.click();
        link.parentNode.removeChild(link);
      })
      .catch(err => console.error('Download failed:', err));
  };

  const getReportContent = (report) => {
    if (report.type && report.type.includes('student')) {
      return (
        <div>
          {report.content && <div><strong>Title:</strong> {report.content}</div>}
          {report.topic && <div><strong>Details:</strong> {report.topic}</div>}
        </div>
      );
    }
    else if (report.type === 'lecture') {
      return (
        <div>
          {report.topic_taught && <div><strong>Topic:</strong> {report.topic_taught}</div>}
          {report.learning_outcomes && <div><strong>Outcomes:</strong> {report.learning_outcomes}</div>}
        </div>
      );
    }
    else if (report.type === 'prl_to_pl') {
      return (
        <div>
          {report.content && <div><strong>Title:</strong> {report.content}</div>}
          {report.topic && <div><strong>Report:</strong> {report.topic}</div>}
        </div>
      );
    }
    else {
      return (
        <div>
          {report.content && <div><strong>Content:</strong> {report.content}</div>}
          {report.topic && <div><strong>Topic:</strong> {report.topic}</div>}
          {report.topic_taught && <div><strong>Topic Taught:</strong> {report.topic_taught}</div>}
        </div>
      );
    }
  };

  const getSenderRole = (report) => {
    if (report.type && report.type.includes('student')) {
      return 'Student';
    } else if (report.type === 'lecture') {
      return 'Lecturer';
    } else if (report.type === 'prl_to_pl') {
      return 'PRL';
    } else if (report.type === 'pl_to_fmg') {
      return 'Program Leader';
    } else if (report.type === 'fmg_report') {
      return 'Faculty Management';
    } else {
      return 'Sender';
    }
  };

  const getRoleBadgeVariant = (role) => {
    const variants = {
      'Student': 'info',
      'Lecturer': 'primary',
      'PRL': 'warning',
      'Program Leader': 'success',
      'Faculty Management': 'dark'
    };
    return variants[role] || 'secondary';
  };

  return (
    <div>
      {monitoringMode && <h4>Monitoring Reports</h4>}
      <Table striped bordered hover responsive className="table-custom">
        <thead>
          <tr>
            <th>ID</th>
            <th>Type</th>
            <th>Date</th>
            <th>
              {user.role === 'student' ? 'Report Title' : 'Content/Topic'}
            </th>
            <th>Sender</th>
            <th>Status</th>
            <th>Priority</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {reports
            .filter(report => !monitoringMode || (report.recipient_id === user.id))
            .map(report => (
              <tr key={report.id}>
                <td>{report.id}</td>
                <td>
                  <Badge className="badge-glass" style={{
                    background: report.type.includes('student') ? 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' : 
                               report.type === 'lecture' ? 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)' : 
                               'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)'
                  }}>
                    {report.type}
                  </Badge>
                </td>
                <td>{new Date(report.created_at).toLocaleDateString()}</td>
                <td>
                  {getReportContent(report)}
                  
                  {report.feedback && (
                    <div className="mt-2 p-2 bg-light rounded">
                      <Badge bg="success" className="me-2 badge-glass">
                        💬 {report.feedback_sender_name || 'PRL'} Feedback
                      </Badge>
                      <small className="text-muted">{report.feedback}</small>
                    </div>
                  )}
                </td>
                <td>
                  <div className="mb-1">
                    <Badge bg={getRoleBadgeVariant(getSenderRole(report))} className="badge-glass">
                      {getSenderRole(report)}
                    </Badge>
                  </div>
                  <div>
                    <strong>{report.sender_name || 'Unknown'}</strong>
                  </div>
                  {report.stream && (
                    <div className="text-muted small">
                      Stream: {report.stream}
                    </div>
                  )}
                </td>
                <td>
                  <Badge className="badge-glass" style={{
                    background: report.status === 'reviewed' ? 'linear-gradient(135deg, #51cf66 0%, #40c057 100%)' : 
                               report.status === 'pending' ? 'linear-gradient(135deg, #ffd43b 0%, #fab005 100%)' : 
                               'linear-gradient(135deg, #868e96 0%, #495057 100%)'
                  }}>
                    {report.status || 'pending'}
                  </Badge>
                </td>
                <td>
                  <Badge className="badge-glass" style={{
                    background: report.priority === 'high' ? 'linear-gradient(135deg, #fa5252 0%, #e03131 100%)' : 
                               'linear-gradient(135deg, #ffd43b 0%, #fab005 100%)'
                  }}>
                    {report.priority || 'medium'}
                  </Badge>
                </td>
                <td>
                  <Button 
                    className="btn-gradient" 
                    onClick={() => download(report.id)} 
                    disabled={!report.id}
                    size="sm"
                  >
                    Download Excel
                  </Button>
                  {['prl', 'pl', 'fmg'].includes(user.role) && (
                    <div className="mt-2">
                      <FeedbackForm reportId={report.id} />
                    </div>
                  )}
                </td>
              </tr>
            ))}
        </tbody>
      </Table>
      {!reports.length && <Alert variant="info" className="alert-glass">No reports available.</Alert>}
    </div>
  );
};

export default ReportList;