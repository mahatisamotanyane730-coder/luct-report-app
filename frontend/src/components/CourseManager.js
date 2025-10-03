import React, { useState, useEffect } from 'react';
import { Form, Button, Table, Card, Alert, Badge, Row, Col, Modal, Spinner } from 'react-bootstrap';
import api from '../services/api';

const CourseManager = ({ user }) => {
  const [courses, setCourses] = useState([]);
  const [formData, setFormData] = useState({ 
    name: '', 
    code: '', 
    stream: ''
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingCourse, setEditingCourse] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingCourses, setIsLoadingCourses] = useState(true);

  useEffect(() => {
    fetchCourses();
  }, []);

  const fetchCourses = () => {
    setIsLoadingCourses(true);
    setError('');
    console.log('🔄 Fetching courses from /courses/view endpoint...');
    
    api.get('/courses/view')
      .then(res => {
        console.log('✅ Courses fetched successfully:', res.data);
        console.log('📊 Number of courses:', res.data.length);
        setCourses(res.data);
        setIsLoadingCourses(false);
      })
      .catch(err => {
        console.error('❌ Error fetching courses:', err);
        setError('Failed to load courses: ' + (err.response?.data?.msg || err.message || 'Unknown error'));
        setIsLoadingCourses(false);
        setCourses([]);
      });
  };

  const handleChange = e => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setError('');
  };

  const handleSubmit = e => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setIsLoading(true);

    if (!formData.name || !formData.code || !formData.stream) {
      setError('Course name, code, and stream are required');
      setIsLoading(false);
      return;
    }

    console.log('🔄 Submitting course:', formData);

    const apiCall = editingCourse 
      ? api.put(`/courses/update/${editingCourse.id}`, formData)
      : api.post('/courses/add', formData);

    apiCall
      .then(res => {
        console.log('✅ Course saved successfully:', res.data);
        setSuccess(res.data.msg);
        setFormData({ 
          name: '', 
          code: '', 
          stream: ''
        });
        setEditingCourse(null);
        setShowModal(false);
        fetchCourses();
      })
      .catch(err => {
        console.error('❌ Error saving course:', err);
        setError(err.response?.data?.msg || 'Failed to save course. Please check console for details.');
      })
      .finally(() => {
        setIsLoading(false);
      });
  };

  const handleEdit = (course) => {
    console.log('✏️ Editing course:', course);
    setEditingCourse(course);
    setFormData({
      name: course.name,
      code: course.code,
      stream: course.stream
    });
    setShowModal(true);
  };

  const handleDelete = (courseId) => {
    if (window.confirm('Are you sure you want to delete this course?')) {
      console.log('🗑️ Deleting course ID:', courseId);
      
      api.delete(`/courses/delete/${courseId}`)
        .then(res => {
          console.log('✅ Course deleted successfully:', res.data);
          setSuccess(res.data.msg);
          fetchCourses();
        })
        .catch(err => {
          console.error('❌ Error deleting course:', err);
          setError(err.response?.data?.msg || 'Failed to delete course. Please check console for details.');
        });
    }
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setEditingCourse(null);
    setFormData({ 
      name: '', 
      code: '', 
      stream: ''
    });
    setError('');
  };

  if (isLoadingCourses) {
    return (
      <Card className="mb-4">
        <Card.Body className="text-center py-5">
          <Spinner animation="border" variant="primary" className="mb-3" />
          <h5>Loading Courses from Database...</h5>
          <p className="text-muted">Fetching course data from /courses/view</p>
        </Card.Body>
      </Card>
    );
  }

  return (
    <div className="fade-in">
      <Card className="mb-4 glass-card">
        <Card.Header className="text-white" style={{background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', borderRadius: '15px 15px 0 0'}}>
          <h5 className="mb-0">
            <i className="fas fa-book me-2"></i>
            Course Management
          </h5>
          <small>Add and manage academic courses</small>
        </Card.Header>
        <Card.Body>
          {error && (
            <Alert variant="danger" dismissible onClose={() => setError('')} className="alert-glass">
              <strong>Error:</strong> {error}
              <Button variant="outline-danger" size="sm" className="ms-2" onClick={fetchCourses}>
                Retry Loading Courses
              </Button>
            </Alert>
          )}
          {success && <Alert variant="success" dismissible onClose={() => setSuccess('')} className="alert-glass">{success}</Alert>}

          <div className="d-flex justify-content-between align-items-center mb-3">
            <div>
              <h6 className="mb-1">Database Status</h6>
              <small className="text-muted">
                Total Courses: <Badge bg="primary" className="badge-glass">{courses.length}</Badge>
                {courses.length > 0 && (
                  <span className="ms-2">
                    Streams: <Badge bg="info" className="badge-glass">{[...new Set(courses.map(c => c.stream))].join(', ')}</Badge>
                  </span>
                )}
              </small>
            </div>
            <Button 
              className="btn-gradient" 
              onClick={() => setShowModal(true)}
              disabled={!['prl', 'pl'].includes(user.role)}
            >
              <i className="fas fa-plus me-1"></i>
              Add New Course
              {!['prl', 'pl'].includes(user.role) && (
                <small className="d-block">(PRL/PL only)</small>
              )}
            </Button>
          </div>

          {!['prl', 'pl'].includes(user.role) && (
            <Alert variant="warning" className="alert-glass">
              <i className="fas fa-info-circle me-2"></i>
              <strong>View Only Mode:</strong> You can view courses but only PRL and PL roles can add, edit, or delete courses.
            </Alert>
          )}

          {courses.length === 0 ? (
            <Alert variant="info" className="alert-glass">
              <i className="fas fa-info-circle me-2"></i>
              <strong>No courses found in database.</strong> 
              {['prl', 'pl'].includes(user.role) 
                ? ' Click "Add New Course" to create the first course.'
                : ' Please contact PRL or PL to add courses.'
              }
            </Alert>
          ) : (
            <Table striped bordered hover responsive className="table-custom">
              <thead className="bg-light">
                <tr>
                  <th>Code</th>
                  <th>Course Name</th>
                  <th>Stream</th>
                  <th>PL ID</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {courses.map(course => (
                  <tr key={course.id}>
                    <td>
                      <Badge bg="dark" className="fs-6 badge-glass">{course.code}</Badge>
                    </td>
                    <td className="fw-bold">{course.name}</td>
                    <td>
                      <Badge bg="info" className="badge-glass">{course.stream}</Badge>
                    </td>
                    <td>
                      <Badge bg="secondary" className="badge-glass">{course.pl_id || 'N/A'}</Badge>
                    </td>
                    <td>
                      <div className="btn-group">
                        <Button
                          variant="outline-primary"
                          size="sm"
                          onClick={() => handleEdit(course)}
                          title="Edit Course"
                          disabled={!['prl', 'pl'].includes(user.role)}
                          className="border-0"
                        >
                          <i className="fas fa-edit"></i>
                        </Button>
                        <Button
                          variant="outline-danger"
                          size="sm"
                          onClick={() => handleDelete(course.id)}
                          title="Delete Course"
                          disabled={!['prl', 'pl'].includes(user.role)}
                          className="border-0"
                        >
                          <i className="fas fa-trash"></i>
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </Card.Body>
      </Card>

      <Modal show={showModal} onHide={handleCloseModal} size="lg" className="modal-glass">
        <Modal.Header closeButton className="text-white" style={{background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', borderRadius: '20px 20px 0 0'}}>
          <Modal.Title>
            <i className="fas fa-book me-2"></i>
            {editingCourse ? 'Edit Course' : 'Add New Course'}
          </Modal.Title>
        </Modal.Header>
        <Form onSubmit={handleSubmit}>
          <Modal.Body>
            {error && <Alert variant="danger" className="alert-glass">{error}</Alert>}
            
            <Row>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Course Name *</Form.Label>
                  <Form.Control 
                    name="name" 
                    value={formData.name} 
                    onChange={handleChange}
                    placeholder="e.g., Web Application Development"
                    required 
                    className="form-control-glass"
                  />
                </Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Course Code *</Form.Label>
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

            <Row>
              <Col md={12}>
                <Form.Group className="mb-3">
                  <Form.Label>Stream *</Form.Label>
                  <Form.Select 
                    name="stream" 
                    value={formData.stream} 
                    onChange={handleChange}
                    required
                    className="form-control-glass"
                  >
                    <option value="">Select Stream</option>
                    <option value="IT">Information Technology</option>
                    <option value="IS">Information Systems</option>
                    <option value="CS">Computer Science</option>
                    <option value="SE">Software Engineering</option>
                    <option value="DS">Data Science</option>
                    <option value="CY">Cyber Security</option>
                  </Form.Select>
                </Form.Group>
              </Col>
            </Row>

            <Alert variant="info" className="alert-glass">
              <h6>Database Information:</h6>
              <div><strong>Your courses table has columns:</strong> id, name, code, stream, pl_id</div>
              <div><strong>API Endpoint:</strong> {editingCourse ? `PUT /courses/update/${editingCourse.id}` : 'POST /courses/add'}</div>
            </Alert>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" onClick={handleCloseModal} disabled={isLoading} className="border-0">
              Cancel
            </Button>
            <Button 
              className="btn-gradient" 
              type="submit" 
              disabled={isLoading || !['prl', 'pl'].includes(user.role)}
            >
              {isLoading ? (
                <>
                  <span className="spinner-border spinner-border-sm me-2"></span>
                  {editingCourse ? 'Updating...' : 'Saving...'}
                </>
              ) : (
                <>
                  <i className="fas fa-check me-1"></i>
                  {editingCourse ? 'Update Course' : 'Add Course'}
                </>
              )}
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>
    </div>
  );
};

export default CourseManager;