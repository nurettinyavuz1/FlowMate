/**
 * Chatbot.test.js - Chatbot component testleri
 */

import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Chatbot from '../components/Chatbot';

// Mock API
jest.mock('../api/flowmate', () => ({
  analyzeSentiment: jest.fn(),
  sendChatMessage: jest.fn(),
}));

describe('Chatbot Component', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    localStorage.clear();
  });

  test('renders chatbot correctly', () => {
    render(<Chatbot />);
    
    expect(screen.getByText('🤖 FlowMate Asistan')).toBeInTheDocument();
    expect(screen.getByText('Size nasıl yardımcı olabilirim?')).toBeInTheDocument();
  });

  test('opens and closes chatbot', async () => {
    const user = userEvent.setup();
    render(<Chatbot />);
    
    // Initially closed
    expect(screen.queryByText('Mesajınızı yazın...')).not.toBeInTheDocument();
    
    // Open chatbot
    const openButton = screen.getByRole('button');
    await user.click(openButton);
    
    expect(screen.getByText('Mesajınızı yazın...')).toBeInTheDocument();
    
    // Close chatbot
    const closeButton = screen.getByText('✕');
    await user.click(closeButton);
    
    expect(screen.queryByText('Mesajınızı yazın...')).not.toBeInTheDocument();
  });

  test('sends message correctly', async () => {
    const { sendChatMessage, analyzeSentiment } = require('../api/flowmate');
    sendChatMessage.mockResolvedValue({ reply: 'Test response' });
    analyzeSentiment.mockResolvedValue({ label: 'mutlu', score: 0.8 });
    
    const user = userEvent.setup();
    render(<Chatbot />);
    
    // Open chatbot
    const openButton = screen.getByRole('button');
    await user.click(openButton);
    
    // Type message
    const input = screen.getByPlaceholderText('Mesajınızı yazın...');
    await user.type(input, 'Merhaba');
    
    // Send message
    const sendButton = screen.getByText('Gönder');
    await user.click(sendButton);
    
    expect(sendChatMessage).toHaveBeenCalledWith('Merhaba', expect.any(Object), expect.any(Object));
    expect(screen.getByText('Merhaba')).toBeInTheDocument();
  });

  test('shows loading state when sending message', async () => {
    const { sendChatMessage } = require('../api/flowmate');
    sendChatMessage.mockImplementation(() => new Promise(resolve => setTimeout(() => resolve({ reply: 'Test response' }), 1000)));
    
    const user = userEvent.setup();
    render(<Chatbot />);
    
    // Open chatbot
    const openButton = screen.getByRole('button');
    await user.click(openButton);
    
    // Type and send message
    const input = screen.getByPlaceholderText('Mesajınızı yazın...');
    await user.type(input, 'Test message');
    
    const sendButton = screen.getByText('Gönder');
    await user.click(sendButton);
    
    expect(screen.getByText('Yazıyor...')).toBeInTheDocument();
    
    await waitFor(() => {
      expect(screen.getByText('Test response')).toBeInTheDocument();
    });
  });

  test('handles empty message', async () => {
    const user = userEvent.setup();
    render(<Chatbot />);
    
    // Open chatbot
    const openButton = screen.getByRole('button');
    await user.click(openButton);
    
    // Try to send empty message
    const sendButton = screen.getByText('Gönder');
    await user.click(sendButton);
    
    // Should not send empty message
    expect(screen.queryByText('')).not.toBeInTheDocument();
  });

  test('clears chat history', async () => {
    const user = userEvent.setup();
    render(<Chatbot />);
    
    // Open chatbot
    const openButton = screen.getByRole('button');
    await user.click(openButton);
    
    // Clear history
    const clearButton = screen.getByText('🗑️ Temizle');
    await user.click(clearButton);
    
    expect(screen.getByText('Konuşma geçmişi temizlendi. Yeni başlangıç! 🌟')).toBeInTheDocument();
    expect(localStorage.getItem('flowmate-chat-history')).toBeNull();
  });

  test('saves messages to localStorage', async () => {
    const { sendChatMessage } = require('../api/flowmate');
    sendChatMessage.mockResolvedValue({ reply: 'Test response' });
    
    const user = userEvent.setup();
    render(<Chatbot />);
    
    // Open chatbot
    const openButton = screen.getByRole('button');
    await user.click(openButton);
    
    // Send message
    const input = screen.getByPlaceholderText('Mesajınızı yazın...');
    await user.type(input, 'Test message');
    
    const sendButton = screen.getByText('Gönder');
    await user.click(sendButton);
    
    await waitFor(() => {
      const savedHistory = localStorage.getItem('flowmate-chat-history');
      expect(savedHistory).toContain('Test message');
      expect(savedHistory).toContain('Test response');
    });
  });

  test('loads messages from localStorage', () => {
    const savedMessages = [
      { from: 'bot', text: 'Welcome message', timestamp: new Date().toISOString() },
      { from: 'user', text: 'User message', timestamp: new Date().toISOString() }
    ];
    
    localStorage.setItem('flowmate-chat-history', JSON.stringify(savedMessages));
    
    render(<Chatbot />);
    
    expect(screen.getByText('Welcome message')).toBeInTheDocument();
    expect(screen.getByText('User message')).toBeInTheDocument();
  });

  test('shows suggested questions when chat is empty', () => {
    render(<Chatbot />);
    
    // Open chatbot
    const openButton = screen.getByRole('button');
    fireEvent.click(openButton);
    
    expect(screen.getByText('💡 Hızlı sorular:')).toBeInTheDocument();
    expect(screen.getByText('Bugün enerjim nasıl olmalı?')).toBeInTheDocument();
  });

  test('handles suggested question click', async () => {
    const user = userEvent.setup();
    render(<Chatbot />);
    
    // Open chatbot
    const openButton = screen.getByRole('button');
    await user.click(openButton);
    
    // Click suggested question
    const suggestedQuestion = screen.getByText('Bugün enerjim nasıl olmalı?');
    await user.click(suggestedQuestion);
    
    const input = screen.getByPlaceholderText('Mesajınızı yazın...');
    expect(input.value).toBe('Bugün enerjim nasıl olmalı?');
  });

  test('handles API error gracefully', async () => {
    const { sendChatMessage } = require('../api/flowmate');
    sendChatMessage.mockRejectedValue(new Error('API Error'));
    
    const user = userEvent.setup();
    render(<Chatbot />);
    
    // Open chatbot
    const openButton = screen.getByRole('button');
    await user.click(openButton);
    
    // Send message
    const input = screen.getByPlaceholderText('Mesajınızı yazın...');
    await user.type(input, 'Test message');
    
    const sendButton = screen.getByText('Gönder');
    await user.click(sendButton);
    
    await waitFor(() => {
      expect(screen.getByText('Bir hata oldu, tekrar dener misin?')).toBeInTheDocument();
    });
  });
});
