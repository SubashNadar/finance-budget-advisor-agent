import { useRef, useEffect, useState } from "react";
import { Send } from "lucide-react";
import { sendChatMessage, getAccessDeniedMessage } from "../api/financeApi";
import Spinner from "./Spinner";
import BudgetRecommendations from "./BudgetRecommendations";

export default function ChatPanel({ messages, setMessages, onMessageSent }) {
  const [input, setInput] = useState("");
  const [pending, setPending] = useState(false);
  const scrollRef = useRef(null);

  useEffect(() => {
    scrollRef.current?.scrollTo?.({
      top: scrollRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [messages, pending]);

  async function sendText(text) {
    if (!text || pending) return;

    const userMsg = { id: `u${Date.now()}`, role: "user", content: text };
    setMessages((m) => [...m, userMsg]);
    setInput("");
    setPending(true);

    try {
      const { response, suggestions } = await sendChatMessage(text);
      setMessages((m) => [
        ...m,
        { id: `a${Date.now()}`, role: "agent", content: response, suggestions },
      ]);
      // The agent may have silently written an expense/investment/goal as a tool
      // call side effect - refetch the dashboard so it doesn't go stale until reload.
      onMessageSent?.();
    } catch (error) {
      const accessDeniedMessage = getAccessDeniedMessage(error);
      if (!accessDeniedMessage) console.error("Chat error:", error);
      setMessages((m) => [
        ...m,
        {
          id: `a${Date.now()}`,
          role: "agent",
          content: accessDeniedMessage || "Sorry, I couldn't respond right now.",
        },
      ]);
    } finally {
      setPending(false);
    }
  }

  function handleSend() {
    sendText(input.trim());
  }

  function handleKeyDown(e) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  }

  const lastMessage = messages[messages.length - 1];
  const showSuggestions =
    !pending &&
    lastMessage?.role === "agent" &&
    lastMessage.suggestions?.length > 0;

  return (
    <div style={styles.wrap}>
      <div style={styles.center}>
        <div style={styles.thread} ref={scrollRef}>
          {messages.map((m) =>
            m.role === "budget" ? (
              <div key={m.id} style={styles.budgetCard}>
                <BudgetRecommendations recommendation={m.recommendation} />
              </div>
            ) : (
              <div
                key={m.id}
                style={{
                  ...styles.bubbleRow,
                  justifyContent: m.role === "user" ? "flex-end" : "flex-start",
                }}
              >
                <div
                  style={{
                    ...styles.bubble,
                    ...(m.role === "user" ? styles.bubbleUser : styles.bubbleAgent),
                  }}
                >
                  {m.content}
                </div>
              </div>
            )
          )}
          {pending && (
            <div style={styles.bubbleRow}>
              <div
                style={{ ...styles.bubble, ...styles.bubbleAgent, ...styles.bubbleThinking }}
              >
                <Spinner size={12} color="var(--text-lo)" /> thinking…
              </div>
            </div>
          )}
          {showSuggestions && (
            <div style={styles.chipRow}>
              {lastMessage.suggestions.map((suggestion) => (
                <button
                  key={suggestion}
                  style={styles.chip}
                  onClick={() => sendText(suggestion)}
                >
                  {suggestion}
                </button>
              ))}
            </div>
          )}
        </div>

        <div style={styles.inputRow}>
          <textarea
            style={styles.textarea}
            rows={1}
            placeholder="Spent ₹450 at a cafe today…"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
          />
          <button
            style={{ ...styles.sendBtn, ...(pending ? styles.sendBtnDisabled : {}) }}
            onClick={handleSend}
            disabled={pending}
            aria-label="Send message"
          >
            {pending ? <Spinner size={15} color="var(--ink)" /> : <Send size={16} />}
          </button>
        </div>
      </div>
    </div>
  );
}

const styles = {
  wrap: {
    display: "flex",
    flexDirection: "column",
    height: "100%",
    padding: "12px clamp(14px, 6vw, 28px) 20px",
  },
  center: {
    width: "100%",
    maxWidth: 720,
    margin: "0 auto",
    display: "flex",
    flexDirection: "column",
    flex: 1,
    minHeight: 0,
  },
  budgetCard: { flexShrink: 0, minWidth: 0 },
  thread: {
    flex: 1,
    overflowY: "auto",
    display: "flex",
    flexDirection: "column",
    gap: 10,
    paddingRight: 6,
  },
  bubbleRow: { display: "flex" },
  bubble: {
    maxWidth: "82%",
    padding: "10px 14px",
    borderRadius: "var(--radius)",
    fontSize: 14.5,
    lineHeight: 1.5,
  },
  bubbleAgent: {
    background: "var(--ink-raised)",
    color: "var(--text-hi)",
    border: "1px solid var(--ink-line)",
  },
  bubbleUser: {
    background: "var(--teal)",
    color: "var(--ink)",
    fontWeight: 500,
  },
  bubbleThinking: {
    display: "flex",
    alignItems: "center",
    gap: 8,
    color: "var(--text-lo)",
  },
  chipRow: {
    display: "flex",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 4,
  },
  chip: {
    background: "var(--ink-raised)",
    border: "1px solid var(--ink-line)",
    borderRadius: "var(--radius-sm)",
    color: "var(--teal)",
    fontSize: 12.5,
    padding: "6px 12px",
    textAlign: "left",
  },
  inputRow: {
    display: "flex",
    gap: 8,
    marginTop: 16,
    paddingTop: 16,
    borderTop: "1px solid var(--ink-line)",
  },
  textarea: {
    flex: 1,
    resize: "none",
    background: "var(--ink-raised)",
    border: "1px solid var(--ink-line)",
    borderRadius: "var(--radius)",
    color: "var(--text-hi)",
    padding: "10px 12px",
    fontSize: 14,
    lineHeight: 1.4,
  },
  sendBtn: {
    background: "var(--teal)",
    color: "var(--ink)",
    border: "none",
    borderRadius: "var(--radius-sm)",
    width: 42,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },
  sendBtnDisabled: {
    opacity: 0.7,
    cursor: "wait",
  },
};
