import React, { useState, useEffect, useRef, useCallback } from "react";
import { IoClose } from "react-icons/io5";
import { FiSend, FiRefreshCw } from "react-icons/fi";
import { FaRobot } from "react-icons/fa6";
import { MdOutlineChat } from "react-icons/md";
import ChatMessage from "./ChatMessage";
import { checkIndexStatus, indexRepo, chatWithRepo } from "../../services/chatApi";

function ChatModal({ owner, repo, onClose }) {
  const [phase, setPhase] = useState("checking"); // checking | indexing | ready | error
  const [indexProgress, setIndexProgress] = useState(null);
  const [indexStats, setIndexStats] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [statusText, setStatusText] = useState("");

  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  const abortRef = useRef(null);

  // Auto-scroll to bottom
  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, statusText, scrollToBottom]);

  // Focus input when ready
  useEffect(() => {
    if (phase === "ready") {
      inputRef.current?.focus();
    }
  }, [phase]);

  // Check index status on mount
  useEffect(() => {
    let cancelled = false;

    async function check() {
      try {
        const status = await checkIndexStatus(owner, repo);
        if (cancelled) return;

        if (status.indexed) {
          setIndexStats(status);
          setPhase("ready");
        } else {
          startIndexing();
        }
      } catch {
        if (!cancelled) startIndexing();
      }
    }

    check();
    return () => {
      cancelled = true;
    };
  }, [owner, repo]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (abortRef.current) abortRef.current();
    };
  }, []);

  function startIndexing(force = false) {
    setPhase("indexing");
    setIndexProgress({ fetched: 0, total: 0, message: "Starting..." });
    setErrorMsg("");

    const abort = indexRepo(
      owner,
      repo,
      {
        onStatus: (data) => {
          setIndexProgress((prev) => ({ ...prev, message: data.message }));
        },
        onProgress: (data) => {
          setIndexProgress({
            fetched: data.fetched || data.embedded || 0,
            total: data.total,
            message: data.message,
            stage: data.stage,
          });
        },
        onWarning: (data) => {
          setIndexProgress((prev) => ({ ...prev, warning: data.message }));
        },
        onComplete: (data) => {
          setIndexStats(data);
          setPhase("ready");
        },
        onError: (msg) => {
          setErrorMsg(msg);
          setPhase("error");
        },
      },
      force
    );

    abortRef.current = abort;
  }

  function handleSend() {
    const q = input.trim();
    if (!q || isStreaming) return;

    setInput("");
    setIsStreaming(true);
    setStatusText("Thinking...");

    // Add user message
    const userMsg = { role: "user", content: q };
    setMessages((prev) => [...prev, userMsg]);

    // Build history for context
    const history = messages.map((m) => ({
      role: m.role,
      content: m.content,
    }));

    // Create assistant message placeholder
    let assistantContent = "";
    let contextFiles = [];

    setMessages((prev) => [
      ...prev,
      { role: "assistant", content: "", files: [] },
    ]);

    const abort = chatWithRepo(owner, repo, q, history, {
      onStatus: (data) => {
        setStatusText(data.message);
      },
      onContext: (data) => {
        contextFiles = data.files || [];
        setStatusText(`Found context in ${contextFiles.length} files...`);
      },
      onChunk: (chunk) => {
        assistantContent += chunk;
        setStatusText("");
        setMessages((prev) => {
          const updated = [...prev];
          updated[updated.length - 1] = {
            role: "assistant",
            content: assistantContent,
            files: contextFiles,
          };
          return updated;
        });
      },
      onDone: () => {
        setIsStreaming(false);
        setStatusText("");
      },
      onError: (msg) => {
        setIsStreaming(false);
        setStatusText("");
        setMessages((prev) => {
          const updated = [...prev];
          updated[updated.length - 1] = {
            role: "assistant",
            content: `❌ Error: ${msg}`,
            files: [],
          };
          return updated;
        });
      },
    });

    abortRef.current = abort;
  }

  function handleKeyDown(e) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  }

  // Close on Escape
  useEffect(() => {
    const handleEsc = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleEsc);
    return () => window.removeEventListener("keydown", handleEsc);
  }, [onClose]);

  const progressPercent =
    indexProgress && indexProgress.total > 0
      ? Math.round((indexProgress.fetched / indexProgress.total) * 100)
      : 0;

  return (
    <div
      className="fixed inset-0 z-[100] bg-black/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-3xl h-[90vh] sm:h-[85vh] bg-[#1a1a1a] border border-green-200/20 rounded-xl flex flex-col overflow-hidden shadow-2xl shadow-green-900/20">
        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-4 bg-[#191919] border-b border-green-200/15">
          <div className="flex items-center gap-3 min-w-0">
            <MdOutlineChat className="text-green-300 text-xl shrink-0" />
            <div className="min-w-0">
              <h2 className="text-green-200 font-semibold text-sm sm:text-base truncate">
                Chat with {owner}/{repo}
              </h2>
              {indexStats && (
                <p className="text-green-100/40 text-xs">
                  {indexStats.totalChunks} chunks • {indexStats.files} files indexed
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            {phase === "ready" && (
              <button
                onClick={() => {
                  setMessages([]);
                  startIndexing(true);
                }}
                title="Re-index repository"
                className="p-2 text-green-200/50 hover:text-green-200 hover:bg-green-200/10 rounded-lg transition-all duration-150"
              >
                <FiRefreshCw className="text-base" />
              </button>
            )}
            <button
              onClick={onClose}
              className="p-2 text-green-200/50 hover:text-green-200 hover:bg-green-200/10 rounded-lg transition-all duration-150"
            >
              <IoClose className="text-xl" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 flex flex-col gap-4">
          {/* Checking state */}
          {phase === "checking" && (
            <div className="flex-1 flex items-center justify-center">
              <div className="text-center">
                <div className="w-10 h-10 border-2 border-green-300/30 border-t-green-300 rounded-full animate-spin mx-auto mb-4" />
                <p className="text-green-200/60 text-sm">Checking index status...</p>
              </div>
            </div>
          )}

          {/* Indexing state */}
          {phase === "indexing" && (
            <div className="flex-1 flex items-center justify-center">
              <div className="text-center max-w-md w-full">
                <div className="w-16 h-16 mx-auto mb-6 bg-green-200/10 border border-green-200/20 rounded-full flex items-center justify-center">
                  <FaRobot className="text-green-300 text-2xl animate-pulse" />
                </div>
                <h3 className="text-green-200 font-semibold text-lg mb-2">
                  Indexing Repository
                </h3>
                <p className="text-green-100/50 text-sm mb-6">
                  {indexProgress?.message || "Preparing..."}
                </p>

                {/* Progress bar */}
                <div className="w-full bg-[#252525] rounded-full h-2.5 border border-white/5 overflow-hidden">
                  <div
                    className="bg-gradient-to-r from-green-400 to-green-300 h-full rounded-full transition-all duration-300 ease-out"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
                <p className="text-green-100/40 text-xs mt-2">
                  {progressPercent}% complete
                  {indexProgress?.stage === "embed" && " (embedding)"}
                </p>

                {indexProgress?.warning && (
                  <p className="text-yellow-300/70 text-xs mt-3 bg-yellow-300/5 border border-yellow-300/10 rounded-lg px-3 py-2">
                    ⚠️ {indexProgress.warning}
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Error state */}
          {phase === "error" && (
            <div className="flex-1 flex items-center justify-center">
              <div className="text-center max-w-md">
                <div className="w-16 h-16 mx-auto mb-4 bg-red-500/10 border border-red-500/20 rounded-full flex items-center justify-center">
                  <span className="text-2xl">❌</span>
                </div>
                <h3 className="text-red-300 font-semibold text-lg mb-2">
                  Indexing Failed
                </h3>
                <p className="text-red-200/60 text-sm mb-6">{errorMsg}</p>
                <button
                  onClick={startIndexing}
                  className="bg-green-200/10 border border-green-200/30 text-green-200 px-6 py-2.5 rounded-lg hover:bg-green-200/20 transition-all duration-150 text-sm font-semibold"
                >
                  Retry
                </button>
              </div>
            </div>
          )}

          {/* Chat state */}
          {phase === "ready" && (
            <>
              {messages.length === 0 ? (
                <div className="flex-1 flex items-center justify-center">
                  <div className="text-center max-w-md">
                    <div className="w-16 h-16 mx-auto mb-6 bg-green-200/10 border border-green-200/20 rounded-full flex items-center justify-center">
                      <MdOutlineChat className="text-green-300 text-2xl" />
                    </div>
                    <h3 className="text-green-200 font-semibold text-lg mb-2">
                      Repository Indexed!
                    </h3>
                    <p className="text-green-100/50 text-sm mb-6">
                      Ask anything about the codebase. Try:
                    </p>
                    <div className="flex flex-col gap-2">
                      {[
                        "What does this project do?",
                        "Explain the folder structure",
                        "Which files handle authentication?",
                      ].map((q) => (
                        <button
                          key={q}
                          onClick={() => {
                            setInput(q);
                            inputRef.current?.focus();
                          }}
                          className="text-left text-sm text-green-200/60 bg-[#252525] hover:bg-green-200/10 border border-white/5 hover:border-green-200/20 rounded-lg px-4 py-2.5 transition-all duration-150"
                        >
                          💬 {q}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                messages.map((msg, i) => <ChatMessage key={i} message={msg} />)
              )}

              {/* Status indicator */}
              {statusText && (
                <div className="flex items-center gap-2 text-green-200/40 text-sm px-2">
                  <div className="w-2 h-2 rounded-full bg-green-300 animate-pulse" />
                  {statusText}
                </div>
              )}

              <div ref={messagesEndRef} />
            </>
          )}
        </div>

        {/* Input area (only when ready) */}
        {phase === "ready" && (
          <div className="px-4 sm:px-6 py-4 bg-[#191919] border-t border-green-200/15">
            <div className="flex items-end gap-3">
              <textarea
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask about the codebase..."
                rows={1}
                disabled={isStreaming}
                className="flex-1 bg-[#252525] border border-green-200/20 rounded-xl px-4 py-3 text-green-100 text-sm sm:text-base placeholder-green-100/30 outline-none focus:border-green-300/50 resize-none disabled:opacity-50 transition-all duration-150"
                style={{ minHeight: "44px", maxHeight: "120px" }}
                onInput={(e) => {
                  e.target.style.height = "44px";
                  e.target.style.height = e.target.scrollHeight + "px";
                }}
              />

              <button
                onClick={handleSend}
                disabled={!input.trim() || isStreaming}
                className="shrink-0 w-11 h-11 bg-green-200/80 hover:bg-green-200 disabled:bg-green-200/20 disabled:cursor-not-allowed text-[#191919] disabled:text-green-200/30 rounded-xl flex items-center justify-center transition-all duration-150 active:scale-95"
              >
                <FiSend className="text-lg" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default ChatModal;
