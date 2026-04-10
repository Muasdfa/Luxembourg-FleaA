import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import {
  apiGetConversations,
  apiCreateConversation,
  apiGetMessages,
  apiSendMessage,
  apiUpdateOfferStatus,
  apiDeleteConversation,
} from "@/lib/api";
import { useAuth } from "@/context/AuthContext";

export type MessageType = "text" | "offer" | "image";

export type Message = {
  id: string;
  senderId: string;
  senderName: string;
  text: string;
  type: MessageType;
  offerAmount?: number;
  offerStatus?: "pending" | "accepted" | "declined";
  imageUrl?: string;
  createdAt: string;
};

export type Conversation = {
  id: string;
  listingId: string;
  listingTitle: string;
  listingPrice: number;
  buyerId: string;
  buyerName: string;
  sellerId: string;
  sellerName: string;
  messages: Message[];
  lastMessageAt: string;
};

type ChatContextType = {
  conversations: Conversation[];
  getConversation: (id: string) => Conversation | undefined;
  getOrCreateConversation: (
    listingId: string,
    listingTitle: string,
    listingPrice: number,
    buyerId: string,
    buyerName: string,
    sellerId: string,
    sellerName: string
  ) => Promise<Conversation>;
  sendMessage: (conversationId: string, senderId: string, senderName: string, text: string) => Promise<void>;
  sendImage: (conversationId: string, senderId: string, senderName: string, imageUrl: string) => Promise<void>;
  sendOffer: (conversationId: string, senderId: string, senderName: string, amount: number) => Promise<void>;
  respondToOffer: (conversationId: string, messageId: string, status: "accepted" | "declined") => Promise<void>;
  getConversationsForUser: (userId: string) => Conversation[];
  unreadCount: (userId: string) => number;
  isConversationUnread: (conversationId: string, userId: string) => boolean;
  markAsRead: (conversationId: string) => void;
  refreshConversation: (conversationId: string) => Promise<void>;
  deleteConversation: (conversationId: string) => Promise<void>;
};

const ChatContext = createContext<ChatContextType | undefined>(undefined);

const LAST_READ_KEY = "sello_chat_last_read";

function dbMsgToMessage(m: any): Message {
  return {
    id: m.id,
    senderId: m.senderId ?? m.sender_id,
    senderName: m.senderName ?? m.sender_name,
    text: m.text,
    type: (m.type ?? "text") as MessageType,
    offerAmount: m.offerAmount ?? m.offer_amount ?? undefined,
    offerStatus: (m.offerStatus ?? m.offer_status) as Message["offerStatus"] ?? undefined,
    imageUrl: m.imageUrl ?? m.image_url ?? undefined,
    createdAt: typeof m.createdAt === "string" ? m.createdAt : new Date(m.createdAt).toISOString(),
  };
}

function dbConvToConversation(c: any, messages: Message[] = []): Conversation {
  return {
    id: c.id,
    listingId: c.listingId ?? c.listing_id,
    listingTitle: c.listingTitle ?? c.listing_title ?? "",
    listingPrice: c.listingPrice ?? c.listing_price ?? 0,
    buyerId: c.buyerId ?? c.buyer_id,
    buyerName: c.buyerName ?? c.buyer_name ?? "",
    sellerId: c.sellerId ?? c.seller_id,
    sellerName: c.sellerName ?? c.seller_name ?? "",
    messages,
    lastMessageAt: typeof c.lastMessageAt === "string"
      ? c.lastMessageAt
      : new Date(c.lastMessageAt ?? c.last_message_at ?? Date.now()).toISOString(),
  };
}

export function ChatProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  // Map of conversationId -> ISO timestamp of last time user read it
  const [lastReadMap, setLastReadMap] = useState<Record<string, string>>({});
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Load persisted last-read timestamps
  useEffect(() => {
    AsyncStorage.getItem(LAST_READ_KEY).then((raw) => {
      if (raw) {
        try { setLastReadMap(JSON.parse(raw)); } catch {}
      }
    });
  }, []);

  const loadMessagesForConversation = useCallback(async (convId: string): Promise<Message[]> => {
    try {
      const { messages } = await apiGetMessages(convId);
      return messages.map(dbMsgToMessage);
    } catch {
      return [];
    }
  }, []);

  const refreshAll = useCallback(async (userId: string) => {
    try {
      const { conversations: remoteConvs } = await apiGetConversations(userId);
      const withMessages = await Promise.all(
        remoteConvs.map(async (conv: any) => {
          const msgs = await loadMessagesForConversation(conv.id);
          return dbConvToConversation(conv, msgs);
        })
      );
      setConversations(withMessages);
    } catch {
      // API unavailable — keep current state
    }
  }, [loadMessagesForConversation]);

  useEffect(() => {
    if (!user) {
      setConversations([]);
      if (pollRef.current) clearInterval(pollRef.current);
      return;
    }
    refreshAll(user.id);
    pollRef.current = setInterval(() => refreshAll(user.id), 5000);
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, [user?.id, refreshAll]);

  const refreshConversation = useCallback(async (conversationId: string) => {
    const msgs = await loadMessagesForConversation(conversationId);
    setConversations((prev) =>
      prev.map((c) => c.id === conversationId ? { ...c, messages: msgs } : c)
    );
  }, [loadMessagesForConversation]);

  const markAsRead = useCallback((conversationId: string) => {
    const now = new Date().toISOString();
    setLastReadMap((prev) => {
      const next = { ...prev, [conversationId]: now };
      AsyncStorage.setItem(LAST_READ_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const getConversation = useCallback((id: string) =>
    conversations.find((c) => c.id === id), [conversations]);

  const getOrCreateConversation = useCallback(async (
    listingId: string,
    listingTitle: string,
    listingPrice: number,
    buyerId: string,
    buyerName: string,
    sellerId: string,
    sellerName: string
  ): Promise<Conversation> => {
    const existing = conversations.find(
      (c) => c.listingId === listingId && c.buyerId === buyerId && c.sellerId === sellerId
    );
    if (existing) return existing;

    const id = `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const { conversation: created } = await apiCreateConversation({
      id, listingId, listingTitle, listingPrice, buyerId, buyerName, sellerId, sellerName,
    });
    const conv = dbConvToConversation(created, []);
    setConversations((prev) => [conv, ...prev]);
    return conv;
  }, [conversations]);

  const sendMessage = useCallback(async (
    conversationId: string, senderId: string, senderName: string, text: string
  ) => {
    const { message: sent } = await apiSendMessage(conversationId, {
      senderId, senderName, text, type: "text",
    });
    const msg = dbMsgToMessage(sent);
    setConversations((prev) =>
      prev.map((c) =>
        c.id === conversationId
          ? { ...c, messages: [...c.messages, msg], lastMessageAt: msg.createdAt }
          : c
      )
    );
  }, []);

  const sendImage = useCallback(async (
    conversationId: string, senderId: string, senderName: string, imageUrl: string
  ) => {
    const { message: sent } = await apiSendMessage(conversationId, {
      senderId, senderName, text: "📷 Photo", type: "image", imageUrl,
    });
    const msg = dbMsgToMessage(sent);
    setConversations((prev) =>
      prev.map((c) =>
        c.id === conversationId
          ? { ...c, messages: [...c.messages, msg], lastMessageAt: msg.createdAt }
          : c
      )
    );
  }, []);

  const sendOffer = useCallback(async (
    conversationId: string, senderId: string, senderName: string, amount: number
  ) => {
    const { message: sent } = await apiSendMessage(conversationId, {
      senderId,
      senderName,
      text: `Offer: €${amount}`,
      type: "offer",
      offerAmount: amount,
    });
    const msg = dbMsgToMessage(sent);
    setConversations((prev) =>
      prev.map((c) =>
        c.id === conversationId
          ? { ...c, messages: [...c.messages, msg], lastMessageAt: msg.createdAt }
          : c
      )
    );
  }, []);

  const respondToOffer = useCallback(async (
    conversationId: string, messageId: string, status: "accepted" | "declined"
  ) => {
    await apiUpdateOfferStatus(messageId, status);
    setConversations((prev) =>
      prev.map((c) =>
        c.id === conversationId
          ? {
              ...c,
              messages: c.messages.map((m) =>
                m.id === messageId ? { ...m, offerStatus: status } : m
              ),
            }
          : c
      )
    );
  }, []);

  const deleteConversation = useCallback(async (conversationId: string) => {
    await apiDeleteConversation(conversationId);
    setConversations((prev) => prev.filter((c) => c.id !== conversationId));
  }, []);

  const getConversationsForUser = useCallback((userId: string) =>
    conversations
      .filter((c) => c.buyerId === userId || c.sellerId === userId)
      .sort((a, b) => new Date(b.lastMessageAt).getTime() - new Date(a.lastMessageAt).getTime()),
    [conversations]);

  const isConversationUnread = useCallback((conversationId: string, userId: string): boolean => {
    const conv = conversations.find((c) => c.id === conversationId);
    if (!conv) return false;
    const lastMsg = conv.messages[conv.messages.length - 1];
    if (!lastMsg || lastMsg.senderId === userId) return false;
    const lastRead = lastReadMap[conversationId];
    if (!lastRead) return true;
    return new Date(lastMsg.createdAt) > new Date(lastRead);
  }, [conversations, lastReadMap]);

  // Count conversations where the latest message is from someone else
  // and arrived after the user last read that conversation
  const unreadCount = useCallback((userId: string) => {
    const userConvs = getConversationsForUser(userId);
    return userConvs.reduce((count, conv) => {
      return isConversationUnread(conv.id, userId) ? count + 1 : count;
    }, 0);
  }, [getConversationsForUser, isConversationUnread]);

  return (
    <ChatContext.Provider value={{
      conversations,
      getConversation,
      getOrCreateConversation,
      sendMessage,
      sendImage,
      sendOffer,
      respondToOffer,
      getConversationsForUser,
      unreadCount,
      isConversationUnread,
      markAsRead,
      refreshConversation,
      deleteConversation,
    }}>
      {children}
    </ChatContext.Provider>
  );
}

export function useChat() {
  const ctx = useContext(ChatContext);
  if (!ctx) throw new Error("useChat must be used within ChatProvider");
  return ctx;
}
