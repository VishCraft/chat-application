package com.chatapp.controller;

import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.SendTo;
import org.springframework.stereotype.Controller;
import com.chatapp.model.ChatMessage;

@Controller
public class ChatTypingController {
    @MessageMapping("/chat.typing")
    @SendTo("/topic/typing")
    public ChatMessage typing(ChatMessage typingMessage) {
        return typingMessage;
    }
}

