/**
 * API.test.js - API functions testleri
 */

import { getPlan, sendChatMessage, analyzeSentiment } from '../api/flowmate';

// Mock fetch
global.fetch = jest.fn();

describe('API Functions', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    localStorage.clear();
  });

  describe('getPlan', () => {
    test('successfully generates plan', async () => {
      const mockResponse = {
        plan: 'Test plan',
        energy: 5,
        mood: 'mutlu'
      };

      fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse
      });

      const result = await getPlan(5, 'mutlu');
      
      expect(result).toEqual(mockResponse);
      expect(fetch).toHaveBeenCalledWith(
        expect.stringContaining('/ai-plan'),
        expect.objectContaining({
          method: 'POST',
          body: JSON.stringify({ energy: 5, mood: 'mutlu' })
        })
      );
    });

    test('handles API error', async () => {
      fetch.mockResolvedValueOnce({
        ok: false,
        json: async () => ({ error: 'API Error' })
      });

      await expect(getPlan(5, 'mutlu')).rejects.toThrow('API Error');
    });

    test('falls back to legacy endpoint', async () => {
      // First call fails
      fetch.mockResolvedValueOnce({
        ok: false,
        json: async () => ({ error: 'API Error' })
      });

      // Second call succeeds
      const mockResponse = {
        plan: 'Fallback plan',
        energy: 5,
        mood: 'mutlu'
      };

      fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse
      });

      const result = await getPlan(5, 'mutlu');
      
      expect(result).toEqual(mockResponse);
      expect(fetch).toHaveBeenCalledTimes(2);
    });
  });

  describe('sendChatMessage', () => {
    test('successfully sends message', async () => {
      const mockResponse = {
        reply: 'Test response',
        plan_modification: null
      };

      fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse
      });

      const result = await sendChatMessage('Hello', { mood: 'happy' });
      
      expect(result).toEqual(mockResponse);
      expect(fetch).toHaveBeenCalledWith(
        expect.stringContaining('/chat'),
        expect.objectContaining({
          method: 'POST',
          body: JSON.stringify({ message: 'Hello', ml_context: { mood: 'happy' } })
        })
      );
    });

    test('falls back to legacy endpoint', async () => {
      // First call fails
      fetch.mockResolvedValueOnce({
        ok: false,
        json: async () => ({ error: 'API Error' })
      });

      // Second call succeeds
      const mockResponse = {
        reply: 'Fallback response'
      };

      fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse
      });

      const result = await sendChatMessage('Hello');
      
      expect(result).toEqual(mockResponse);
      expect(fetch).toHaveBeenCalledTimes(2);
    });
  });

  describe('analyzeSentiment', () => {
    test('successfully analyzes sentiment', async () => {
      const mockResponse = {
        label: 'mutlu',
        score: 0.8,
        confidence: 0.9
      };

      fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse
      });

      const result = await analyzeSentiment('I am happy today');
      
      expect(result).toEqual(mockResponse);
      expect(fetch).toHaveBeenCalledWith(
        expect.stringContaining('/sentiment'),
        expect.objectContaining({
          method: 'POST',
          body: JSON.stringify({ text: 'I am happy today' })
        })
      );
    });

    test('falls back to legacy endpoint', async () => {
      // First call fails
      fetch.mockResolvedValueOnce({
        ok: false,
        json: async () => ({ error: 'API Error' })
      });

      // Second call succeeds
      const mockResponse = {
        label: 'mutlu',
        score: 0.8
      };

      fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse
      });

      const result = await analyzeSentiment('Happy');
      
      expect(result).toEqual(mockResponse);
      expect(fetch).toHaveBeenCalledTimes(2);
    });
  });

  describe('Error Handling', () => {
    test('handles network error', async () => {
      fetch.mockRejectedValueOnce(new Error('Network Error'));

      await expect(getPlan(5, 'mutlu')).rejects.toThrow('Network Error');
    });

    test('handles invalid JSON response', async () => {
      fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => {
          throw new Error('Invalid JSON');
        }
      });

      const result = await getPlan(5, 'mutlu');
      expect(result).toEqual({});
    });
  });

  describe('Authentication', () => {
    test('includes auth token when available', async () => {
      localStorage.setItem('flowmate-token', 'test-token');
      
      fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ plan: 'Test plan' })
      });

      await getPlan(5, 'mutlu');
      
      expect(fetch).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          headers: expect.objectContaining({
            'Authorization': 'Bearer test-token'
          })
        })
      );
    });

    test('works without auth token', async () => {
      fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ plan: 'Test plan' })
      });

      await getPlan(5, 'mutlu');
      
      expect(fetch).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          headers: expect.not.objectContaining({
            'Authorization': expect.any(String)
          })
        })
      );
    });
  });
});
