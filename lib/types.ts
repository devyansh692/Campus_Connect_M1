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
  connected?: boolean;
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
