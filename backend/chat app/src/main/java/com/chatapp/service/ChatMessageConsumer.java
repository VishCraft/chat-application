
package com.chatapp.service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Service;

import com.chatapp.model.ChatMessage;
import com.chatapp.websocket.ChatWebSocketHandler;

@Service
public class ChatMessageConsumer {

    @Autowired
    private ChatWebSocketHandler webSocketHandler;

    @KafkaListener(topics = "chat-messages", groupId = "chat-consumer-group")
    public void consume(ChatMessage message) {
        // Broadcast message to all users in the room via WebSocket
        webSocketHandler.broadcastToRoom(message.getRoomId(), message);
    }
}
