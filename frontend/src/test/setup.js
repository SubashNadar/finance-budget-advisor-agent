import '@testing-library/jest-dom';

// jsdom doesn't implement ResizeObserver; recharts' <ResponsiveContainer> needs it.
class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}
global.ResizeObserver = ResizeObserverStub;
