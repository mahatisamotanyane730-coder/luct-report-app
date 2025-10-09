import React, { useState, useEffect, useCallback } from 'react';
import { Form, Button, Card, Row, Col, Alert, Badge, ProgressBar } from 'react-bootstrap';
import { ratingsAPI, usersAPI } from '../services/api';

const RatingForm = ({ user, setMessage }) => {
  const safeUser = React.useMemo(() => {
    if (!user) {
      return { 
        id: '', 
        username: 'Loading...', 
        role: '', 
        stream: '' 
      };
    }
    return {
      id: user.id || '',
      username: user.username || 'Unknown User',
      role: user.role || '',
      stream: user.stream || ''
    };
  }, [user]);

  const [formData, setFormData] = useState({
    ratee_id: '',
    recipient_id: '',
    score: 5,
    comment: '',
    category: 'teaching'
  });
  
  const [ratees, setRatees] = useState([]);
  const [recipients, setRecipients] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [isLoadingRatees, setIsLoadingRatees] = useState(true);
  const [isLoadingRecipients, setIsLoadingRecipients] = useState(true);
  const [hoverScore, setHoverScore] = useState(0);

  const getRateeRoles = useCallback(() => {
    const role = safeUser.role || '';
    switch (role) {
      case 'student':
        return ['lecturer', 'prl', 'pl', 'fmg'];
      case 'lecturer':
        return ['prl', 'pl', 'fmg'];
      case 'prl':
        return ['pl', 'fmg'];
      case 'pl':
        return ['fmg'];
      default:
        return [];
    }
  }, [safeUser.role]);

  const needsPRLRecipient = ['student', 'lecturer'].includes(safeUser.role);

  const getRateeLabel = () => {
    const role = safeUser.role || '';
    switch (role) {
      case 'student': return 'Person Being Rated';
      case 'lecturer': return 'Rate PRL/PL/FMG';
      case 'prl': return 'Rate Program Leader/FMG';
      case 'pl': return 'Rate Faculty Management';
      default: return 'Person Being Rated';
    }
  };

  const getInstructionText = () => {
    const role = safeUser.role || '';
    switch (role) {
      case 'student': 
        return 'Rate lecturers, PRLs, PLs, or FMG. Rating will be sent to your selected PRL.';
      case 'lecturer':
        return 'Rate PRLs, Program Leaders, or Faculty Management. Rating will be sent to your selected PRL.';
      case 'prl':
        return 'Rate Program Leaders or Faculty Management.';
      case 'pl':
        return 'Rate Faculty Management.';
      default:
        return 'Submit a rating';
    }
  };

  useEffect(() => {
    const fetchRatees = async () => {
      if (!safeUser.role) {
        setIsLoadingRatees(false);
        return;
      }

      setIsLoadingRatees(true);
      try {
        console.log('🔄 Fetching ratees for:', safeUser.role);
        
        const allowedRoles = getRateeRoles();
        if (allowedRoles.length === 0) {
          setRatees([]);
          return;
        }

        try {
          const response = await ratingsAPI.getRatees();
          console.log('✅ Ratees fetched:', response.data);
          setRatees(Array.isArray(response.data) ? response.data : []);
          setError('');
        } catch (rateesError) {
          console.log('🔄 Ratees endpoint failed, trying recipients...');
          const fallbackResponse = await usersAPI.getRecipients();
          const filteredRatees = (fallbackResponse.data || []).filter(ratee => 
            ratee && allowedRoles.includes(ratee.role)
          );
          setRatees(filteredRatees);
          console.log('✅ Fallback ratees fetched:', filteredRatees);
        }
      } catch (err) {
        console.error('❌ Failed to fetch ratees:', err);
        setError('Failed to load rating options. Please try again.');
        setRatees([]);
      } finally {
        setIsLoadingRatees(false);
      }
    };

    fetchRatees();
  }, [safeUser.role, getRateeRoles]);

  useEffect(() => {
    const fetchRecipients = async () => {
      if (!needsPRLRecipient) {
        setIsLoadingRecipients(false);
        return;
      }

      setIsLoadingRecipients(true);
      try {
        console.log('🔄 Fetching PRL recipients for:', safeUser.role);
        const response = await usersAPI.getRecipients();
        const prlRecipients = (response.data || []).filter(user => 
          user && user.role === 'prl'
        );
        console.log('✅ PRL recipients fetched:', prlRecipients);
        setRecipients(prlRecipients);
      } catch (err) {
        console.error('❌ Failed to fetch PRL recipients:', err);
        setRecipients([]);
      } finally {
        setIsLoadingRecipients(false);
      }
    };

    fetchRecipients();
  }, [safeUser.role, needsPRLRecipient]);

  const handleChange = e => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setError('');
  };

  const handleScoreClick = (score) => {
    setFormData({ ...formData, score });
  };

  const handleSubmit = async e => {
    e.preventDefault();
    
    if (!formData.ratee_id) {
      setError('Please select a person to rate');
      return;
    }

    if (needsPRLRecipient && !formData.recipient_id) {
      setError('Please select a PRL to receive this rating');
      return;
    }

    if (!formData.comment.trim()) {
      setError('Please provide a comment for your rating');
      return;
    }

    if (formData.comment.trim().length < 10) {
      setError('Please provide at least 10 characters of feedback');
      return;
    }

    setIsSubmitting(true);
    setError('');

    try {
      const submissionData = {
        ...formData,
        rater_id: safeUser.id,
        rater_role: safeUser.role
      };
      
      await ratingsAPI.submitRating(submissionData);
      setMessage('✅ Rating submitted successfully!');
      
      setFormData({
        ratee_id: '',
        recipient_id: '',
        score: 5,
        comment: '',
        category: 'teaching'
      });
      setHoverScore(0);
    } catch (err) {
      console.error('Rating submission error:', err);
      const errorMsg = err.response?.data?.msg || err.response?.data?.message || err.message || 'Failed to submit rating';
      setError(errorMsg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const groupRateesByRole = () => {
    const grouped = {};
    if (!Array.isArray(ratees)) {
      return grouped;
    }
    
    ratees.forEach(ratee => {
      if (!ratee || typeof ratee !== 'object') return;
      
      const role = (ratee.role || 'Unknown').toUpperCase();
      if (!grouped[role]) {
        grouped[role] = [];
      }
      grouped[role].push(ratee);
    });
    return grouped;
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

  const groupedRatees = groupRateesByRole();
  const groupedRecipients = groupRecipientsByStream();

  const userDisplayName = safeUser.username || 'Unknown User';
  const userDisplayRole = (safeUser.role || 'UNKNOWN').toUpperCase();
  const userDisplayStream = safeUser.stream || 'No Stream';

  const scoreLabels = {
    1: 'Poor - Needs significant improvement',
    2: 'Fair - Meets basic expectations',
    3: 'Good - Consistently meets expectations',
    4: 'Very Good - Exceeds expectations',
    5: 'Excellent - Outstanding performance'
  };

  const getScoreColor = (score) => {
    switch (score) {
      case 1: return '#dc3545';
      case 2: return '#fd7e14';
      case 3: return '#ffc107';
      case 4: return '#20c997';
      case 5: return '#198754';
      default: return '#6c757d';
    }
  };

  return (
    <Card className="mb-4 glass-card">
      <Card.Header className="text-white py-3" style={{background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', borderRadius: '15px 15px 0 0'}}>
        <div className="d-flex justify-content-between align-items-center">
          <div>
            <h5 className="mb-1">⭐ Performance Evaluation</h5>
            <small className="opacity-75">{getInstructionText()}</small>
          </div>
          <Badge bg="light" text="dark" className="fs-6 badge-glass">
            {userDisplayRole}
          </Badge>
        </div>
      </Card.Header>
      
      <Card.Body className="p-4">
        {error && (
          <Alert variant="danger" dismissible onClose={() => setError('')} className="alert-glass border-0">
            <div className="d-flex align-items-center">
              <i className="fas fa-exclamation-circle me-2"></i>
              <span className="fw-medium">{error}</span>
            </div>
          </Alert>
        )}

        <Form onSubmit={handleSubmit}>
          <Row className="mb-4">
            <Col md={6}>
              <Card className="h-100 border-0 glass-card">
                <Card.Header className="bg-light py-3">
                  <h6 className="mb-0">
                    <i className="fas fa-user-check me-2 text-primary"></i>
                    {getRateeLabel()}
                    <Badge bg="primary" className="ms-2 badge-glass">Required</Badge>
                  </h6>
                </Card.Header>
                <Card.Body>
                  <Form.Select 
                    name="ratee_id" 
                    value={formData.ratee_id} 
                    onChange={handleChange}
                    required
                    disabled={isLoadingRatees || ratees.length === 0}
                    className="form-control-glass border-0"
                  >
                    <option value="">
                      {isLoadingRatees 
                        ? '🔄 Loading options...' 
                        : ratees.length === 0
                        ? 'No rating options available'
                        : 'Select person to rate'
                      }
                    </option>
                    {Object.keys(groupedRatees).map(role => (
                      <optgroup key={role} label={`👥 ${role}`}>
                        {groupedRatees[role].map(ratee => (
                          <option key={ratee.id} value={ratee.id}>
                            {ratee.name || 'Unknown'} - {ratee.stream || 'All Streams'} ({ratee.email || 'No email'})
                          </option>
                        ))}
                      </optgroup>
                    ))}
                  </Form.Select>
                  {!isLoadingRatees && ratees.length === 0 && (
                    <div className="mt-2">
                      <small className="text-danger">
                        <i className="fas fa-info-circle me-1"></i>
                        No rating options available for your role.
                      </small>
                    </div>
                  )}
                </Card.Body>
              </Card>
            </Col>

            {needsPRLRecipient && (
              <Col md={6}>
                <Card className="h-100 border-0 glass-card">
                  <Card.Header className="bg-light py-3">
                    <h6 className="mb-0">
                      <i className="fas fa-paper-plane me-2 text-success"></i>
                      Send Rating To PRL
                      <Badge bg="success" className="ms-2 badge-glass">Required</Badge>
                    </h6>
                  </Card.Header>
                  <Card.Body>
                    <Form.Select 
                      name="recipient_id" 
                      value={formData.recipient_id} 
                      onChange={handleChange}
                      required
                      disabled={isLoadingRecipients || recipients.length === 0}
                      className="form-control-glass border-0"
                    >
                      <option value="">
                        {isLoadingRecipients 
                          ? '🔄 Loading PRLs...' 
                          : recipients.length === 0
                          ? 'No PRLs available'
                          : 'Select PRL to receive rating'
                        }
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
                    {!isLoadingRecipients && recipients.length === 0 && (
                      <div className="mt-2">
                        <small className="text-warning">
                          <i className="fas fa-exclamation-triangle me-1"></i>
                          No PRLs available for rating delivery.
                        </small>
                      </div>
                    )}
                  </Card.Body>
                </Card>
              </Col>
            )}
          </Row>

          <Card className="mb-4 border-0 glass-card">
            <Card.Header className="bg-light py-3">
              <h6 className="mb-0">
                <i className="fas fa-tag me-2 text-info"></i>
                Evaluation Category
              </h6>
            </Card.Header>
            <Card.Body>
              <Form.Select 
                name="category" 
                value={formData.category} 
                onChange={handleChange}
                className="form-control-glass border-0"
              >
                <option value="teaching">📚 Teaching Quality & Delivery</option>
                <option value="communication">💬 Communication Skills</option>
                <option value="support">🤝 Student Support & Guidance</option>
                <option value="professionalism">💼 Professionalism & Conduct</option>
                <option value="knowledge">🧠 Subject Knowledge & Expertise</option>
                <option value="overall">⭐ Overall Performance</option>
              </Form.Select>
            </Card.Body>
          </Card>

          <Card className="mb-4 border-0 glass-card">
            <Card.Header className="bg-light py-3">
              <h6 className="mb-0">
                <i className="fas fa-chart-line me-2 text-warning"></i>
                Performance Rating
                <Badge bg="warning" className="ms-2 badge-glass">Required</Badge>
              </h6>
            </Card.Header>
            <Card.Body>
              <div className="text-center">
                <div className="mb-3">
                  <div className="d-flex justify-content-between align-items-center mb-2">
                    {[1, 2, 3, 4, 5].map(score => (
                      <div key={score} className="text-center">
                        <div
                          className={`rating-circle ${formData.score >= score ? 'active' : ''} ${hoverScore >= score ? 'hover' : ''}`}
                          style={{
                            backgroundColor: formData.score >= score ? getScoreColor(score) : '#e9ecef',
                            border: `2px solid ${getScoreColor(score)}`,
                            transform: formData.score === score ? 'scale(1.1)' : 'scale(1)'
                          }}
                          onClick={() => handleScoreClick(score)}
                          onMouseEnter={() => setHoverScore(score)}
                          onMouseLeave={() => setHoverScore(0)}
                        >
                          {score}
                        </div>
                        <small className="text-muted d-block mt-1">{score}</small>
                      </div>
                    ))}
                  </div>
                  
                  <ProgressBar 
                    now={(formData.score / 5) * 100} 
                    className="mb-3"
                    style={{ height: '8px' }}
                    variant={formData.score >= 4 ? 'success' : formData.score >= 3 ? 'warning' : 'danger'}
                  />
                  
                  <div className="mb-3">
                    <Badge 
                      bg="light" 
                      text="dark" 
                      className="fs-6 px-3 py-2 border badge-glass"
                      style={{ 
                        borderColor: getScoreColor(formData.score),
                        color: getScoreColor(formData.score)
                      }}
                    >
                      <i className="fas fa-chart-bar me-2"></i>
                      {scoreLabels[formData.score]}
                    </Badge>
                  </div>
                </div>

                <div className="row text-start small">
                  <div className="col">
                    <div className="d-flex align-items-center mb-1">
                      <div className="rating-indicator bg-danger me-2"></div>
                      <span>1 - Poor</span>
                    </div>
                    <div className="d-flex align-items-center mb-1">
                      <div className="rating-indicator bg-warning me-2"></div>
                      <span>2 - Fair</span>
                    </div>
                  </div>
                  <div className="col">
                    <div className="d-flex align-items-center mb-1">
                      <div className="rating-indicator bg-info me-2"></div>
                      <span>3 - Good</span>
                    </div>
                    <div className="d-flex align-items-center mb-1">
                      <div className="rating-indicator bg-success me-2"></div>
                      <span>4 - Very Good</span>
                    </div>
                  </div>
                  <div className="col">
                    <div className="d-flex align-items-center mb-1">
                      <div className="rating-indicator bg-primary me-2"></div>
                      <span>5 - Excellent</span>
                    </div>
                  </div>
                </div>
              </div>
            </Card.Body>
          </Card>

          <Card className="mb-4 border-0 glass-card">
            <Card.Header className="bg-light py-3">
              <h6 className="mb-0">
                <i className="fas fa-comment-dots me-2 text-primary"></i>
                Detailed Feedback
                <Badge bg="primary" className="ms-2 badge-glass">Required</Badge>
              </h6>
            </Card.Header>
            <Card.Body>
              <Form.Group>
                <Form.Label className="fw-medium">Provide constructive feedback:</Form.Label>
                <Form.Control
                  as="textarea"
                  rows={5}
                  name="comment"
                  value={formData.comment}
                  onChange={handleChange}
                  placeholder="Please provide specific, constructive feedback about your experience. Include what worked well and areas for improvement..."
                  required
                  className="form-control-glass border-0"
                  style={{ minHeight: '120px' }}
                />
                <div className="d-flex justify-content-between align-items-center mt-2">
                  <Form.Text className="text-muted">
                    Minimum 10 characters required
                  </Form.Text>
                  <Badge 
                    bg={formData.comment.length >= 10 ? 'success' : 'secondary'} 
                    className="fs-12 badge-glass"
                  >
                    {formData.comment.length}/10
                  </Badge>
                </div>
              </Form.Group>
            </Card.Body>
          </Card>

          <Card className="border-0 glass-card">
            <Card.Body className="text-center p-4">
              <div className="mb-3">
                <Badge bg="primary" className="me-2 px-3 py-2 badge-glass">
                  <i className="fas fa-user me-1"></i>
                  Rater: {userDisplayName}
                </Badge>
                <Badge bg="secondary" className="me-2 px-3 py-2 badge-glass">
                  <i className="fas fa-id-card me-1"></i>
                  Role: {userDisplayRole}
                </Badge>
                <Badge bg="info" className="px-3 py-2 badge-glass">
                  <i className="fas fa-stream me-1"></i>
                  Stream: {userDisplayStream}
                </Badge>
              </div>

              <Button 
                type="submit" 
                className="btn-gradient"
                size="lg"
                disabled={isSubmitting || ratees.length === 0 || !safeUser.role || 
                         (needsPRLRecipient && !formData.recipient_id) ||
                         formData.comment.trim().length < 10}
              >
                {isSubmitting ? (
                  <>
                    <span className="spinner-border spinner-border-sm me-2" role="status"></span>
                    Submitting Evaluation...
                  </>
                ) : (
                  <>
                    <i className="fas fa-paper-plane me-2"></i>
                    Submit Performance Evaluation
                  </>
                )}
              </Button>

              {ratees.length === 0 && !isLoadingRatees && (
                <div className="mt-3">
                  <Alert variant="info" className="mb-0 border-0 alert-glass">
                    <i className="fas fa-info-circle me-2"></i>
                    <strong>No evaluation options available.</strong> There are no available users to evaluate for your current role ({userDisplayRole}).
                  </Alert>
                </div>
              )}

              {needsPRLRecipient && !formData.recipient_id && recipients.length > 0 && (
                <div className="mt-2">
                  <Alert variant="warning" className="mb-0 py-2 border-0 alert-glass">
                    <i className="fas fa-exclamation-triangle me-2"></i>
                    Please select a PRL recipient to deliver this evaluation.
                  </Alert>
                </div>
              )}

              {formData.comment.trim().length > 0 && formData.comment.trim().length < 10 && (
                <div className="mt-2">
                  <Alert variant="warning" className="mb-0 py-2 border-0 alert-glass">
                    <i className="fas fa-edit me-2"></i>
                    Please provide more detailed feedback (minimum 10 characters required).
                  </Alert>
                </div>
              )}
            </Card.Body>
          </Card>
        </Form>
      </Card.Body>

      <style jsx>{`
        .rating-circle {
          width: 50px;
          height: 50px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-weight: bold;
          color: white;
          cursor: pointer;
          transition: all 0.3s ease;
          font-size: 1.1rem;
        }
        .rating-circle:hover {
          transform: scale(1.15);
          box-shadow: 0 4px 8px rgba(0,0,0,0.2);
        }
        .rating-circle.active {
          box-shadow: 0 4px 12px rgba(0,0,0,0.3);
        }
        .rating-indicator {
          width: 12px;
          height: 12px;
          border-radius: 2px;
        }
        .fs-12 {
          font-size: 0.75rem;
        }
      `}</style>
    </Card>
  );
};

export default RatingForm;