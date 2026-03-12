/**
 * PlanCreator.test.js - PlanCreator component testleri
 */

import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import PlanCreator from '../pages/PlanCreator';

// Mock API
jest.mock('../api/flowmate', () => ({
  getPlan: jest.fn(),
}));

describe('PlanCreator Component', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    localStorage.clear();
  });

  test('renders plan creator correctly', () => {
    render(<PlanCreator />);
    
    expect(screen.getByText('Günlük Planını Oluştur')).toBeInTheDocument();
    expect(screen.getByText('Enerji Seviyeniz')).toBeInTheDocument();
    expect(screen.getByText('Ruh Haliniz')).toBeInTheDocument();
  });

  test('energy slider works correctly', async () => {
    const user = userEvent.setup();
    render(<PlanCreator />);
    
    const energySlider = screen.getByRole('slider', { name: /enerji/i });
    expect(energySlider).toBeInTheDocument();
    
    await user.click(energySlider);
    await user.keyboard('{ArrowRight}');
    
    expect(energySlider.value).toBe('6');
  });

  test('mood selection works correctly', async () => {
    const user = userEvent.setup();
    render(<PlanCreator />);
    
    const happyMood = screen.getByText('Mutlu');
    expect(happyMood).toBeInTheDocument();
    
    await user.click(happyMood);
    expect(happyMood).toHaveClass('selected');
  });

  test('generate plan button is disabled without energy and mood', () => {
    render(<PlanCreator />);
    
    const generateButton = screen.getByText('Plan Oluştur');
    expect(generateButton).toBeDisabled();
  });

  test('generate plan button is enabled with energy and mood', async () => {
    const user = userEvent.setup();
    render(<PlanCreator />);
    
    // Set energy
    const energySlider = screen.getByRole('slider', { name: /enerji/i });
    await user.click(energySlider);
    await user.keyboard('{ArrowRight}');
    
    // Select mood
    const happyMood = screen.getByText('Mutlu');
    await user.click(happyMood);
    
    const generateButton = screen.getByText('Plan Oluştur');
    expect(generateButton).not.toBeDisabled();
  });

  test('shows loading state when generating plan', async () => {
    const { getPlan } = require('../api/flowmate');
    getPlan.mockImplementation(() => new Promise(resolve => setTimeout(() => resolve({ plan: 'Test plan' }), 1000)));
    
    const user = userEvent.setup();
    render(<PlanCreator />);
    
    // Set energy and mood
    const energySlider = screen.getByRole('slider', { name: /enerji/i });
    await user.click(energySlider);
    await user.keyboard('{ArrowRight}');
    
    const happyMood = screen.getByText('Mutlu');
    await user.click(happyMood);
    
    // Generate plan
    const generateButton = screen.getByText('Plan Oluştur');
    await user.click(generateButton);
    
    expect(screen.getByText('Plan Oluşturuluyor...')).toBeInTheDocument();
    
    // Wait for completion
    await waitFor(() => {
      expect(screen.getByText('Test plan')).toBeInTheDocument();
    });
  });

  test('handles API error gracefully', async () => {
    const { getPlan } = require('../api/flowmate');
    getPlan.mockImplementation(() => Promise.reject(new Error('API Error')));
    
    const user = userEvent.setup();
    render(<PlanCreator />);
    
    // Set energy and mood
    const energySlider = screen.getByRole('slider', { name: /enerji/i });
    await user.click(energySlider);
    await user.keyboard('{ArrowRight}');
    
    const happyMood = screen.getByText('Mutlu');
    await user.click(happyMood);
    
    // Generate plan
    const generateButton = screen.getByText('Plan Oluştur');
    await user.click(generateButton);
    
    await waitFor(() => {
      expect(screen.getByText(/hata/i)).toBeInTheDocument();
    });
  });

  test('saves plan to localStorage', async () => {
    const { getPlan } = require('../api/flowmate');
    getPlan.mockResolvedValue({ 
      plan: 'Test plan',
      energy: 5,
      mood: 'mutlu'
    });
    
    const user = userEvent.setup();
    render(<PlanCreator />);
    
    // Set energy and mood
    const energySlider = screen.getByRole('slider', { name: /enerji/i });
    await user.click(energySlider);
    await user.keyboard('{ArrowRight}');
    
    const happyMood = screen.getByText('Mutlu');
    await user.click(happyMood);
    
    // Generate plan
    const generateButton = screen.getByText('Plan Oluştur');
    await user.click(generateButton);
    
    await waitFor(() => {
      expect(localStorage.getItem('flowmate-saved-plan')).toContain('Test plan');
    });
  });

  test('loads saved plan from localStorage', () => {
    const savedPlan = {
      plan: 'Saved test plan',
      energy: 7,
      mood: 'üretken',
      timestamp: new Date().toISOString()
    };
    
    localStorage.setItem('flowmate-saved-plan', JSON.stringify(savedPlan));
    
    render(<PlanCreator />);
    
    expect(screen.getByText('Kayıtlı Planınız')).toBeInTheDocument();
    expect(screen.getByText('Saved test plan')).toBeInTheDocument();
  });

  test('clears saved plan', async () => {
    const savedPlan = {
      plan: 'Saved test plan',
      energy: 7,
      mood: 'üretken',
      timestamp: new Date().toISOString()
    };
    
    localStorage.setItem('flowmate-saved-plan', JSON.stringify(savedPlan));
    
    const user = userEvent.setup();
    render(<PlanCreator />);
    
    const clearButton = screen.getByText('Planı Temizle');
    await user.click(clearButton);
    
    expect(localStorage.getItem('flowmate-saved-plan')).toBeNull();
    expect(screen.queryByText('Kayıtlı Planınız')).not.toBeInTheDocument();
  });
});
