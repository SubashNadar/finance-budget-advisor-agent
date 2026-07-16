import { renderHook, act } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import useIsMobile from './useIsMobile';

function mockMatchMedia(initialMatches) {
  let listener;
  const mql = {
    matches: initialMatches,
    addEventListener: (_event, cb) => {
      listener = cb;
    },
    removeEventListener: vi.fn(),
  };
  window.matchMedia = vi.fn().mockReturnValue(mql);
  return {
    fireChange(matches) {
      mql.matches = matches;
      listener?.({ matches });
    },
  };
}

describe('useIsMobile', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('returns true when the media query already matches', () => {
    mockMatchMedia(true);
    const { result } = renderHook(() => useIsMobile(880));
    expect(result.current).toBe(true);
  });

  it('returns false when the media query does not match', () => {
    mockMatchMedia(false);
    const { result } = renderHook(() => useIsMobile(880));
    expect(result.current).toBe(false);
  });

  it('updates when the viewport crosses the breakpoint', () => {
    const media = mockMatchMedia(false);
    const { result } = renderHook(() => useIsMobile(880));
    expect(result.current).toBe(false);

    act(() => media.fireChange(true));
    expect(result.current).toBe(true);
  });
});
