import React, { useState } from 'react';
import { apiClient } from '../../api/client';

export default function ChatInterface() {
  const [messages, setMessages] = useState([{ role: 'assistant', content: 'Hello! I am your AI financial advisor. How can I help you today?' }]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

  const sendMessage = async (e) => {
    e.preventDefault();
    const userMessage = input.trim();
    if (!userMessage) return;

    const newMessages = [...messages, { role: 'user', content: userMessage }];
    setMessages(newMessages);
    setInput('');
    setLoading(true);

    try {
      const response = await apiClient.post('/chat/', {
        message: userMessage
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
    <div className="glass-panel animate-fade-in" style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div style={{ padding: '1.5rem', borderBottom: '1px solid var(--border-color)', borderTopLeftRadius: 'var(--radius-lg)', borderTopRightRadius: 'var(--radius-lg)' }}>
        <h2 style={{ color: 'var(--primary-color)' }}>AI Financial Advisor</h2>
        <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>Ask about your budget, spending habits, or exchange rates.</p>
      </div>
      
      <div style={{ flex: 1, padding: '1.5rem', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        {messages.map((msg, idx) => (
          <div key={idx} style={{ alignSelf: msg.role === 'user' ? 'flex-end' : 'flex-start', maxWidth: '80%' }}>
            <div style={{
              background: msg.role === 'user' ? 'var(--primary-color)' : 'rgba(255,255,255,0.05)',
              color: msg.role === 'user' ? 'var(--ink-950)' : 'var(--text-primary)',
              padding: '1rem',
              borderRadius: '1rem',
              borderBottomRightRadius: msg.role === 'user' ? '0' : '1rem',
              borderBottomLeftRadius: msg.role === 'assistant' ? '0' : '1rem',
              border: msg.role === 'assistant' ? '1px solid var(--border-color)' : 'none',
              boxShadow: 'var(--shadow-sm)'
            }}>
              {msg.content}
            </div>
          </div>
        ))}
        {loading && <div style={{ alignSelf: 'flex-start', padding: '1rem', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-color)', borderRadius: '1rem', color: 'var(--text-secondary)' }}>Thinking...</div>}
      </div>
      
      <div style={{ padding: '1rem', borderTop: '1px solid var(--border-color)' }}>
        <form onSubmit={sendMessage} style={{ display: 'flex', gap: '0.5rem' }}>
          <input 
            type="text" 
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type your message..." 
            style={{ flex: 1, padding: '0.75rem 1rem', borderRadius: 'var(--radius-full)', border: '1px solid var(--border-color)', outline: 'none', background: 'transparent', color: 'var(--text-primary)' }}
          />
          <button type="submit" className="btn btn-primary" style={{ borderRadius: 'var(--radius-full)', padding: '0 1.5rem' }} disabled={loading}>
            Send
          </button>
        </form>
      </div>
    </div>
  );
}
