import React, { useState, useEffect } from 'react';
import { Form, Button, Card, Row, Col, Alert, Badge } from 'react-bootstrap';
import { reportsAPI, usersAPI } from '../services/api';

const ReportForm = ({ user, onSubmitSuccess }) => {
  const [formData, setFormData] = useState({
    type: user.role === 'student' ? 'student_activity' : 'lecture',
    recipient_id: '',
    faculty_name: 'Faculty of Information Communication Technology',
    class_name: '',
    week: '',
    date: new Date().toISOString().split('T')[0],
    course_name: '',
    code: '',
    lecturer_name: user.username,
    present_students: '',
    total_students: '',
    venue: '',
    time: '',
    topic: '',
    outcomes: '',
    recommendations: '',
    priority: 'medium',
    teaching_method: 'physical',
    materials_used: '',
    challenges: '',
    content: ''
  });

  const [recipients, setRecipients] = useState([]);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoadingRecipients, setIsLoadingRecipients] = useState(true);

  useEffect(() => {
    const fetchRecipients = async () => {
      setIsLoadingRecipients(true);
      try {
        console.log('🔄 Fetching recipients for user:', user.role, user.stream);
        const response = await usersAPI.getRecipients();
        console.log('✅ Recipients fetched:', response.data);
        
        let filteredRecipients = response.data;
        
        if (user.role === 'prl') {
          filteredRecipients = response.data.filter(recipient => 
            recipient.role === 'pl'
          );
          console.log('🔄 PRL filtered recipients (ALL PLs):', filteredRecipients);
        } else if (user.role === 'student') {
          filteredRecipients = response.data.filter(recipient => 
            recipient.role === 'prl'
          );
        } else if (user.role === 'lecturer') {
          filteredRecipients = response.data.filter(recipient => 
            recipient.role === 'prl' && recipient.stream === user.stream
          );
        }
        
        setRecipients(filteredRecipients);
        setError('');
      } catch (err) {
        console.error('❌ Failed to fetch recipients:', err);
        
        if (err.response?.status === 404) {
          setError(err.response.data.msg || 'No recipients available. Please contact administrator.');
        } else if (err.response?.status === 401) {
          setError('Please log in again. Your session may have expired.');
        } else if (err.response?.status === 500) {
          setError('Server error. Please try again later.');
        } else {
          setError('Failed to load recipients. Please check your connection.');
        }
        
        setRecipients([]);
      } finally {
        setIsLoadingRecipients(false);
      }
    };

    fetchRecipients();
  }, [user.role, user.stream]);

  const handleChange = e => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setError('');
  };

  const handleSubmit = async e => {
    e.preventDefault();
    setIsSubmitting(true);
    setError('');
    
    const cleanedData = { ...formData };
    
    if (cleanedData.present_students === '') cleanedData.present_students = null;
    if (cleanedData.total_students === '') cleanedData.total_students = null;
    
    if (cleanedData.present_students) cleanedData.present_students = parseInt(cleanedData.present_students);
    if (cleanedData.total_students) cleanedData.total_students = parseInt(cleanedData.total_students);
    
    const present = cleanedData.present_students;
    const total = cleanedData.total_students;
    
    if (!cleanedData.recipient_id) {
      setError('Please select a recipient for the report');
      setIsSubmitting(false);
      return;
    }

    if (user.role === 'prl') {
      const selectedRecipient = recipients.find(r => r.id.toString() === cleanedData.recipient_id);
      if (selectedRecipient && selectedRecipient.role !== 'pl') {
        setError('PRL can only send reports to Program Leaders (PL)');
        setIsSubmitting(false);
        return;
      }
    }

    if (user.role === 'lecturer') {
      if (present !== null && total !== null) {
        if (present > total) {
          setError('Present students cannot exceed total students');
          setIsSubmitting(false);
          return;
        }

        if (present < 0 || total < 0) {
          setError('Student numbers cannot be negative');
          setIsSubmitting(false);
          return;
        }

        if (total === 0) {
          setError('Total students cannot be zero');
          setIsSubmitting(false);
          return;
        }
      }

      if (!cleanedData.topic || !cleanedData.outcomes) {
        setError('Please fill in all required teaching details');
        setIsSubmitting(false);
        return;
      }
    } else if (user.role === 'student') {
      if (!cleanedData.content) {
        setError('Please provide a report title');
        setIsSubmitting(false);
        return;
      }

      if (!cleanedData.topic) {
        setError('Please provide detailed description');
        setIsSubmitting(false);
        return;
      }
    }

    try {
      await reportsAPI.submitReport(cleanedData);
      
      setError('');
      alert('✅ Report submitted successfully!');
      
      setFormData({
        ...formData,
        class_name: '',
        week: '',
        present_students: '',
        total_students: '',
        venue: '',
        time: '',
        topic: '',
        outcomes: '',
        recommendations: '',
        challenges: '',
        materials_used: '',
        content: '',
        priority: 'medium'
      });
      
      if (onSubmitSuccess) {
        onSubmitSuccess();
      }
    } catch (err) {
      console.error('Submission error:', err);
      const errorMessage = err.response?.data?.msg || 
                          err.response?.data?.error || 
                          err.message || 
                          'Failed to submit report. Please check your connection and try again.';
      setError(errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  const groupRecipientsByStream = () => {
    const grouped = {};
    recipients.forEach(recipient => {
      const stream = recipient.stream || 'No Stream Assigned';
      if (!grouped[stream]) {
        grouped[stream] = [];
      }
      grouped[stream].push(recipient);
    });
    return grouped;
  };

  const groupedRecipients = groupRecipientsByStream();

  const renderPRLForm = () => (
    <>
      <Card className="mb-4 glass-card">
        <Card.Header className="bg-warning text-dark">
          <h6 className="mb-0">🎯 Report Destination - PRL to PL</h6>
        </Card.Header>
        <Card.Body>
          <Row>
            <Col md={6}>
              <Form.Group className="mb-3">
                <Form.Label>
                  <strong>Select Program Leader (PL)</strong> 
                  <Badge bg="danger" className="ms-2 badge-glass">Required</Badge>
                </Form.Label>
                <Form.Select 
                  name="recipient_id" 
                  value={formData.recipient_id} 
                  onChange={handleChange}
                  required
                  disabled={isLoadingRecipients}
                  className={`form-control-glass ${!formData.recipient_id ? 'border-warning' : ''}`}
                >
                  <option value="">
                    {isLoadingRecipients ? '🔄 Loading PLs...' : '👇 Choose a Program Leader (PL) from ANY stream'}
                  </option>
                  {Object.keys(groupedRecipients).map(stream => (
                    <optgroup key={stream} label={`📚 ${stream} Stream`}>
                      {groupedRecipients[stream].map(recipient => (
                        <option key={recipient.id} value={recipient.id}>
                          👤 {recipient.name} - {recipient.email}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </Form.Select>
                {isLoadingRecipients && (
                  <Form.Text className="text-muted">
                    Loading available Program Leaders from ALL streams...
                  </Form.Text>
                )}
                {!isLoadingRecipients && recipients.length === 0 && (
                  <Form.Text className="text-danger">
                    ❌ No Program Leaders available. Please contact administrator to create PL accounts.
                  </Form.Text>
                )}
                {!isLoadingRecipients && recipients.length > 0 && (
                  <Form.Text className="text-success">
                    ✅ You can send reports to Program Leaders from ANY stream
                  </Form.Text>
                )}
              </Form.Group>
            </Col>
            
            <Col md={6}>
              <Form.Group className="mb-3">
                <Form.Label><strong>Report Type</strong></Form.Label>
                <Form.Select name="type" value={formData.type} onChange={handleChange} className="form-control-glass">
                  <option value="lecture">📋 PRL to PL Report</option>
                  <option value="lecture">📊 Academic Progress Report</option>
                  <option value="lecture">⚠️ Student Issues Summary</option>
                </Form.Select>
              </Form.Group>
            </Col>
          </Row>

          <Form.Group className="mb-3">
            <Form.Label><strong>Priority Level</strong></Form.Label>
            <Form.Select name="priority" value={formData.priority} onChange={handleChange} className="form-control-glass">
              <option value="low">🟢 Low Priority - Routine update</option>
              <option value="medium">🟡 Medium Priority - Requires attention</option>
              <option value="high">🔴 High Priority - Immediate action needed</option>
            </Form.Select>
          </Form.Group>
        </Card.Body>
      </Card>

      <Card className="mb-4 glass-card">
        <Card.Header className="bg-warning text-dark">
          <h6 className="mb-0">📝 PRL Report Details</h6>
        </Card.Header>
        <Card.Body>
          <Form.Group className="mb-3">
            <Form.Label>
              <strong>Report Title</strong>
              <Badge bg="danger" className="ms-2 badge-glass">Required</Badge>
            </Form.Label>
            <Form.Control 
              name="content" 
              value={formData.content} 
              onChange={handleChange}
              placeholder="Brief title of your report (e.g., Weekly Student Progress, Academic Issues Summary)..."
              required 
              className={`form-control-glass ${!formData.content ? 'border-warning' : ''}`}
            />
          </Form.Group>

          <Form.Group className="mb-3">
            <Form.Label>
              <strong>Detailed Report Content</strong>
              <Badge bg="danger" className="ms-2 badge-glass">Required</Badge>
            </Form.Label>
            <Form.Control 
              as="textarea" 
              rows={6}
              name="topic" 
              value={formData.topic} 
              onChange={handleChange}
              placeholder="Provide detailed information about student progress, academic issues, recommendations, or any other matters for the Program Leader..."
              required 
              className={`form-control-glass ${!formData.topic ? 'border-warning' : ''}`}
            />
          </Form.Group>

          <Row>
            <Col md={6}>
              <Form.Group className="mb-3">
                <Form.Label><strong>Your Stream</strong></Form.Label>
                <Form.Control 
                  value={user.stream || 'Not assigned'} 
                  readOnly
                  className="form-control-glass bg-light"
                />
              </Form.Group>
            </Col>
            <Col md={6}>
              <Form.Group className="mb-3">
                <Form.Label><strong>Date of Report</strong></Form.Label>
                <Form.Control 
                  type="date" 
                  name="date" 
                  value={formData.date} 
                  onChange={handleChange}
                  required 
                  className="form-control-glass"
                />
              </Form.Group>
            </Col>
          </Row>
        </Card.Body>
      </Card>
    </>
  );

  const renderStudentForm = () => (
    <>
      <Card className="mb-4 glass-card">
        <Card.Header className="bg-info text-white">
          <h6 className="mb-0">🎯 Report Destination</h6>
        </Card.Header>
        <Card.Body>
          <Row>
            <Col md={6}>
              <Form.Group className="mb-3">
                <Form.Label>
                  <strong>Select PRL</strong> 
                  <Badge bg="danger" className="ms-2 badge-glass">Required</Badge>
                </Form.Label>
                <Form.Select 
                  name="recipient_id" 
                  value={formData.recipient_id} 
                  onChange={handleChange}
                  required
                  disabled={isLoadingRecipients}
                  className={`form-control-glass ${!formData.recipient_id ? 'border-warning' : ''}`}
                >
                  <option value="">
                    {isLoadingRecipients ? '🔄 Loading PRLs...' : '👇 Choose a PRL from any stream'}
                  </option>
                  {Object.keys(groupedRecipients).map(stream => (
                    <optgroup key={stream} label={`📚 ${stream} Stream`}>
                      {groupedRecipients[stream].map(recipient => (
                        <option key={recipient.id} value={recipient.id}>
                          👤 {recipient.name} - {recipient.email}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </Form.Select>
                {isLoadingRecipients && (
                  <Form.Text className="text-muted">
                    Loading available PRLs from all streams...
                  </Form.Text>
                )}
                {!isLoadingRecipients && recipients.length === 0 && (
                  <Form.Text className="text-danger">
                    ❌ No PRLs available. Please contact administrator.
                  </Form.Text>
                )}
                {!isLoadingRecipients && recipients.length > 0 && (
                  <Form.Text className="text-success">
                    ✅ You can send reports to PRLs from any stream
                  </Form.Text>
                )}
              </Form.Group>
            </Col>
            
            <Col md={6}>
              <Form.Group className="mb-3">
                <Form.Label><strong>Report Type</strong></Form.Label>
                <Form.Select name="type" value={formData.type} onChange={handleChange} className="form-control-glass">
                  <option value="student_activity">📚 Student Activity Report</option>
                  <option value="student_activity">⚠️ Student Complaint/Issue</option>
                  <option value="student_activity">💡 Suggestion/Feedback</option>
                </Form.Select>
              </Form.Group>
            </Col>
          </Row>

          <Form.Group className="mb-3">
            <Form.Label><strong>Priority Level</strong></Form.Label>
            <Form.Select name="priority" value={formData.priority} onChange={handleChange} className="form-control-glass">
              <option value="low">🟢 Low Priority - General information</option>
              <option value="medium">🟡 Medium Priority - Needs attention</option>
              <option value="high">🔴 High Priority - Requires immediate action</option>
            </Form.Select>
          </Form.Group>
        </Card.Body>
      </Card>

      <Card className="mb-4 glass-card">
        <Card.Header className="bg-info text-white">
          <h6 className="mb-0">📝 Report Details</h6>
        </Card.Header>
        <Card.Body>
          <Form.Group className="mb-3">
            <Form.Label>
              <strong>Report Title</strong>
              <Badge bg="danger" className="ms-2 badge-glass">Required</Badge>
            </Form.Label>
            <Form.Control 
              name="content" 
              value={formData.content} 
              onChange={handleChange}
              placeholder="Brief title of your report (e.g., Library Access Issue, Class Suggestion)..."
              required 
              className={`form-control-glass ${!formData.content ? 'border-warning' : ''}`}
            />
          </Form.Group>

          <Form.Group className="mb-3">
            <Form.Label>
              <strong>Detailed Description</strong>
              <Badge bg="danger" className="ms-2 badge-glass">Required</Badge>
            </Form.Label>
            <Form.Control 
              as="textarea" 
              rows={5}
              name="topic" 
              value={formData.topic} 
              onChange={handleChange}
              placeholder="Provide detailed information about your activity, complaint, or suggestion..."
              required 
              className={`form-control-glass ${!formData.topic ? 'border-warning' : ''}`}
            />
          </Form.Group>

          <Row>
            <Col md={6}>
              <Form.Group className="mb-3">
                <Form.Label><strong>Your Stream</strong></Form.Label>
                <Form.Control 
                  value={user.stream || 'Not assigned'} 
                  readOnly
                  className="form-control-glass bg-light"
                />
              </Form.Group>
            </Col>
            <Col md={6}>
              <Form.Group className="mb-3">
                <Form.Label><strong>Date of Report</strong></Form.Label>
                <Form.Control 
                  type="date" 
                  name="date" 
                  value={formData.date} 
                  onChange={handleChange}
                  required 
                  className="form-control-glass"
                />
              </Form.Group>
            </Col>
          </Row>
        </Card.Body>
      </Card>
    </>
  );

  const renderLecturerForm = () => (
    <>
      <Card className="mb-4 glass-card">
        <Card.Header className="bg-primary text-white">
          <h6 className="mb-0">🎯 Report Destination & Priority</h6>
        </Card.Header>
        <Card.Body>
          <Row>
            <Col md={6}>
              <Form.Group className="mb-3">
                <Form.Label>
                  <strong>Recipient (PRL)</strong> 
                  <Badge bg="danger" className="ms-2 badge-glass">Required</Badge>
                </Form.Label>
                <Form.Select 
                  name="recipient_id" 
                  value={formData.recipient_id} 
                  onChange={handleChange}
                  required
                  disabled={isLoadingRecipients}
                  className="form-control-glass"
                >
                  <option value="">
                    {isLoadingRecipients ? 'Loading PRLs...' : 'Select PRL to receive this report'}
                  </option>
                  {Object.keys(groupedRecipients).map(stream => (
                    <optgroup key={stream} label={`📚 ${stream} Stream`}>
                      {groupedRecipients[stream].map(recipient => (
                        <option key={recipient.id} value={recipient.id}>
                          👤 {recipient.name} - {recipient.email}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </Form.Select>
                {isLoadingRecipients && (
                  <Form.Text className="text-muted">
                    Loading available PRLs from all streams...
                  </Form.Text>
                )}
                {!isLoadingRecipients && recipients.length === 0 && (
                  <Form.Text className="text-danger">
                    No PRLs available. Please contact administrator.
                  </Form.Text>
                )}
              </Form.Group>
            </Col>
            
            <Col md={6}>
              <Form.Group className="mb-3">
                <Form.Label><strong>Priority Level</strong></Form.Label>
                <Form.Select name="priority" value={formData.priority} onChange={handleChange} className="form-control-glass">
                  <option value="low">🟢 Low Priority - Routine report</option>
                  <option value="medium">🟡 Medium Priority - Requires attention</option>
                  <option value="high">🔴 High Priority - Immediate action needed</option>
                </Form.Select>
              </Form.Group>
            </Col>
          </Row>
        </Card.Body>
      </Card>

      <Card className="mb-4 glass-card">
        <Card.Header className="bg-primary text-white">
          <h6 className="mb-0">📝 Basic Information</h6>
        </Card.Header>
        <Card.Body>
          <Row>
            <Col md={4}>
              <Form.Group className="mb-3">
                <Form.Label><strong>Faculty Name</strong></Form.Label>
                <Form.Control 
                  name="faculty_name" 
                  value={formData.faculty_name} 
                  onChange={handleChange}
                  required 
                  className="form-control-glass"
                />
              </Form.Group>
            </Col>
            <Col md={4}>
              <Form.Group className="mb-3">
                <Form.Label><strong>Class Name</strong></Form.Label>
                <Form.Control 
                  name="class_name" 
                  value={formData.class_name} 
                  onChange={handleChange}
                  placeholder="e.g., BIT-3A, DIT-2B"
                  required 
                  className="form-control-glass"
                />
              </Form.Group>
            </Col>
            <Col md={4}>
              <Form.Group className="mb-3">
                <Form.Label><strong>Week of Reporting</strong></Form.Label>
                <Form.Control 
                  type="number" 
                  name="week" 
                  value={formData.week} 
                  onChange={handleChange} 
                  min="1" 
                  max="52"
                  placeholder="e.g., 6"
                  required 
                  className="form-control-glass"
                />
              </Form.Group>
            </Col>
          </Row>

          <Row>
            <Col md={6}>
              <Form.Group className="mb-3">
                <Form.Label><strong>Date of Lecture</strong></Form.Label>
                <Form.Control 
                  type="date" 
                  name="date" 
                  value={formData.date} 
                  onChange={handleChange}
                  required 
                  className="form-control-glass"
                />
              </Form.Group>
            </Col>
          </Row>

          <Row>
            <Col md={6}>
              <Form.Group className="mb-3">
                <Form.Label><strong>Course Name</strong></Form.Label>
                <Form.Control 
                  name="course_name" 
                  value={formData.course_name} 
                  onChange={handleChange}
                  placeholder="e.g., Web Application Development"
                  required 
                  className="form-control-glass"
                />
              </Form.Group>
            </Col>
            <Col md={6}>
              <Form.Group className="mb-3">
                <Form.Label><strong>Course Code</strong></Form.Label>
                <Form.Control 
                  name="code" 
                  value={formData.code} 
                  onChange={handleChange}
                  placeholder="e.g., DIWA2110"
                  required 
                  className="form-control-glass"
                />
              </Form.Group>
            </Col>
          </Row>
        </Card.Body>
      </Card>

      <Card className="mb-4 glass-card">
        <Card.Header className="bg-primary text-white">
          <h6 className="mb-0">📚 Teaching Content & Outcomes</h6>
        </Card.Header>
        <Card.Body>
          <Form.Group className="mb-3">
            <Form.Label>
              <strong>Topic Taught</strong>
              <Badge bg="danger" className="ms-2 badge-glass">Required</Badge>
            </Form.Label>
            <Form.Control 
              as="textarea" 
              rows={2}
              name="topic" 
              value={formData.topic} 
              onChange={handleChange}
              placeholder="Describe the main topic or concept taught in this session..."
              required 
              className="form-control-glass"
            />
          </Form.Group>

          <Form.Group className="mb-3">
            <Form.Label>
              <strong>Learning Outcomes</strong>
              <Badge bg="danger" className="ms-2 badge-glass">Required</Badge>
            </Form.Label>
            <Form.Control 
              as="textarea" 
              rows={3}
              name="outcomes" 
              value={formData.outcomes} 
              onChange={handleChange}
              placeholder="List the specific learning outcomes achieved by students..."
              required 
              className="form-control-glass"
            />
          </Form.Group>
        </Card.Body>
      </Card>
    </>
  );

  return (
    <Card className="mb-4 glass-card">
      <Card.Header className="text-white" style={{
        background: user.role === 'student' ? 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' : 
                   user.role === 'prl' ? 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)' : 
                   'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
        borderRadius: '15px 15px 0 0'
      }}>
        <h5 className="mb-0">
          {user.role === 'student' ? '📝 Submit Student Report' : 
           user.role === 'prl' ? '📋 Submit PRL to PL Report' : 
           '📊 Create Academic Report'}
        </h5>
        <small>
          {user.role === 'student' 
            ? 'Report activities, issues, or suggestions to PRL' 
            : user.role === 'prl'
            ? 'Submit reports to Program Leaders (PL) in your stream'
            : 'Complete this form to submit a detailed teaching report to PRL'}
        </small>
      </Card.Header>
      <Card.Body>
        {error && (
          <Alert variant="danger" dismissible onClose={() => setError('')} className="alert-glass">
            {error}
          </Alert>
        )}
        
        <Form onSubmit={handleSubmit}>
          {user.role === 'student' ? renderStudentForm() : 
           user.role === 'prl' ? renderPRLForm() : 
           renderLecturerForm()}

          <Card className="mb-4 glass-card border-0">
            <Card.Body className="text-center">
              <div className="mb-3">
                <Badge className="me-2 badge-glass" style={{
                  background: user.role === 'student' ? 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' : 
                             user.role === 'prl' ? 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)' : 
                             'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)'
                }}>
                  {user.role === 'student' ? 'Student' : 
                   user.role === 'prl' ? 'PRL' : 
                   'Lecturer'}: {user.username}
                </Badge>
                <Badge bg="secondary" className="me-2 badge-glass">Role: {user.role.toUpperCase()}</Badge>
                {user.stream && <Badge bg="info" className="badge-glass">Stream: {user.stream}</Badge>}
              </div>
              
              <Button 
                type="submit" 
                className="btn-gradient"
                size="lg" 
                disabled={isSubmitting || recipients.length === 0 || !formData.recipient_id}
              >
                {isSubmitting ? (
                  <>
                    <span className="spinner-border spinner-border-sm me-2" role="status"></span>
                    Submitting Report...
                  </>
                ) : (
                  <>
                    {user.role === 'student' ? '📤 Submit Student Report' : 
                     user.role === 'prl' ? '📤 Submit to Program Leader' : 
                     '📤 Submit Academic Report'}
                  </>
                )}
              </Button>
              
              {recipients.length === 0 && !isLoadingRecipients && (
                <div className="mt-2">
                  <Alert variant="warning" className="mb-0 alert-glass">
                    <small>
                      <strong>Cannot submit:</strong> {
                        user.role === 'prl' 
                          ? 'No Program Leaders available in your stream. Please contact administrator.'
                          : 'No recipients available. Please contact your administrator.'
                      }
                    </small>
                  </Alert>
                </div>
              )}
              
              {!formData.recipient_id && recipients.length > 0 && (
                <div className="mt-2">
                  <Alert variant="warning" className="mb-0 py-2 alert-glass">
                    <small>
                      <strong>⚠️ Please select a recipient</strong> from the dropdown above.
                    </small>
                  </Alert>
                </div>
              )}
              
              {isSubmitting && (
                <div className="mt-2">
                  <small className="text-muted">
                    Please wait while we process your report...
                  </small>
                </div>
              )}
            </Card.Body>
          </Card>
        </Form>
      </Card.Body>
    </Card>
  );
};

export default ReportForm;