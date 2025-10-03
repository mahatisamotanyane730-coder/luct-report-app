// LoginForm.js - Updated with professional styling
import React, { useState } from 'react';
import { Form, Button, Container, Card, Tabs, Tab, Alert } from 'react-bootstrap';
import api from '../services/api';

const LoginForm = ({ setUser }) => {
  const [key, setKey] = useState('login');
  const [loginData, setLoginData] = useState({ username: '', password: '' });
  const [registerData, setRegisterData] = useState({ username: '', password: '', role: '', stream: '', email: '' });
  const [message, setMessage] = useState('');

  return (
    <div className="login-container">
      <Container>
        <div className="login-card" style={{ maxWidth: '500px', margin: '0 auto' }}>
          <div className="text-center mb-4">
            <h2 className="fw-bold text-gradient">🎓 LUCT Portal</h2>
            <p className="text-muted">Academic Management System</p>
          </div>

          <Tabs activeKey={key} onSelect={k => setKey(k)} className="mb-3 nav-tabs-custom">
            <Tab eventKey="login" title="🔐 Login">
              {message && <Alert variant="info" className="border-0">{message}</Alert>}
              <Form onSubmit={async (e) => {
                e.preventDefault();
                try {
                  const res = await api.post('/auth/login', loginData);
                  localStorage.setItem('token', res.data.token);
                  setUser(res.data.user);
                  setMessage('Login successful!');
                } catch (err) {
                  setMessage(err.response?.data?.msg || 'Login failed');
                }
              }}>
                <Form.Group className="mb-3">
                  <Form.Label>Username</Form.Label>
                  <Form.Control
                    type="text"
                    name="username"
                    value={loginData.username}
                    onChange={e => setLoginData({ ...loginData, [e.target.name]: e.target.value })}
                    required
                    className="border-0 shadow-sm"
                  />
                </Form.Group>
                <Form.Group className="mb-3">
                  <Form.Label>Password</Form.Label>
                  <Form.Control
                    type="password"
                    name="password"
                    value={loginData.password}
                    onChange={e => setLoginData({ ...loginData, [e.target.name]: e.target.value })}
                    required
                    className="border-0 shadow-sm"
                  />
                </Form.Group>
                <Button type="submit" className="btn-gradient w-100 py-2">
                  Login to Portal
                </Button>
              </Form>
            </Tab>

            <Tab eventKey="register" title="👤 Register">
              {message && <Alert variant="info" className="border-0">{message}</Alert>}
              <Form onSubmit={async (e) => {
                e.preventDefault();
                try {
                  const res = await api.post('/auth/register', registerData);
                  setMessage(`Registration successful! You can now login as "${res.data.user.username}"`);
                  setKey('login');
                  setRegisterData({ username: '', password: '', role: '', stream: '', email: '' });
                } catch (err) {
                  setMessage(err.response?.data?.msg || 'Registration failed');
                }
              }}>
                <Form.Group className="mb-3">
                  <Form.Label>Username</Form.Label>
                  <Form.Control
                    type="text"
                    name="username"
                    value={registerData.username}
                    onChange={e => setRegisterData({ ...registerData, [e.target.name]: e.target.value })}
                    required
                    className="border-0 shadow-sm"
                  />
                </Form.Group>
                <Form.Group className="mb-3">
                  <Form.Label>Password</Form.Label>
                  <Form.Control
                    type="password"
                    name="password"
                    value={registerData.password}
                    onChange={e => setRegisterData({ ...registerData, [e.target.name]: e.target.value })}
                    required
                    className="border-0 shadow-sm"
                  />
                </Form.Group>
                <Form.Group className="mb-3">
                  <Form.Label>Role</Form.Label>
                  <Form.Select
                    name="role"
                    value={registerData.role}
                    onChange={e => setRegisterData({ ...registerData, [e.target.name]: e.target.value })}
                    required
                    className="border-0 shadow-sm"
                  >
                    <option value="">Select Role</option>
                    <option value="lecturer">Lecturer</option>
                    <option value="student">Student</option>
                    <option value="prl">PRL</option>
                    <option value="pl">Program Leader</option>
                    <option value="fmg">Faculty Management</option>
                  </Form.Select>
                </Form.Group>
                <Form.Group className="mb-3">
                  <Form.Label>Stream</Form.Label>
                  <Form.Select
                    name="stream"
                    value={registerData.stream}
                    onChange={e => setRegisterData({ ...registerData, [e.target.name]: e.target.value })}
                    className="border-0 shadow-sm"
                  >
                    <option value="">Select Stream</option>
                    <option value="IT">Information Technology</option>
                    <option value="IS">Information Systems</option>
                    <option value="CS">Computer Science</option>
                    <option value="SE">Software Engineering</option>
                  </Form.Select>
                </Form.Group>
                <Form.Group className="mb-3">
                  <Form.Label>Email</Form.Label>
                  <Form.Control
                    type="email"
                    name="email"
                    value={registerData.email}
                    onChange={e => setRegisterData({ ...registerData, [e.target.name]: e.target.value })}
                    className="border-0 shadow-sm"
                  />
                </Form.Group>
                <Button type="submit" className="btn-gradient w-100 py-2">
                  Create Account
                </Button>
              </Form>
            </Tab>
          </Tabs>
        </div>
      </Container>
    </div>
  );
};

export default LoginForm;