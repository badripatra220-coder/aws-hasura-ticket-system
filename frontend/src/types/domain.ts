export type UserRole = 'employee' | 'support_engineer' | 'administrator';
export type TicketStatus = 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED';
export type TicketPriority = 'Low' | 'Medium' | 'High' | 'Critical';
export type TicketCategory = 'Hardware' | 'Software' | 'Network' | 'Email' | 'Access' | 'Other';

export interface User {
  userId: number;
  fullName: string;
  email: string;
  role: UserRole;
  department: string | null;
}

export interface GraphqlUser {
  user_id: number;
  full_name: string;
  email: string;
  role: UserRole;
  department: string | null;
}

export interface TicketComment {
  comment_id: number;
  ticket_id: number;
  commented_by: number;
  comment_text: string;
  created_at: string;
  commenter: GraphqlUser | null;
}

export interface TicketHistory {
  history_id: number;
  field_name: string;
  old_value: string | null;
  new_value: string | null;
  changed_by: number;
  changed_at: string;
  changed_by_user: GraphqlUser | null;
}

export interface Ticket {
  ticket_id: number;
  title: string;
  description: string;
  category: TicketCategory;
  priority: TicketPriority;
  status: TicketStatus;
  created_by: number;
  assigned_to: number | null;
  created_at: string;
  updated_at: string;
  resolved_at: string | null;
  closed_at: string | null;
  creator: GraphqlUser | null;
  assignee: GraphqlUser | null;
  comments: TicketComment[];
  history: TicketHistory[];
}

export interface CreateTicketInput {
  title: string;
  description: string;
  category: TicketCategory;
  priority: TicketPriority;
}
