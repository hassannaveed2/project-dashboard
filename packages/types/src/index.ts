export type Role = 'ADMIN' | 'MEMBER';
export type Priority = 'P1' | 'P2' | 'P3';
export type TaskStatus = 'NOT_STARTED' | 'STARTED' | 'ONGOING' | 'IN_PROGRESS' | 'COMPLETE';

export interface User {
  id: string;
  email: string;
  name: string;
  role: Role;
  avatar: string | null;
  createdAt: string;
}

export interface Project {
  id: string;
  name: string;
  description: string | null;
  ownerId: string;
  members: User[];
  createdAt: string;
}

export interface Column {
  id: string;
  title: string;
  order: number;
  projectId: string;
  tasks: Task[];
}

export interface Task {
  id: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: Priority;
  order: number;
  columnId: string;
  assigneeId: string | null;
  assignee: User | null;
  dueDate: string | null;
  startDate: string | null;
  commentCount: number;
  likeCount: number;
  coverImage: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Comment {
  id: string;
  body: string;
  authorId: string;
  author: User;
  taskId: string;
  createdAt: string;
}

// API response shapes
export interface AuthResponse {
  user: User;
}

export interface ProjectWithColumns extends Project {
  columns: Column[];
}
