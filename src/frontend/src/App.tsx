import {
  LogOut,
  MoreHorizontal,
  Plus,
  Search,
  Send,
  Settings,
  Sparkles,
  User,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import type { Message } from "./backend.d";
import {
  useClearConversation,
  useGetConversation,
  useSendMessage,
} from "./hooks/useQueries";

function formatRelativeTime(timestamp: bigint): string {
  const ts = Number(timestamp) / 1_000_000;
  const now = Date.now();
  const diffMs = now - ts;
  const diffSecs = Math.floor(diffMs / 1000);
  if (diffSecs < 10) return "just now";
  if (diffSecs < 60) return `${diffSecs}s ago`;
  const diffMins = Math.floor(diffSecs / 60);
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays}d ago`;
}

function TypingIndicator() {
  return (
    <div className="flex items-start gap-3 mb-5">
      <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-primary flex items-center justify-center text-primary-foreground font-bold text-sm">
        Q
      </div>
      <div className="bg-bot-bubble rounded-2xl rounded-tl-sm px-4 py-3">
        <div className="flex items-center gap-1.5 h-5">
          <span className="typing-dot w-1.5 h-1.5 rounded-full bg-muted-foreground inline-block" />
          <span className="typing-dot w-1.5 h-1.5 rounded-full bg-muted-foreground inline-block" />
          <span className="typing-dot w-1.5 h-1.5 rounded-full bg-muted-foreground inline-block" />
        </div>
      </div>
    </div>
  );
}

function ChatMessage({ message }: { message: Message }) {
  const isUser = message.sender === "user";
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className={`flex items-start gap-3 mb-5 ${
        isUser ? "flex-row-reverse" : ""
      }`}
    >
      {isUser ? (
        <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-icon-bg flex items-center justify-center text-foreground font-semibold text-sm">
          <User className="w-4 h-4" />
        </div>
      ) : (
        <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-primary flex items-center justify-center text-primary-foreground font-bold text-sm">
          Q
        </div>
      )}
      <div
        className={`flex flex-col gap-1 max-w-[70%] ${
          isUser ? "items-end" : "items-start"
        }`}
      >
        <span className="text-xs text-muted-foreground font-medium px-1">
          {isUser ? "You" : "QueryAI"}
          {" · "}
          {formatRelativeTime(message.timestamp)}
        </span>
        <div
          className={`rounded-2xl px-4 py-3 text-sm leading-relaxed ${
            isUser
              ? "bg-user-bubble rounded-tr-sm text-foreground"
              : "bg-bot-bubble rounded-tl-sm text-foreground"
          }`}
          style={{ wordBreak: "break-word" }}
        >
          {message.content}
        </div>
      </div>
    </motion.div>
  );
}

const WELCOME_MESSAGES: Message[] = [
  {
    content:
      "Hello! I'm QueryAI, your intelligent assistant. How can I help you today? I can answer questions, help with writing, analyze data, brainstorm ideas, or just have a conversation.",
    sender: "assistant",
    timestamp: BigInt(Date.now() - 60000) * BigInt(1_000_000),
  },
];

export default function App() {
  const [inputValue, setInputValue] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [optimisticMessages, setOptimisticMessages] = useState<Message[]>([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const { data: serverMessages = [], isLoading } = useGetConversation();
  const sendMessage = useSendMessage();
  const clearConversation = useClearConversation();

  const allMessages =
    serverMessages.length > 0 ? serverMessages : WELCOME_MESSAGES;
  const displayMessages = [...allMessages, ...optimisticMessages];

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  });

  const adjustTextareaHeight = () => {
    const ta = textareaRef.current;
    if (!ta) return;
    ta.style.height = "auto";
    const lineHeight = 24;
    const maxHeight = lineHeight * 4 + 24;
    ta.style.height = `${Math.min(ta.scrollHeight, maxHeight)}px`;
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInputValue(e.target.value);
    adjustTextareaHeight();
  };

  const handleSend = async () => {
    const text = inputValue.trim();
    if (!text || isTyping) return;

    const optimisticUser: Message = {
      content: text,
      sender: "user",
      timestamp: BigInt(Date.now()) * BigInt(1_000_000),
    };

    setInputValue("");
    if (textareaRef.current) textareaRef.current.style.height = "auto";
    setOptimisticMessages((prev) => [...prev, optimisticUser]);
    setIsTyping(true);

    try {
      await sendMessage.mutateAsync(text);
    } finally {
      setIsTyping(false);
      setOptimisticMessages([]);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleNewChat = async () => {
    setOptimisticMessages([]);
    setIsTyping(false);
    await clearConversation.mutateAsync();
  };

  const conversationTitle =
    displayMessages.find((m) => m.sender === "user")?.content.slice(0, 36) ||
    "New Conversation";
  const displayTitle =
    conversationTitle.length > 35 ? `${conversationTitle}…` : conversationTitle;

  const todayStr = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
  });

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      {/* Sidebar */}
      <aside
        className="hidden md:flex flex-col w-72 flex-shrink-0 border-r border-border"
        style={{ background: "oklch(var(--card))" }}
      >
        {/* Logo */}
        <div className="flex items-center gap-3 px-5 py-5 border-b border-border">
          <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
            <Sparkles className="w-4 h-4 text-primary-foreground" />
          </div>
          <span className="font-bold text-lg text-foreground tracking-tight">
            QueryAI
          </span>
        </div>

        {/* New Chat */}
        <div className="px-4 pt-4 pb-2">
          <button
            type="button"
            data-ocid="chat.primary_button"
            onClick={handleNewChat}
            disabled={clearConversation.isPending}
            className="w-full flex items-center justify-center gap-2 bg-primary hover:bg-primary/90 text-primary-foreground rounded-lg py-2.5 px-4 text-sm font-semibold transition-colors disabled:opacity-60"
          >
            <Plus className="w-4 h-4" />
            New Chat
          </button>
        </div>

        {/* Conversation List */}
        <nav className="flex-1 px-3 py-2 overflow-y-auto">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider px-2 mb-2">
            Recent
          </p>
          <button
            type="button"
            data-ocid="chat.link"
            className="w-full flex flex-col items-start gap-0.5 rounded-lg px-3 py-2.5 bg-accent text-left hover:bg-accent/80 transition-colors"
          >
            <span className="text-sm font-medium text-foreground truncate w-full">
              {displayTitle}
            </span>
            <span className="text-xs text-muted-foreground">{todayStr}</span>
          </button>
        </nav>

        {/* Bottom Account Area */}
        <div className="border-t border-border px-3 py-3 flex flex-col gap-1">
          <button
            type="button"
            data-ocid="sidebar.account.button"
            className="flex items-center gap-3 w-full rounded-lg px-3 py-2 text-sm text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
          >
            <User className="w-4 h-4" />
            Account
          </button>
          <button
            type="button"
            data-ocid="sidebar.settings.button"
            className="flex items-center gap-3 w-full rounded-lg px-3 py-2 text-sm text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
          >
            <Settings className="w-4 h-4" />
            Settings
          </button>
          <button
            type="button"
            data-ocid="sidebar.logout.button"
            className="flex items-center gap-3 w-full rounded-lg px-3 py-2 text-sm text-muted-foreground hover:text-destructive hover:bg-accent transition-colors"
          >
            <LogOut className="w-4 h-4" />
            Log out
          </button>
        </div>
      </aside>

      {/* Main Chat Area */}
      <main className="flex flex-col flex-1 min-w-0">
        {/* Header */}
        <header className="flex items-center justify-between px-6 py-4 border-b border-border flex-shrink-0">
          <div>
            <h1 className="font-semibold text-lg text-foreground truncate max-w-xs">
              {displayTitle}
            </h1>
            <p className="text-xs text-muted-foreground mt-0.5">{todayStr}</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              data-ocid="chat.search_input"
              className="w-9 h-9 rounded-lg bg-icon-bg flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors"
              aria-label="Search"
            >
              <Search className="w-4 h-4" />
            </button>
            <button
              type="button"
              data-ocid="chat.settings.button"
              className="w-9 h-9 rounded-lg bg-icon-bg flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors"
              aria-label="Settings"
            >
              <Settings className="w-4 h-4" />
            </button>
            <button
              type="button"
              data-ocid="chat.more.button"
              className="w-9 h-9 rounded-lg bg-icon-bg flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors"
              aria-label="More options"
            >
              <MoreHorizontal className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto px-6 py-6">
          <div className="max-w-3xl mx-auto">
            {isLoading ? (
              <div
                data-ocid="chat.loading_state"
                className="flex items-center justify-center h-40"
              >
                <div className="flex gap-2">
                  <span className="typing-dot w-2 h-2 rounded-full bg-muted-foreground inline-block" />
                  <span className="typing-dot w-2 h-2 rounded-full bg-muted-foreground inline-block" />
                  <span className="typing-dot w-2 h-2 rounded-full bg-muted-foreground inline-block" />
                </div>
              </div>
            ) : (
              <>
                <AnimatePresence initial={false}>
                  {displayMessages.map((msg, i) => (
                    // biome-ignore lint/suspicious/noArrayIndexKey: messages are ordered and stable
                    <ChatMessage key={`${msg.sender}-${i}`} message={msg} />
                  ))}
                </AnimatePresence>
                {isTyping && <TypingIndicator />}
              </>
            )}
            <div ref={messagesEndRef} />
          </div>
        </div>

        {/* Composer */}
        <div className="flex-shrink-0 px-6 pb-6 pt-3">
          <div className="max-w-3xl mx-auto">
            <div
              className="flex items-end gap-3 rounded-2xl border border-border px-4 py-3"
              style={{ background: "oklch(var(--card))" }}
            >
              <button
                type="button"
                data-ocid="chat.upload_button"
                className="flex-shrink-0 w-8 h-8 rounded-lg bg-icon-bg flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors mb-0.5"
                aria-label="Attach file"
              >
                <Plus className="w-4 h-4" />
              </button>
              <textarea
                ref={textareaRef}
                data-ocid="chat.textarea"
                value={inputValue}
                onChange={handleInputChange}
                onKeyDown={handleKeyDown}
                placeholder="Message QueryAI…"
                rows={1}
                className="flex-1 resize-none bg-transparent text-sm text-foreground placeholder:text-muted-foreground outline-none leading-6 py-1 max-h-24"
                style={{ overflowY: "auto" }}
              />
              <button
                type="button"
                data-ocid="chat.submit_button"
                onClick={handleSend}
                disabled={!inputValue.trim() || isTyping}
                className="flex-shrink-0 w-9 h-9 rounded-xl bg-primary flex items-center justify-center text-primary-foreground transition-all hover:bg-primary/90 disabled:opacity-40 disabled:cursor-not-allowed mb-0.5"
                aria-label="Send message"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
            <p className="text-center text-xs text-muted-foreground mt-2">
              Press Enter to send · Shift+Enter for new line
            </p>
          </div>
        </div>
      </main>

      <footer className="sr-only">
        © {new Date().getFullYear()}. Built with love using{" "}
        <a
          href={`https://caffeine.ai?utm_source=caffeine-footer&utm_medium=referral&utm_content=${encodeURIComponent(window.location.hostname)}`}
          target="_blank"
          rel="noopener noreferrer"
        >
          caffeine.ai
        </a>
      </footer>
    </div>
  );
}
