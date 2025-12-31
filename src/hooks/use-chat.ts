"use client";

import { useState } from "react";
import { trpc } from "@/utils/trpc";
import { MESSAGE_LIMITS } from "@/lib/constants";
import toast from "react-hot-toast";

export function useChat(chatSessionId: string | null, userId: string | null) {
  const [isLoading, setIsLoading] = useState(false);

  // Get messages for a chat session
  const {
    data: messagesData,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    refetch: refetchMessages,
    isLoading: messagesLoading,
    isFetching: messagesFetching,
  } = trpc.chat.getMessages.useInfiniteQuery(
    {
      chatSessionId: chatSessionId!,
      limit: 50,
    },
    {
      enabled: !!chatSessionId,
      getNextPageParam: (lastPage) => lastPage.nextCursor,
    }
  );

  // Create session mutation
  const createSessionMutation = trpc.chat.createSession.useMutation();

  // Send message mutation
  const sendMessageMutation = trpc.chat.sendMessage.useMutation({
    onSuccess: () => {
      refetchMessages();
    },
    onError: (error) => {
      // Display user-friendly error messages
      const errorMessage = error.message || "Failed to send message. Please try again.";
      toast.error(errorMessage);
    },
    onSettled: () => {
      // Reset loading state when mutation completes (success or error)
      setIsLoading(false);
    }
  });

  const messages = messagesData?.pages.flatMap((page) => page.messages) ?? [];

  const sendMessage = async (content: string, onSessionCreated?: (sessionId: string) => void) => {
    // Validate input on client side
    const trimmedContent = content.trim();
    
    if (!trimmedContent) {
      toast.error("Please enter a message");
      return;
    }

    if (trimmedContent.length < MESSAGE_LIMITS.minLength) {
      toast.error("Message is too short");
      return;
    }

    if (trimmedContent.length > MESSAGE_LIMITS.maxLength) {
      toast.error(`Message is too long. Maximum ${MESSAGE_LIMITS.maxLength} characters allowed.`);
      return;
    }

    // Warn if message is getting long
    if (trimmedContent.length > MESSAGE_LIMITS.warningLength) {
      toast("Your message is quite long. Consider breaking it into smaller questions.", {
        icon: "⚠️",
      });
    }

    setIsLoading(true);

    try {
      let sessionId = chatSessionId;

      // Create a session if none exists
      if (!sessionId && userId) {
        try {
          const session = await createSessionMutation.mutateAsync({
            title: "New Conversation",
            userId,
          });
          sessionId = session.id;
          
          // Notify parent component about the new session
          if (onSessionCreated && sessionId) {
            onSessionCreated(sessionId);
          }
        } catch (error: any) {
          toast.error("Failed to create chat session. Please try again.");
          throw error;
        }
      }

      if (!sessionId) {
        toast.error("Unable to create or find a chat session");
        throw new Error("Unable to create or find a chat session");
      }

      const result = await sendMessageMutation.mutateAsync({
        chatSessionId: sessionId,
        content: trimmedContent,
      });
      
      return result;
    } catch (error: any) {
      // Specific error handling
      console.error("Failed to send message:", error);
      
      // Don't show duplicate toasts if already handled by mutation
      if (!error.message?.includes("mutation")) {
        const errorMsg = error.message || "An unexpected error occurred. Please try again.";
        if (!errorMsg.includes("ERROR:")) {
          toast.error(errorMsg);
        }
      }
      
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  return {
    messages,
    sendMessage,
    isLoading: isLoading || sendMessageMutation.isPending || createSessionMutation.isPending,
    messagesLoading: messagesLoading || messagesFetching,
    hasNextPage,
    fetchNextPage,
    isFetchingNextPage,
  };
}