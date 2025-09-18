
package com.chatapp.service;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;

import com.chatapp.model.ChatMessage;
import com.chatapp.repository.ChatMessageRepository;
import org.springframework.kafka.core.KafkaTemplate;

@Service
public class ChatService {

    @Autowired
    private KafkaTemplate<String, ChatMessage> kafkaTemplate;

    @Autowired
    private ChatMessageRepository messageRepository;

    private static final String CHAT_TOPIC = "chat-messages";

    public void sendMessage(ChatMessage message) {
        try {
            // Save to database for persistence
            messageRepository.save(message);

            // Send to Kafka topic (room-specific)
            String topicKey = message.getRoomId();
            kafkaTemplate.send(CHAT_TOPIC, topicKey, message);

        } catch (Exception e) {
            throw new RuntimeException("Failed to send message", e);
        }
    }

    public List<ChatMessage> getChatHistory(String roomId, int limit) {
        return messageRepository.findByRoomIdOrderByTimestampDesc(roomId, PageRequest.of(0, limit));
    }
}
