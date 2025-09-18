package com.chatapp.websocket;

import java.util.*;
import java.util.concurrent.ConcurrentHashMap;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.socket.handler.TextWebSocketHandler;

import com.chatapp.model.ChatMessage;
import com.chatapp.service.ChatService;
import com.fasterxml.jackson.databind.ObjectMapper;

@Component
public class ChatWebSocketHandler extends TextWebSocketHandler {

    @Autowired
    private ChatService chatService;

    private final Map<String, WebSocketSession> sessions = new ConcurrentHashMap<>();
    private final Map<String, Set<String>> roomSessions = new ConcurrentHashMap<>();
    private final ObjectMapper objectMapper = new ObjectMapper();

    private String getUserId(WebSocketSession session) {
        return session.getId(); // Simplified user ID retrieval
    }

    @Override
    public void afterConnectionEstablished(WebSocketSession session) throws Exception {
        String userId = getUserId(session);
        sessions.put(userId, session);
    }

    @Override
    protected void handleTextMessage(WebSocketSession session, TextMessage message) throws Exception {
        try {
            ChatMessage chatMessage = objectMapper.readValue(message.getPayload(), ChatMessage.class);

            // Add session to room mapping
            String roomId = chatMessage.getRoomId();
            roomSessions.computeIfAbsent(roomId, k -> new HashSet<>()).add(getUserId(session));

            // Send message through Kafka
            chatService.sendMessage(chatMessage);

        } catch (Exception e) {
            session.sendMessage(new TextMessage("{\"error\":\"Failed to process message\"}"));
        }
    }

    @Override
    public void afterConnectionClosed(WebSocketSession session, CloseStatus status) throws Exception {
        String userId = getUserId(session);
        sessions.remove(userId);
        roomSessions.values().forEach(set -> set.remove(userId));
    }

    public void broadcastToRoom(String roomId, ChatMessage message) {
        Set<String> roomUsers = roomSessions.get(roomId);
        if (roomUsers != null) {
            roomUsers.forEach(userId -> {
                WebSocketSession session = sessions.get(userId);
                if (session != null && session.isOpen()) {
                    try {
                        session.sendMessage(new TextMessage(objectMapper.writeValueAsString(message)));
                    } catch (Exception e) {
                        // Handle send failure
                    }
                }
            });
        }
    }
}
