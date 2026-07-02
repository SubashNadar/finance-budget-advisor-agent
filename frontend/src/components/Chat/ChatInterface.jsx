import React, { useState } from 'react';
import { apiClient } from '../../api/client';

export default function ChatInterface() {
  const [messages, setMessages] = useState([{ role: 'assistant', content: 'Hello! I am your AI financial advisor. How can I help you today?' }]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

  const sendMessage = async (e) => {
    e.preventDefault();
    if (!input.trim()) return;

    const newMessages = [...messages, { role: 'user', content: input }];
    setMessages(newMessages);
    setInput('');
    setLoading(true);

    try {
      const response = await apiClient.post('/chat/', {
        messages: newMessages,
        session_id: 'default-session' // In a real app, generate a unique session ID
      });
      
      setMessages([...newMessages, { role: 'assistant', content: response.data.response }]);
    } catch (error) {
      console.error("Chat error:", error);
      setMessages([...newMessages, { role: 'assistant', content: 'Sorry, I encountered an error while processing your request.' }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="glass-panel animate-fade-in" style={{ display: 'flex', flexDirection: 'column', height: '100%', background: 'rgba(255,255,255,0.85)' }}>
      <div style={{ padding: '1.5rem', borderBottom: '1px solid var(--border-color)', background: 'rgba(255,255,255,0.5)', borderTopLeftRadius: '1rem', borderTopRightRadius: '1rem' }}>
        <h2 style={{ color: 'var(--primary-color)' }}>AI Financial Advisor</h2>
        <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>Ask about your budget, spending habits, or exchange rates.</p>
      </div>
      
      <div style={{ flex: 1, padding: '1.5rem', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        {messages.map((msg, idx) => (
          <div key={idx} style={{ alignSelf: msg.role === 'user' ? 'flex-end' : 'flex-start', maxWidth: '80%' }}>
            <div style={{
              background: msg.role === 'user' ? 'var(--primary-color)' : 'white',
              color: msg.role === 'user' ? 'white' : 'var(--text-primary)',
              padding: '1rem',
              borderRadius: '1rem',
              borderBottomRightRadius: msg.role === 'user' ? '0' : '1rem',
              borderBottomLeftRadius: msg.role === 'assistant' ? '0' : '1rem',
              boxShadow: 'var(--shadow-sm)'
            }}>
              {msg.content}
            </div>
          </div>
        ))}
        {loading && <div style={{ alignSelf: 'flex-start', padding: '1rem', background: 'white', borderRadius: '1rem', color: 'var(--text-secondary)' }}>Thinking...</div>}
      </div>
      
      <div style={{ padding: '1rem', borderTop: '1px solid var(--border-color)', background: 'rgba(255,255,255,0.5)', borderBottomLeftRadius: '1rem', borderBottomRightRadius: '1rem' }}>
        <form onSubmit={sendMessage} style={{ display: 'flex', gap: '0.5rem' }}>
          <input 
            type="text" 
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type your message..." 
            style={{ flex: 1, padding: '0.75rem 1rem', borderRadius: 'var(--radius-full)', border: '1px solid var(--border-color)', outline: 'none' }}
          />
          <button type="submit" className="btn btn-primary" style={{ borderRadius: 'var(--radius-full)', padding: '0 1.5rem' }} disabled={loading}>
            Send
          </button>
        </form>
      </div>
    </div>
  );
}
