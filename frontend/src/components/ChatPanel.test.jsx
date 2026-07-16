import { useState } from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import ChatPanel from './ChatPanel';

const { sendChatMessage } = vi.hoisted(() => ({
  sendChatMessage: vi.fn(),
}));

vi.mock('../api/financeApi', () => ({
  sendChatMessage,
  getAccessDeniedMessage: vi.fn(() => null),
}));

describe('ChatPanel', () => {
  beforeEach(() => {
    sendChatMessage.mockReset();
    sendChatMessage.mockResolvedValue({ response: 'Thanks!', suggestions: [] });
  });

  it('refreshes the dashboard after a message is sent', async () => {
    const onMessageSent = vi.fn();

    function Wrapper() {
      const [messages, setMessages] = useState([]);
      return (
        <ChatPanel messages={messages} setMessages={setMessages} onMessageSent={onMessageSent} />
      );
    }

    render(<Wrapper />);

    fireEvent.change(screen.getByPlaceholderText(/spent/i), {
      target: { value: 'I spent 450 today' },
    });
    fireEvent.click(screen.getByRole('button', { name: /send message/i }));

    await waitFor(() => expect(sendChatMessage).toHaveBeenCalledWith('I spent 450 today'));
    await waitFor(() => expect(onMessageSent).toHaveBeenCalledOnce());
    expect(await screen.findByText('Thanks!')).toBeInTheDocument();
  });

  it('renders suggestion chips and sends the chip text on click', async () => {
    sendChatMessage.mockResolvedValueOnce({
      response: 'Got it.',
      suggestions: ['How much did I spend this month?', 'Can I afford a new laptop?'],
    });
    sendChatMessage.mockResolvedValueOnce({ response: 'Thanks!', suggestions: [] });

    function Wrapper() {
      const [messages, setMessages] = useState([]);
      return <ChatPanel messages={messages} setMessages={setMessages} />;
    }

    render(<Wrapper />);

    fireEvent.change(screen.getByPlaceholderText(/spent/i), {
      target: { value: 'Hello' },
    });
    fireEvent.click(screen.getByRole('button', { name: /send message/i }));

    const chip = await screen.findByRole('button', {
      name: 'How much did I spend this month?',
    });

    fireEvent.click(chip);

    await waitFor(() =>
      expect(sendChatMessage).toHaveBeenCalledWith('How much did I spend this month?')
    );
    expect(await screen.findByText('Thanks!')).toBeInTheDocument();
  });
});
