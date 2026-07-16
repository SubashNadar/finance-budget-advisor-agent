import '@testing-library/jest-dom';

// jsdom doesn't implement ResizeObserver; recharts' <ResponsiveContainer> needs it.
class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}
global.ResizeObserver = ResizeObserverStub;

// jsdom's getBoundingClientRect always returns zeros, so <ResponsiveContainer> measures
// a 0x0 box and never renders its chart children. Give every element a stand-in size.
Element.prototype.getBoundingClientRect = () => ({
  width: 400,
  height: 300,
  top: 0,
  left: 0,
  bottom: 300,
  right: 400,
  x: 0,
  y: 0,
  toJSON() {},
});
