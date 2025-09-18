import React, { useState, useEffect, useRef } from 'react';
import SockJS from 'sockjs-client';
import { Client as Stomp } from '@stomp/stompjs';

function App() {
  const [connected, setConnected] = useState(false);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  // Generate senderId and senderName once per session
  const [senderId] = useState(() => `user-${Math.random().toString(36).substring(7)}`);
  const [senderName] = useState(() => `User${Math.floor(Math.random() * 100)}`);
  const [otherTyping, setOtherTyping] = useState(false);
  const typingTimeout = useRef(null);
  const stompClient = useRef(null);
  const messagesEndRef = useRef(null); // Ref to scroll to bottom

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    // Simulate receiving a join message for the current user (e.g., from backend after user joins room)
    const joinMessage = {
      senderName: "System",
      content: "You have joined the chat!",
      type: "JOIN",
      timestamp: new Date().toISOString()
    };
    setMessages(prevMessages => [...prevMessages, joinMessage]);

    stompClient.current = new Stomp({
      webSocketFactory: () => new SockJS('http://192.168.1.89:8080/chat'),
      onConnect: () => {
        setConnected(true);
        console.log('Connected to WebSocket');
        stompClient.current.subscribe('/topic/public', messageOutput => {
          const message = JSON.parse(messageOutput.body);
          setMessages(prevMessages => [...prevMessages, message]);
        });
        // Typing indicator subscription
        stompClient.current.subscribe('/topic/typing', typingOutput => {
          const typingMsg = JSON.parse(typingOutput.body);
          if (typingMsg.senderId !== senderId) {
            setOtherTyping(true);
            if (typingTimeout.current) clearTimeout(typingTimeout.current);
            typingTimeout.current = setTimeout(() => setOtherTyping(false), 2000);
          }
        });
      },
      onStompError: (frame) => {
        console.error('STOMP error:', frame);
        setConnected(false);
        const errorMessage = {
          senderName: "System",
          content: "STOMP error occurred.",
          type: "ERROR",
          timestamp: new Date().toISOString()
        };
        setMessages(prevMessages => [...prevMessages, errorMessage]);
      },
      onWebSocketError: (event) => {
        console.error('WebSocket connection error:', event);
        setConnected(false);
        const errorMessage = {
          senderName: "System",
          content: "Could not connect to chat server. Please ensure backend is running.",
          type: "ERROR",
          timestamp: new Date().toISOString()
        };
        setMessages(prevMessages => [...prevMessages, errorMessage]);
      }
    });
    stompClient.current.activate();
    return () => {
      if (stompClient.current && stompClient.current.connected) {
        stompClient.current.disconnect(() => {
          console.log("Disconnected from WebSocket");
        });
      }
    };
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const sendMessage = () => {
    if (stompClient.current && stompClient.current.connected && input.trim()) {
      const chatMessage = {
        senderId,
        senderName,
        roomId: "general",
        content: input.trim(),
        type: 'CHAT'
      };
      stompClient.current.publish({
        destination: '/app/chat.sendMessage',
        body: JSON.stringify(chatMessage)
      });
      setInput('');
    }
  };

  // Typing indicator: broadcast typing event
  const handleInputChange = (e) => {
    setInput(e.target.value);
    if (stompClient.current && stompClient.current.connected) {
      stompClient.current.publish({
        destination: '/app/chat.typing',
        body: JSON.stringify({ senderId, senderName })
      });
    }
  };

  return (
    <div className="chat-app-container">
      <div className="chat-header">
        <h2>Modern Chat App</h2>
        <span className={connected ? "status-indicator connected" : "status-indicator disconnected"}>
          {connected ? "Online" : "Offline"}
        </span>
      </div>
      <div className="chat-messages-container">
        {messages.map((msg, index) => {
          // Determine if this message is from the current user
          const isSelf = msg.senderId && msg.senderId === senderId;
          return (
            <div
              key={index}
              className={`chat-message${isSelf ? ' self' : ''} ${msg.type === 'JOIN' ? 'join-message' : msg.type === 'ERROR' ? 'error-message' : ''}`}
            >
              {msg.senderName && <span className="message-sender">{msg.senderName}:</span>}
              <span className="message-content">{msg.content}</span>
              <span className="message-timestamp">{new Date(msg.timestamp).toLocaleTimeString()}</span>
            </div>
          );
        })}
        <div ref={messagesEndRef} />
      </div>
      <div className="chat-input-area">
        <input
          type="text"
          className="message-input"
          value={input}
          onChange={handleInputChange}
          onKeyPress={e => e.key === 'Enter' ? sendMessage() : null}
          placeholder={connected ? "Type your message..." : "Connecting..."}
          disabled={!connected}
        />
        <button
          className="send-button"
          onClick={sendMessage}
          disabled={!connected || !input.trim()}
        >
          Send
        </button>
        {otherTyping && (
          <div className="typing-indicator">Someone is typing...</div>
        )}
      </div>
    </div>
  );
}

export default App;
