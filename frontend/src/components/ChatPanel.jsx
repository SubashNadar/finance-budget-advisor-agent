import { useRef, useEffect, useState } from "react";
import { Send } from "lucide-react";
import { sendChatMessage, getAccessDeniedMessage } from "../api/financeApi";
import Spinner from "./Spinner";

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

  async function handleSend() {
    const text = input.trim();
    if (!text || pending) return;

    const userMsg = { id: `u${Date.now()}`, role: "user", content: text };
    setMessages((m) => [...m, userMsg]);
    setInput("");
    setPending(true);

    try {
      const reply = await sendChatMessage(text);
      setMessages((m) => [
        ...m,
        { id: `a${Date.now()}`, role: "agent", content: reply },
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

  function handleKeyDown(e) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  }

  return (
    <div style={styles.wrap}>
      <div style={styles.header}>
        <span style={styles.eyebrow}>Advisor</span>
        <h1 style={styles.title}>Talk through your money</h1>
      </div>

      <div style={styles.thread} ref={scrollRef}>
        {messages.map((m) => (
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
        ))}
        {pending && (
          <div style={styles.bubbleRow}>
            <div
              style={{ ...styles.bubble, ...styles.bubbleAgent, ...styles.bubbleThinking }}
            >
              <Spinner size={12} color="var(--text-lo)" /> thinking…
            </div>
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
  );
}

const styles = {
  wrap: {
    display: "flex",
    flexDirection: "column",
    height: "100%",
    padding: "32px 28px 20px",
  },
  header: { marginBottom: 20 },
  eyebrow: {
    fontFamily: "var(--font-mono)",
    fontSize: 11,
    letterSpacing: "0.12em",
    textTransform: "uppercase",
    color: "var(--teal)",
  },
  title: {
    fontFamily: "var(--font-display)",
    fontSize: 26,
    fontWeight: 600,
    margin: "6px 0 0",
    color: "var(--text-hi)",
  },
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
