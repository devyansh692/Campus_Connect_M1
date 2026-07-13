export interface Student {
  id: string;
  name: string;
  username: string;
  university: string;
  course: string;
  year: string;
  avatar: string;
  skills: string[];
  mutualConnections: number;
  bio?: string;
  interests?: string[];
  // "none": no relationship yet · "pending": a request exists in either
  // direction and hasn't been accepted · "connected": accepted.
  connectionStatus?: "none" | "pending" | "connected";
}

export interface Comment {
  id: string;
  author: Student;
  text: string;
  time: string;
  likes: number;
  dislikes: number;
  likedByMe?: boolean;
  dislikedByMe?: boolean;
  replies?: Comment[];
}

export interface Post {
  id: string;
  author: Student;
  time: string;
  title?: string;
  text: string;
  image?: string;
  tags: string[];
  skills: string[];
  lookingFor?: string;
  likes: number;
  comments: Comment[];
  shares: number;
  liked?: boolean;
}

export interface Group {
  id: string;
  name: string;
  category: string;
  cover: string;
  members: number;
  description: string;
  joined?: boolean;
  pinned?: string;
}

export interface Notification {
  id: string;
  type: "like" | "connection" | "invite" | "comment" | "accepted";
  actor: Student;
  content: string;
  time: string;
  unread: boolean;
}

export interface ConnectionRequest extends Student {
  connectionId: string;
}

export type ConversationSummary = {
  id: string;
  isGroup: boolean;
  title: string;
  avatar: string | null;
  otherUserId?: string; // for 1:1 chats, used to track online status
  lastMessagePreview: string | null;
  lastMessageAt: string | null;
  unreadCount: number;
};

export type ChatMessage = {
  id: string;
  clientId?: string; // present on optimistic messages, used to reconcile with the server echo
  conversationId: string;
  senderId: string;
  senderName: string;
  senderAvatar: string | null;
  content: string;
  createdAt: string;
  pending?: boolean; // true until the server acknowledges it
  failed?: boolean; // true if the server rejected/failed to send it
};