import { describe, expect, it } from 'vitest';
import {
  assertTransition,
  canCancel,
  canComplete,
  canEditInfo,
  canEditResult,
  canStart,
  canTransition,
} from '@/features/sessions/lib/state-machine';

describe('canTransition', () => {
  it('cho phép scheduled → live', () => {
    expect(canTransition('scheduled', 'live')).toBe(true);
  });

  it('cho phép scheduled → cancelled', () => {
    expect(canTransition('scheduled', 'cancelled')).toBe(true);
  });

  it('cho phép live → completed', () => {
    expect(canTransition('live', 'completed')).toBe(true);
  });

  it('chặn scheduled → completed (bỏ qua LIVE)', () => {
    expect(canTransition('scheduled', 'completed')).toBe(false);
  });

  it('chặn live → cancelled', () => {
    expect(canTransition('live', 'cancelled')).toBe(false);
  });

  it('chặn completed → live', () => {
    expect(canTransition('completed', 'live')).toBe(false);
  });

  it('completed và cancelled là trạng thái cuối', () => {
    expect(canTransition('completed', 'completed')).toBe(false);
    expect(canTransition('cancelled', 'scheduled')).toBe(false);
  });
});

describe('canStart / canComplete / canCancel', () => {
  it('canStart chỉ đúng khi scheduled', () => {
    expect(canStart('scheduled')).toBe(true);
    expect(canStart('live')).toBe(false);
    expect(canStart('completed')).toBe(false);
  });

  it('canComplete chỉ đúng khi live', () => {
    expect(canComplete('live')).toBe(true);
    expect(canComplete('scheduled')).toBe(false);
    expect(canComplete('completed')).toBe(false);
  });

  it('canCancel chỉ đúng khi scheduled', () => {
    expect(canCancel('scheduled')).toBe(true);
    expect(canCancel('live')).toBe(false);
    expect(canCancel('cancelled')).toBe(false);
  });
});

describe('canEditInfo / canEditResult', () => {
  it('canEditInfo chỉ đúng khi scheduled', () => {
    expect(canEditInfo('scheduled')).toBe(true);
    expect(canEditInfo('live')).toBe(false);
    expect(canEditInfo('completed')).toBe(false);
    expect(canEditInfo('cancelled')).toBe(false);
  });

  it('canEditResult chỉ đúng khi completed', () => {
    expect(canEditResult('completed')).toBe(true);
    expect(canEditResult('live')).toBe(false);
    expect(canEditResult('scheduled')).toBe(false);
  });
});

describe('assertTransition', () => {
  it('không throw khi transition hợp lệ', () => {
    expect(() => assertTransition('scheduled', 'live')).not.toThrow();
  });

  it('throw Error tiếng Việt khi transition không hợp lệ', () => {
    expect(() => assertTransition('scheduled', 'completed')).toThrow(
      'Chuyển trạng thái không hợp lệ: scheduled → completed',
    );
  });
});
