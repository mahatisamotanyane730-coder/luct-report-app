import React, { useState } from 'react';
import { Form, Button, Card, Alert } from 'react-bootstrap';
import api from '../services/api';

const FeedbackForm = ({ reportId, onFeedbackSubmitted }) => {
  const [content, setContent] = useState('');
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!content.trim()) {
      setMessage('Please enter feedback content');
      return;
    }

    setIsSubmitting(true);
    setMessage('');

    try {
      const response = await api.post('/feedback/submit', { 
        report_id: reportId, 
        content: content.trim() 
      });
      
      setMessage('✅ Feedback submitted successfully!');
      setContent(''); // Clear form
      
      // Notify parent component to refresh feedback
      if (onFeedbackSubmitted) {
        onFeedbackSubmitted();
      }
    } catch (error) {
      console.error('Feedback submission error:', error);
      setMessage('❌ Failed to submit feedback: ' + 
        (error.response?.data?.msg || error.message || 'Unknown error'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Card className="mt-2">
      <Card.Body>
        <h6>💬 Add Feedback</h6>
        <Form onSubmit={handleSubmit}>
          <Form.Group className="mb-2">
            <Form.Control 
              as="textarea" 
              rows={2}
              placeholder="Enter your feedback for this report..."
              value={content}
              onChange={(e) => setContent(e.target.value)}
              disabled={isSubmitting}
            />
          </Form.Group>
          
          {message && (
            <Alert variant={message.includes('✅') ? 'success' : 'danger'} className="py-2">
              <small>{message}</small>
            </Alert>
          )}
          
          <Button 
            type="submit" 
            size="sm" 
            disabled={isSubmitting || !content.trim()}
          >
            {isSubmitting ? 'Submitting...' : 'Submit Feedback'}
          </Button>
        </Form>
      </Card.Body>
    </Card>
  );
};

export default FeedbackForm;