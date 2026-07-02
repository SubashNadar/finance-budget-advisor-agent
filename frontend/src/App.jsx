import React from 'react';
import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom';
import Dashboard from './pages/Dashboard';
import ChatInterface from './components/Chat/ChatInterface';
import './styles/design-system.css';

function App() {
  return (
    <Router>
      <div className="app-container">
        <aside className="glass-panel" style={{ width: '250px', margin: '1rem', padding: '1rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <h2 style={{ color: 'white', marginBottom: '2rem' }}>FinAdvisor AI</h2>
          <nav style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <Link to="/" className="btn" style={{ background: 'rgba(255,255,255,0.2)', color: 'white', textAlign: 'left', justifyContent: 'flex-start' }}>Dashboard</Link>
            <Link to="/chat" className="btn btn-primary" style={{ textAlign: 'left', justifyContent: 'flex-start' }}>Chat with AI</Link>
          </nav>
        </aside>
        
        <main style={{ flex: 1, padding: '1rem', overflowY: 'auto' }}>
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/chat" element={<ChatInterface />} />
          </Routes>
        </main>
      </div>
    </Router>
  );
}

export default App;
