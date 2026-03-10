import { useState, useRef, useEffect } from 'react';
import axios from 'axios';
import './App.css';
import Spline from '@splinetool/react-spline';

function App() {
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState([]);
  const [isThinking, setIsThinking] = useState(false);
  const messagesEndRef = useRef(null);

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isThinking]);

  const clearSession = async () => {
    try {
        await axios.post('http://127.0.0.1:8000/reset'); // Calls the new endpoint
        setMessages([]); // Clears the UI
    } catch (e) {
        console.error("Failed to reset history:", e);
    }
};

  const sendMessage = async (text = input) => {
    if (!text.trim()) return;
    const userMsg = { text: text, sender: 'user' };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setIsThinking(true);

    try {
      const response = await axios.post('http://127.0.0.1:8000/chat', { user_input: text });
      const data = JSON.parse(response.data);
      setMessages((prev) => [...prev, { ...data, sender: 'ai' }]);
    } catch (e) {
      console.error(e);
      setMessages((prev) => [...prev, { ai_response: "Error connecting to backend.", sender: 'ai' }]);
    } finally {
      setIsThinking(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    
    <div className="app-container">
      <div className="left-panel">
        {/* Spline Background Container */}
        <div className="spline-bg">
          <Spline scene="https://prod.spline.design/0clKQMTgPlXnJTPv/scene.splinecode" />
        </div>

        {/* Your existing content */}
        <div className="content-overlay">
          <h1>MiniDxO</h1>
          <p>The Transparent Diagnostician</p>
          <button className="clear-button" onClick={() => setMessages([])}>Clear Session</button>
        </div>
      </div>
      <div className="right-panel">
        {/* Constrained height set here */}
        <div className="chat-window" style={{ maxWidth: '70vw', overflowY: 'auto' }}>
          {messages.map((m, i) => (
            <div key={i} className={`message ${m.sender}`}>
              <p>{m.ai_response || m.text}</p>
              {m.reasoning && (
                <div className="reasoning-box">
                  <strong>Reasoning:</strong> {m.reasoning}<br/>
                  <small><em>Source: {m.citation}</em></small>
                </div>
              )}
            </div>
          ))}
          {isThinking && <div className="message ai">Thinking...</div>}
          <div ref={messagesEndRef} />
        </div>
        <div className="input-area">
          <textarea 
            value={input} 
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Type your symptoms..."
            rows="1" // Start with one line
          />
          <button onClick={() => sendMessage()}>Send</button>
        </div>
      </div>
    </div>
  );
}
export default App;