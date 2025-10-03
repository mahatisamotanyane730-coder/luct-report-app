import React, { useState, useEffect } from 'react';
import { Form, Button, Table, Card, Alert, Badge, Row, Col, Modal, Spinner } from 'react-bootstrap';
import api from '../services/api';

const ClassManager = ({ user }) => {
  const [classes, setClasses] = useState([]);
  const [courses, setCourses] = useState([]);
  const [lecturers, setLecturers] = useState([]);
  const [formData, setFormData] = useState({ 
    name: '', 
    course_id: '', 
    venue: '', 
    scheduled_time: '', 
    lecturer_id: '', 
    total_students: ''
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingClass, setEditingClass] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingData, setIsLoadingData] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setIsLoadingData(true);
    setError('');
    try {
      console.log('🔄 Fetching ALL data for class management...');
      
      const [classesRes, coursesRes, lecturersRes] = await Promise.all([
        api.get('/classes/view').catch(err => {
          console.error('❌ Error fetching classes:', err);
          throw new Error('Failed to load classes: ' + (err.response?.data?.msg || err.message));
        }),
        api.get('/courses/view').catch(err => {
          console.error('❌ Error fetching courses:', err);
          throw new Error('Failed to load courses: ' + (err.response?.data?.msg || err.message));
        }),
        api.get('/courses/lecturers').catch(err => {
          console.error('❌ Error fetching lecturers:', err);
          throw new Error('Failed to load lecturers: ' + (err.response?.data?.msg || err.message));
        })
      ]);

      console.log('✅ ALL Data fetched successfully:', {
        classes: classesRes.data.length,
        courses: coursesRes.data.length,
        lecturers: lecturersRes.data.length
      });

      setClasses(classesRes.data);
      setCourses(coursesRes.data);
      setLecturers(lecturersRes.data);
      
    } catch (err) {
      console.error('❌ Error fetching data:', err);
      setError(err.message || 'Failed to load data. Please check if backend is running.');
    } finally {
      setIsLoadingData(false);
    }
  };

  const handleChange = e => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setError('');
  };

  const handleSubmit = async e => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setIsLoading(true);

    const requiredFields = ['name', 'course_id', 'venue', 'scheduled_time', 'lecturer_id', 'total_students'];
    const missingFields = requiredFields.filter(field => !formData[field]);
    
    if (missingFields.length > 0) {
      setError(`Please fill in all required fields: ${missingFields.join(', ')}`);
      setIsLoading(false);
      return;
    }

    if (formData.total_students < 1 || formData.total_students > 500) {
      setError('Total students must be between 1 and 500');
      setIsLoading(false);
      return;
    }

    try {
      const apiCall = editingClass 
        ? api.put(`/classes/update/${editingClass.id}`, formData)
        : api.post('/classes/add', formData);

      const response = await apiCall;
      setSuccess(response.data.msg);
      
      setFormData({ 
        name: '', 
        course_id: '', 
        venue: '', 
        scheduled_time: '', 
        lecturer_id: '', 
        total_students: ''
      });
      
      setEditingClass(null);
      setShowModal(false);
      
      await fetchData();
      
    } catch (err) {
      console.error('❌ Error saving class:', err);
      setError(err.response?.data?.msg || 'Failed to save class. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleEdit = (classItem) => {
    console.log('✏️ Editing class:', classItem);
    setEditingClass(classItem);
    setFormData({
      name: classItem.name,
      course_id: classItem.course_id.toString(),
      venue: classItem.venue,
      scheduled_time: classItem.scheduled_time,
      lecturer_id: classItem.lecturer_id.toString(),
      total_students: classItem.total_students.toString()
    });
    setShowModal(true);
  };

  const handleDelete = async (classId) => {
    if (window.confirm('Are you sure you want to delete this class? This action cannot be undone.')) {
      try {
        const response = await api.delete(`/classes/delete/${classId}`);
        setSuccess(response.data.msg);
        await fetchData();
      } catch (err) {
        console.error('❌ Error deleting class:', err);
        setError(err.response?.data?.msg || 'Failed to delete class');
      }
    }
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setEditingClass(null);
    setFormData({ 
      name: '', 
      course_id: '', 
      venue: '', 
      scheduled_time: '', 
      lecturer_id: '', 
      total_students: ''
    });
    setError('');
  };

  const formatTime = (timeString) => {
    if (!timeString) return 'Not set';
    try {
      const time = new Date(`2000-01-01T${timeString}`);
      return time.toLocaleTimeString('en-US', { 
        hour: '2-digit', 
        minute: '2-digit',
        hour12: true 
      });
    } catch (e) {
      return timeString;
    }
  };

  const getAllLecturers = () => {
    return lecturers.map(lecturer => (
      <option key={lecturer.id} value={lecturer.id}>
        👤 {lecturer.name} - {lecturer.email} ({lecturer.stream})
      </option>
    ));
  };

  if (isLoadingData) {
    return (
      <Card className="mb-4">
        <Card.Body className="text-center py-5">
          <Spinner animation="border" variant="primary" className="mb-3" />
          <h5>Loading ALL Class Data from Database...</h5>
          <p className="text-muted">Fetching courses, lecturers, and classes</p>
        </Card.Body>
      </Card>
    );
  }

  return (
    <div className="fade-in">
      <Card className="mb-4 glass-card">
        <Card.Header className="text-white" style={{background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', borderRadius: '15px 15px 0 0'}}>
          <h5 className="mb-0">
            <i className="fas fa-chalkboard-teacher me-2"></i>
            Class Management - ALL DATA
          </h5>
          <small>View and assign classes using ALL courses and lecturers from database</small>
        </Card.Header>
        <Card.Body>
          {error && (
            <Alert variant="danger" dismissible onClose={() => setError('')} className="alert-glass">
              <strong>Error:</strong> {error}
              <Button variant="outline-danger" size="sm" className="ms-2" onClick={fetchData}>
                Retry Loading Data
              </Button>
            </Alert>
          )}
          {success && <Alert variant="success" dismissible onClose={() => setSuccess('')} className="alert-glass">{success}</Alert>}

          <div className="d-flex justify-content-between align-items-center mb-4">
            <div>
              <h6 className="mb-1">Database Overview</h6>
              <small className="text-muted">
                Total Classes: <Badge bg="primary" className="badge-glass">{classes.length}</Badge> • 
                Available Courses: <Badge bg="info" className="badge-glass">{courses.length}</Badge> • 
                Registered Lecturers: <Badge bg="warning" className="badge-glass">{lecturers.length}</Badge>
              </small>
            </div>
            <Button 
              className="btn-gradient" 
              onClick={() => setShowModal(true)}
            >
              <i className="fas fa-plus me-1"></i>
              Assign New Class
            </Button>
          </div>

          {courses.length === 0 && (
            <Alert variant="warning" className="alert-glass">
              <i className="fas fa-exclamation-triangle me-2"></i>
              <strong>No courses found in database.</strong> You can still assign classes, but you need to add courses first in the Courses tab.
            </Alert>
          )}

          {lecturers.length === 0 && (
            <Alert variant="warning" className="alert-glass">
              <i className="fas fa-exclamation-triangle me-2"></i>
              <strong>No lecturers found in database.</strong> Make sure lecturers are registered in the system with role 'lecturer'.
            </Alert>
          )}

          <Table striped bordered hover responsive className="table-custom">
            <thead className="bg-light">
              <tr>
                <th>Class Name</th>
                <th>Course</th>
                <th>Lecturer</th>
                <th>Venue</th>
                <th>Schedule Time</th>
                <th>Students</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {classes.length === 0 ? (
                <tr>
                  <td colSpan="7" className="text-center text-muted py-4">
                    <i className="fas fa-inbox fa-2x mb-2 d-block"></i>
                    No classes found in database. Click "Assign New Class" to create the first one.
                  </td>
                </tr>
              ) : (
                classes.map(classItem => (
                  <tr key={classItem.id}>
                    <td className="fw-bold">{classItem.name}</td>
                    <td>
                      <div>
                        <Badge bg="dark" className="mb-1 badge-glass">{classItem.course_code}</Badge>
                        <div className="fw-bold small">{classItem.course_name}</div>
                        <Badge bg="info" className="mt-1 badge-glass">{classItem.course_stream}</Badge>
                      </div>
                    </td>
                    <td>
                      <div>
                        <strong>{classItem.lecturer_name}</strong>
                        <div className="text-muted small">{classItem.lecturer_email}</div>
                      </div>
                    </td>
                    <td>
                      <Badge bg="secondary" className="fs-6 badge-glass">
                        <i className="fas fa-map-marker-alt me-1"></i>
                        {classItem.venue}
                      </Badge>
                    </td>
                    <td>
                      <div className="text-muted small">
                        <i className="fas fa-clock me-1"></i>
                        {formatTime(classItem.scheduled_time)}
                      </div>
                    </td>
                    <td>
                      <Badge bg="warning" className="fs-6 badge-glass">
                        <i className="fas fa-users me-1"></i>
                        {classItem.total_students}
                      </Badge>
                    </td>
                    <td>
                      <div className="btn-group">
                        <Button
                          variant="outline-primary"
                          size="sm"
                          onClick={() => handleEdit(classItem)}
                          title="Edit Class"
                          className="border-0"
                        >
                          <i className="fas fa-edit"></i>
                        </Button>
                        <Button
                          variant="outline-danger"
                          size="sm"
                          onClick={() => handleDelete(classItem.id)}
                          title="Delete Class"
                          className="border-0"
                        >
                          <i className="fas fa-trash"></i>
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </Table>
        </Card.Body>
      </Card>

      <Modal show={showModal} onHide={handleCloseModal} size="lg" className="modal-glass">
        <Modal.Header closeButton className="text-white" style={{background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', borderRadius: '20px 20px 0 0'}}>
          <Modal.Title>
            <i className="fas fa-chalkboard-teacher me-2"></i>
            {editingClass ? 'Edit Class Assignment' : 'Assign New Class to Lecturer'}
          </Modal.Title>
        </Modal.Header>
        <Form onSubmit={handleSubmit}>
          <Modal.Body>
            {error && <Alert variant="danger" className="alert-glass">{error}</Alert>}
            
            <Row>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>
                    Class Name <Badge bg="danger" className="badge-glass">Required</Badge>
                  </Form.Label>
                  <Form.Control 
                    name="name" 
                    value={formData.name} 
                    onChange={handleChange}
                    placeholder="e.g., BIT-3A Web Development Lab, DIT-2B Database Class"
                    required 
                    className="form-control-glass"
                  />
                </Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>
                    Select Course <Badge bg="danger" className="badge-glass">Required</Badge>
                  </Form.Label>
                  <Form.Select 
                    name="course_id" 
                    value={formData.course_id} 
                    onChange={handleChange}
                    required
                    className="form-control-glass"
                  >
                    <option value="">Choose from ALL available courses...</option>
                    {courses.length === 0 ? (
                      <option value="" disabled>No courses found in database</option>
                    ) : (
                      courses.map(course => (
                        <option key={course.id} value={course.id}>
                          {course.code} - {course.name} ({course.stream})
                        </option>
                      ))
                    )}
                  </Form.Select>
                  <Form.Text className="text-muted">
                    {courses.length} courses found in database
                  </Form.Text>
                </Form.Group>
              </Col>
            </Row>

            <Row>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>
                    Assign to Lecturer <Badge bg="danger" className="badge-glass">Required</Badge>
                  </Form.Label>
                  <Form.Select 
                    name="lecturer_id" 
                    value={formData.lecturer_id} 
                    onChange={handleChange}
                    required
                    className="form-control-glass"
                  >
                    <option value="">Select from ALL registered lecturers...</option>
                    {lecturers.length === 0 ? (
                      <option value="" disabled>No lecturers found in database</option>
                    ) : (
                      getAllLecturers()
                    )}
                  </Form.Select>
                  <Form.Text className="text-muted">
                    {lecturers.length} lecturers found in database from ALL streams
                  </Form.Text>
                </Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>
                    Venue <Badge bg="danger" className="badge-glass">Required</Badge>
                  </Form.Label>
                  <Form.Control 
                    name="venue" 
                    value={formData.venue} 
                    onChange={handleChange}
                    placeholder="e.g., Lab 4, Room 201, Lecture Hall B"
                    required 
                    className="form-control-glass"
                  />
                </Form.Group>
              </Col>
            </Row>

            <Row>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>
                    Class Time <Badge bg="danger" className="badge-glass">Required</Badge>
                  </Form.Label>
                  <Form.Control 
                    type="time" 
                    name="scheduled_time" 
                    value={formData.scheduled_time} 
                    onChange={handleChange}
                    required 
                    className="form-control-glass"
                  />
                </Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>
                    Total Students <Badge bg="danger" className="badge-glass">Required</Badge>
                  </Form.Label>
                  <Form.Control 
                    type="number" 
                    name="total_students" 
                    value={formData.total_students} 
                    onChange={handleChange}
                    min="1"
                    max="500"
                    placeholder="e.g., 45"
                    required 
                    className="form-control-glass"
                  />
                </Form.Group>
              </Col>
            </Row>

            <Alert variant="info" className="alert-glass">
              <h6>Database Status:</h6>
              <div><strong>Courses:</strong> {courses.length} found (showing ALL from courses table)</div>
              <div><strong>Lecturers:</strong> {lecturers.length} found (showing ALL regardless of stream)</div>
              <div><strong>Classes:</strong> {classes.length} found</div>
            </Alert>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" onClick={handleCloseModal} disabled={isLoading} className="border-0">
              Cancel
            </Button>
            <Button className="btn-gradient" type="submit" disabled={isLoading}>
              {isLoading ? (
                <>
                  <Spinner animation="border" size="sm" className="me-2" />
                  {editingClass ? 'Updating...' : 'Assigning...'}
                </>
              ) : (
                <>
                  <i className="fas fa-check me-1"></i>
                  {editingClass ? 'Update Class' : 'Assign Class'}
                </>
              )}
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>
    </div>
  );
};

export default ClassManager;