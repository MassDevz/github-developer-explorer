import React from "react";
import { FaUser, FaRobot } from "react-icons/fa6";
import ReactMarkdown from "react-markdown";

function ChatMessage({ message }) {
  const isUser = message.role === "user";

  return (
    <div
      className={`flex gap-3 ${isUser ? "flex-row-reverse" : "flex-row"} items-start`}
    >
      {/* Avatar */}
      <div
        className={`shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${
          isUser
            ? "bg-green-200/20 text-green-200"
            : "bg-green-300/20 text-green-300"
        }`}
      >
        {isUser ? (
          <FaUser className="text-sm" />
        ) : (
          <FaRobot className="text-sm" />
        )}
      </div>

      {/* Message Bubble */}
      <div
        className={`max-w-[80%] rounded-xl px-4 py-3 ${
          isUser
            ? "bg-green-200/15 border border-green-200/30 text-green-100"
            : "bg-[#252525] border border-white/10 text-green-100/90"
        }`}
      >
        {/* Render markdown content */}
        <div className="text-sm sm:text-base leading-relaxed break-words chat-content">
          <ReactMarkdown
            components={{
              a: ({ node, ...props }) => (
                <a
                  className="text-green-300 hover:underline break-all"
                  target="_blank"
                  rel="noreferrer"
                  {...props}
                />
              ),
              p: ({ node, ...props }) => <p className="mb-2 last:mb-0" {...props} />,
              ul: ({ node, ...props }) => <ul className="list-disc ml-5 mb-2" {...props} />,
              ol: ({ node, ...props }) => <ol className="list-decimal ml-5 mb-2" {...props} />,
              li: ({ node, ...props }) => <li className="mb-1" {...props} />,
              strong: ({ node, ...props }) => (
                <strong className="font-semibold text-green-200" {...props} />
              ),
              code: ({ node, className, children, ...props }) => {
                const isInline = !String(children).includes("\n") && !className;
                return isInline ? (
                  <code
                    className="bg-[#111] text-green-200/90 px-1.5 py-0.5 rounded text-sm font-mono"
                    {...props}
                  >
                    {children}
                  </code>
                ) : (
                  <pre className="bg-[#111] border border-white/10 rounded-lg p-3 my-2 overflow-x-auto text-sm text-green-100/80 font-mono">
                    <code className={className} {...props}>
                      {children}
                    </code>
                  </pre>
                );
              },
            }}
          >
            {message.content}
          </ReactMarkdown>
        </div>

        {/* Cited files */}
        {message.files && message.files.length > 0 && (
          <div className="mt-3 pt-2 border-t border-white/10 flex flex-wrap gap-1.5">
            {message.files.map((file, i) => (
              <span
                key={i}
                className="text-xs bg-green-200/10 text-green-300/80 border border-green-200/20 rounded-md px-2 py-0.5"
              >
                📄 {file}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default ChatMessage;

