"use client"
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Send, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { MESSAGE_LIMITS } from "@/lib/constants";

interface ChatInputProps {
  onSendMessage: (message: string) => void;
  disabled?: boolean;
  placeholder?: string;
  className?: string;
}

export function ChatInput({ 
  onSendMessage, 
  disabled = false, 
  placeholder = "Type your message...",
  className 
}: ChatInputProps) {
  const [message, setMessage] = useState("");

  const messageLength = message.trim().length;
  const isNearLimit = messageLength > MESSAGE_LIMITS.warningLength;
  const isOverLimit = messageLength > MESSAGE_LIMITS.maxLength;
  const canSend = messageLength >= MESSAGE_LIMITS.minLength && messageLength <= MESSAGE_LIMITS.maxLength && !disabled;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (canSend) {
      onSendMessage(message.trim());
      setMessage("");
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  return (
    <div className={cn("border-t bg-background p-6", className)}>
      <div className="max-w-3xl mx-auto">
        <form onSubmit={handleSubmit} className="flex items-end gap-3">
          <div className="flex-1 relative">
            <Textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={placeholder}
              disabled={disabled}
              className={cn(
                "min-h-[40px] text-xs md:text-sm outline-none border-none max-h-32 resize-none pr-12 bg-muted/30",
                isOverLimit && "border-red-500 border-2"
              )}
              rows={1}
            />
            {isNearLimit && (
              <div className={cn(
                "absolute bottom-2 right-4 text-xs flex items-center gap-1",
                isOverLimit ? "text-red-500" : "text-yellow-500"
              )}>
                {isOverLimit && <AlertCircle className="h-3 w-3" />}
                <span>{messageLength}/{MESSAGE_LIMITS.maxLength}</span>
              </div>
            )}
          </div>
          
          <Button
            type="submit"
            disabled={!canSend}
            className="h-[40px] w-10 px-6 bg-[linear-gradient(135deg,hsl(258,89%,66%),hsl(258,89%,76%))] hover:opacity-90 text-primary-foreground shadow-elegant"
          >
            <Send className="h-16 w-16" />
          </Button>
        </form>
        
        <div className="flex items-center justify-between mt-3">
          <p className="text-xs text-muted-foreground">
            Press Enter to send, Shift + Enter for new line
          </p>
          {isOverLimit && (
            <p className="text-xs text-red-500">
              Message exceeds maximum length
            </p>
          )}
        </div>
      </div>
    </div>
  );
}