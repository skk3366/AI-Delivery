import { describe, it, expect } from 'vitest';
import { canTransition } from '../utils/orderStatus.js';

describe('Order Status Flow', () => {
  it('should allow sequential forward transitions', () => {
    expect(canTransition('pending_payment', 'paid')).toBe(true);
    expect(canTransition('paid', 'accepted')).toBe(true);
    expect(canTransition('accepted', 'preparing')).toBe(true);
    expect(canTransition('preparing', 'delivering')).toBe(true);
    expect(canTransition('delivering', 'completed')).toBe(true);
  });

  it('should allow cancellation from pending_payment', () => {
    expect(canTransition('pending_payment', 'cancelled')).toBe(true);
  });

  it('should allow cancellation from paid', () => {
    expect(canTransition('paid', 'cancelled')).toBe(true);
  });

  it('should reject invalid transitions', () => {
    expect(canTransition('completed', 'paid')).toBe(false);
    expect(canTransition('completed', 'cancelled')).toBe(false);
    expect(canTransition('accepted', 'cancelled')).toBe(false);
    expect(canTransition('delivering', 'paid')).toBe(false);
    expect(canTransition('cancelled', 'paid')).toBe(false);
    expect(canTransition('pending_payment', 'accepted')).toBe(false);
  });
});
