import { z } from 'zod';
import { createTRPCRouter, publicProcedure } from '../trpc';
import { TRPCError } from '@trpc/server';
import OpenAI from 'openai';
import { STORE_KNOWLEDGE, STORE_CONFIG, MESSAGE_LIMITS, API_CONFIG } from '@/lib/constants';

// Validate API key at startup
if (!process.env.OPENAI_API_KEY) {
  console.error('FATAL: OPENAI_API_KEY environment variable is not set');
  throw new Error('OPENAI_API_KEY is required');
}

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
  timeout: API_CONFIG.openaiTimeout,
  maxRetries: API_CONFIG.maxRetries,
});

export const chatRouter = createTRPCRouter({
  // Create a new chat session
  createSession: publicProcedure
    .input(z.object({
      title: z.string().min(1).max(100),
      userId: z.string(),
    }))
    .mutation(async ({ ctx, input }) => {
      try {
        const chatSession = await ctx.db.chatSession.create({
          data: {
            title: input.title,
            userId: input.userId,
          },
          select: {
            id: true,
            title: true,
            createdAt: true,
            updatedAt: true,
            isActive: true,
            _count: {
              select: {
                messages: true,
              },
            },
          },
        });
        return chatSession;
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to create chat session',
        });
      }
    }),

  // Get all chat sessions for a user
  getSessions: publicProcedure
    .input(z.object({
      userId: z.string(),
      limit: z.number().min(1).max(100).default(20),
      cursor: z.string().optional(),
    }))
    .query(async ({ ctx, input }) => {
      const sessions = await ctx.db.chatSession.findMany({
        where: {
          userId: input.userId,
        },
        orderBy: {
          updatedAt: 'desc',
        },
        take: input.limit + 1,
        cursor: input.cursor ? { id: input.cursor } : undefined,
        select: {
          id: true,
          title: true,
          createdAt: true,
          updatedAt: true,
          isActive: true,
          messages: {
            orderBy: {
              createdAt: 'desc',
            },
            take: 1,
            select: {
              content: true,
              createdAt: true,
            },
          },
          _count: {
            select: {
              messages: true,
            },
          },
        },
      });

      let nextCursor: typeof input.cursor | undefined = undefined;
      if (sessions.length > input.limit) {
        const nextItem = sessions.pop();
        nextCursor = nextItem!.id;
      }

      // Transform sessions to match your component interface
      const transformedSessions = sessions.map((session:any) => ({
        id: session.id,
        title: session.title,
        lastMessage: session.messages[0]?.content || 'No messages yet',
        timestamp: formatTimestamp(session.messages[0]?.createdAt || session.updatedAt),
        isActive: session.isActive,
        _count: session._count,
      }));

      return {
        sessions: transformedSessions,
        nextCursor,
      };
    }),

  // Get messages for a specific chat session
  getMessages: publicProcedure
    .input(z.object({
      chatSessionId: z.string(),
      limit: z.number().min(1).max(100).default(50),
      cursor: z.string().optional(),
    }))
    .query(async ({ ctx, input }) => {
      const messages = await ctx.db.message.findMany({
        where: {
          chatSessionId: input.chatSessionId,
        },
        orderBy: {
          createdAt: 'asc',
        },
        take: input.limit + 1,
        cursor: input.cursor ? { id: input.cursor } : undefined,
        select: {
          id: true,
          content: true,
          role: true,
          createdAt: true,
        },
      });

      let nextCursor: typeof input.cursor | undefined = undefined;
      if (messages.length > input.limit) {
        const nextItem = messages.pop();
        nextCursor = nextItem!.id;
      }

      // Transform messages to match your component interface
      const transformedMessages = messages.map((message:any) => ({
        id: message.id,
        content: message.content,
        role: message.role.toLowerCase() as 'user' | 'assistant',
        timestamp: formatTimestamp(message.createdAt),
      }));

      return {
        messages: transformedMessages,
        nextCursor,
      };
    }),

  // Send a message and get AI response
  sendMessage: publicProcedure
    .input(z.object({
      chatSessionId: z.string(),
      content: z.string()
        .min(MESSAGE_LIMITS.minLength, 'Message cannot be empty')
        .max(MESSAGE_LIMITS.maxLength, `Message cannot exceed ${MESSAGE_LIMITS.maxLength} characters`)
        .transform(val => val.trim()),
    }))
    .mutation(async ({ ctx, input }) => {
      try {
        // Sanitize input content
        const sanitizedContent = sanitizeInput(input.content);
        
        if (!sanitizedContent) {
          throw new TRPCError({
            code: 'BAD_REQUEST',
            message: 'Message content is invalid or empty after sanitization',
          });
        }

        // Create user message
        const userMessage = await ctx.db.message.create({
          data: {
            content: sanitizedContent,
            role: 'USER',
            chatSessionId: input.chatSessionId,
          },
          select: {
            id: true,
            content: true,
            role: true,
            createdAt: true,
          },
        });

        // Get chat history for context
        const previousMessages = await ctx.db.message.findMany({
          where: {
            chatSessionId: input.chatSessionId,
          },
          orderBy: {
            createdAt: 'asc',
          },
          take: 20, // Last 20 messages for context
          select: {
            content: true,
            role: true,
          },
        });

        // Call OpenAI API with error handling
        const aiResponse = await getOpenAIResponse(previousMessages, sanitizedContent);

        // Check if response indicates an error
        if (aiResponse.startsWith('ERROR:')) {
          throw new TRPCError({
            code: 'INTERNAL_SERVER_ERROR',
            message: aiResponse.replace('ERROR:', '').trim(),
          });
        }

        // Create AI message
        const aiMessage = await ctx.db.message.create({
          data: {
            content: aiResponse,
            role: 'ASSISTANT',
            chatSessionId: input.chatSessionId,
          },
          select: {
            id: true,
            content: true,
            role: true,
            createdAt: true,
          },
        });

        // Update session updatedAt and generate title if it's the first message
        const session = await ctx.db.chatSession.findUnique({
          where: { id: input.chatSessionId },
          select: { title: true, _count: { select: { messages: true } } },
        });

        const updateData: any = { updatedAt: new Date() };
        
        // Auto-generate title for new conversations
        if (session && (session.title === 'New Conversation' || session.title === 'New Chat') && session._count.messages <= 5) {
          const title = await generateChatTitle(sanitizedContent);
          updateData.title = title;
        }

        await ctx.db.chatSession.update({
          where: { id: input.chatSessionId },
          data: updateData,
        });

        return {
          userMessage: {
            id: userMessage.id,
            content: userMessage.content,
            role: userMessage.role.toLowerCase() as 'user' | 'assistant',
            timestamp: formatTimestamp(userMessage.createdAt),
          },
          aiMessage: {
            id: aiMessage.id,
            content: aiMessage.content,
            role: aiMessage.role.toLowerCase() as 'user' | 'assistant',
            timestamp: formatTimestamp(aiMessage.createdAt),
          },
        };
      } catch (error) {
        console.error('Send message error:', error);
        
        // Handle specific error types
        if (error instanceof TRPCError) {
          throw error;
        }
        
        if (error instanceof z.ZodError) {
          throw new TRPCError({
            code: 'BAD_REQUEST',
            message: error.issues[0]?.message || 'Invalid message format',
          });
        }

        // Database errors
        if (error instanceof Error && error.message.includes('Unique constraint')) {
          throw new TRPCError({
            code: 'CONFLICT',
            message: 'A message with this content already exists',
          });
        }

        // Generic fallback
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to send message. Please try again.',
        });
      }
    }),

  // Update chat session title
  updateSessionTitle: publicProcedure
    .input(z.object({
      sessionId: z.string(),
      title: z.string().min(1).max(100),
    }))
    .mutation(async ({ ctx, input }) => {
      try {
        const updatedSession = await ctx.db.chatSession.update({
          where: {
            id: input.sessionId,
          },
          data: {
            title: input.title,
          },
        });
        return updatedSession;
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to update session title',
        });
      }
    }),

  // Delete a chat session
  deleteSession: publicProcedure
    .input(z.object({
      sessionId: z.string(),
    }))
    .mutation(async ({ ctx, input }) => {
      try {
        await ctx.db.chatSession.delete({
          where: {
            id: input.sessionId,
          },
        });
        return { success: true };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to delete session',
        });
      }
    }),
});

// Input sanitization helper
function sanitizeInput(input: string): string {
  // Trim whitespace
  let sanitized = input.trim();
  
  // Remove null bytes and other control characters except newlines and tabs
  sanitized = sanitized.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '');
  
  // Normalize Unicode
  sanitized = sanitized.normalize('NFC');
  
  return sanitized;
}

// Build store knowledge context
function buildStoreContext(): string {
  const shipping = STORE_KNOWLEDGE.shipping;
  const returns = STORE_KNOWLEDGE.returns;
  const exchanges = STORE_KNOWLEDGE.exchanges;
  const products = STORE_KNOWLEDGE.products;
  const payments = STORE_KNOWLEDGE.payments;
  
  return `
STORE INFORMATION:
Store Name: ${STORE_CONFIG.name}
Contact: ${STORE_CONFIG.email} | ${STORE_CONFIG.phone}

SHIPPING POLICY:
- Domestic Standard: ${shipping.domestic.standard}
- Domestic Expedited: ${shipping.domestic.expedited}
- Domestic Overnight: ${shipping.domestic.overnight}
- International Standard: ${shipping.international.standard}
- International Express: ${shipping.international.express}
- Processing Time: ${shipping.processingTime}
- Cutoff Time: ${shipping.cutoffTime}
- Tracking: ${shipping.trackingInfo}
- Shipping Restrictions: ${shipping.restrictions}

RETURNS & REFUNDS POLICY:
- Return Window: ${returns.window}
- Condition Required: ${returns.condition}
- Return Process: ${returns.process.join(' → ')}
- Refund Processing: ${returns.refundTime}
- Refund Method: ${returns.refundMethod}
- Return Shipping: ${returns.shippingCost}
- Non-Returnable Items: ${returns.exceptions.join(', ')}

EXCHANGES:
- ${exchanges.available ? 'Exchanges available' : 'Exchanges not available'}
- Process: ${exchanges.process}
- Processing Time: ${exchanges.processing}

PRODUCTS:
- Categories: ${products.categories.join(', ')}
- Warranty: ${products.warranty}
- Price Match: ${products.priceMatch}

PAYMENT METHODS:
- Accepted: ${payments.accepted.join(', ')}
- Security: ${payments.security}
- Billing: ${payments.billing}

CUSTOMER SERVICE HOURS:
- Email: ${STORE_KNOWLEDGE.contact.email}
- Phone: ${STORE_KNOWLEDGE.contact.phone}
- Chat: ${STORE_KNOWLEDGE.contact.chat}
`.trim();
}

// OpenAI Response function with comprehensive error handling
async function getOpenAIResponse(previousMessages: any[], currentMessage: string): Promise<string> {
  try {
    const storeContext = buildStoreContext();
    
    const messages = [
      {
        role: 'system' as const,
        content: `You are a helpful, friendly customer service assistant for ${STORE_CONFIG.name}, an e-commerce store. Your primary goal is to help customers with their questions about orders, shipping, returns, products, and general inquiries.

${storeContext}

YOUR APPROACH:
- Be warm, professional, and empathetic
- Provide accurate information based on the store policies above
- If a customer's issue requires human intervention (complex order problems, complaints), politely suggest they contact customer service directly
- Always prioritize customer satisfaction
- Keep responses concise but thorough
- Use a friendly, conversational tone
- If you don't have specific information, be honest and suggest contacting customer service
- Never make up tracking numbers, order details, or specific product information not provided in the context
- For order-specific questions (tracking, status), ask for order number and suggest they can also check their account

IMPORTANT GUIDELINES:
- Never share or ask for sensitive information like credit card numbers or passwords
- Stay focused on e-commerce support topics
- If asked about topics outside your scope, politely redirect to appropriate channels`,
      },
      ...previousMessages.map((msg) => ({
        role: msg.role.toLowerCase() as 'user' | 'assistant',
        content: msg.content,
      })),
      {
        role: 'user' as const,
        content: currentMessage,
      },
    ];

    const response = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: messages,
      max_tokens: 1000,
      temperature: 0.7,
      presence_penalty: 0.1,
      frequency_penalty: 0.1,
    });

    const content = response.choices[0]?.message?.content;
    
    if (!content) {
      return "ERROR: I apologize, but I received an empty response. Please try asking your question again.";
    }

    return content.trim();
    
  } catch (error: any) {
    console.error('OpenAI API Error:', error);
    
    // Handle specific OpenAI error types
    if (error?.status === 401 || error?.code === 'invalid_api_key') {
      return "ERROR: I'm sorry, but there's an authentication issue with our AI service. Please contact support at " + STORE_CONFIG.email;
    }
    
    if (error?.status === 429 || error?.code === 'rate_limit_exceeded') {
      return "ERROR: We're experiencing high volume right now. Please wait a moment and try again, or contact us at " + STORE_CONFIG.phone;
    }
    
    if (error?.status === 503 || error?.code === 'service_unavailable') {
      return "ERROR: Our AI service is temporarily unavailable. Please try again in a few moments or reach out to " + STORE_CONFIG.email;
    }
    
    if (error?.code === 'ECONNABORTED' || error?.code === 'ETIMEDOUT') {
      return "ERROR: The request timed out. Please try again with a shorter message or contact customer service.";
    }
    
    if (error?.status === 400 || error?.code === 'invalid_request_error') {
      return "ERROR: There was an issue processing your message. Please try rephrasing your question.";
    }
    
    if (error?.message?.includes('API key')) {
      return "ERROR: There's a configuration issue with our service. Please contact support at " + STORE_CONFIG.email;
    }
    
    // Generic fallback
    return "ERROR: I apologize, but I'm experiencing technical difficulties. Please try again in a moment, or contact our support team at " + STORE_CONFIG.email + " for immediate assistance.";
  }
}

// Generate chat title from first message
async function generateChatTitle(firstMessage: string): Promise<string> {
  try {
    const response = await openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [
        {
          role: 'system',
          content: 'Generate a short title (max 6 words) that summarizes this customer support inquiry. Just return the title, nothing else.',
        },
        {
          role: 'user',
          content: firstMessage,
        },
      ],
      max_tokens: 20,
      temperature: 0.5,
    });

    const title = response.choices[0]?.message?.content?.trim();
    
    // Clean up the title - remove quotes if present
    const cleanTitle = title?.replace(/^["']|["']$/g, '');
    
    return cleanTitle && cleanTitle.length <= 60 && cleanTitle.length > 0 
      ? cleanTitle 
      : 'Customer Inquiry';
  } catch (error) {
    console.error('Title generation error:', error);
    return 'Customer Inquiry';
  }
}

// Helper function to format timestamps
function formatTimestamp(date: Date): string {
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);

  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days < 7) return `${days}d ago`;
  
  return date.toLocaleDateString();
}