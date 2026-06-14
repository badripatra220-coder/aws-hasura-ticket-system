import { graphqlRequest } from './graphqlClient';
import type { CreateTicketInput, GraphqlUser, Ticket, TicketPriority, TicketStatus, UserRole } from '../types/domain';

const TICKET_FIELDS = `
  ticket_id title description category priority status created_by assigned_to
  created_at updated_at resolved_at closed_at
  creator { user_id full_name email role department }
  assignee { user_id full_name email role department }
`;

const LIST_TICKETS = `
  query ListTickets {
    tickets(order_by: { updated_at: desc }) {
      ${TICKET_FIELDS}
      comments(order_by: { created_at: asc }) {
        comment_id ticket_id commented_by comment_text created_at
        commenter { user_id full_name email role department }
      }
      history(order_by: { changed_at: desc }, limit: 25) {
        history_id field_name old_value new_value changed_by changed_at
        changed_by_user { user_id full_name email role department }
      }
    }
  }
`;

const GET_TICKET = `
  query GetTicket($ticketId: Int!) {
    tickets_by_pk(ticket_id: $ticketId) {
      ${TICKET_FIELDS}
      comments(order_by: { created_at: asc }) {
        comment_id ticket_id commented_by comment_text created_at
        commenter { user_id full_name email role department }
      }
      history(order_by: { changed_at: desc }, limit: 50) {
        history_id field_name old_value new_value changed_by changed_at
        changed_by_user { user_id full_name email role department }
      }
    }
  }
`;

const CREATE_TICKET = `
  mutation CreateTicket($object: tickets_insert_input!) {
    insert_tickets_one(object: $object) { ${TICKET_FIELDS} }
  }
`;

const UPDATE_TICKET = `
  mutation UpdateTicket($ticketId: Int!, $changes: tickets_set_input!) {
    update_tickets_by_pk(pk_columns: { ticket_id: $ticketId }, _set: $changes) {
      ${TICKET_FIELDS}
    }
  }
`;

const ADD_COMMENT = `
  mutation AddComment($object: ticket_comments_insert_input!) {
    insert_ticket_comments_one(object: $object) {
      comment_id ticket_id commented_by comment_text created_at
      commenter { user_id full_name email role department }
    }
  }
`;

const LIST_ENGINEERS = `
  query ListEngineers {
    users(where: { role: { _eq: "support_engineer" }, is_active: { _eq: true } }, order_by: { full_name: asc }) {
      user_id full_name email role department
    }
  }
`;

export const ticketApi = {
  async list(): Promise<Ticket[]> {
    const data = await graphqlRequest<{ tickets: Ticket[] }>(LIST_TICKETS);
    return data.tickets;
  },

  async get(ticketId: number): Promise<Ticket> {
    const data = await graphqlRequest<{ tickets_by_pk: Ticket | null }>(GET_TICKET, { ticketId });
    if (!data.tickets_by_pk) throw new Error('Ticket not found or access is not permitted.');
    return data.tickets_by_pk;
  },

  async create(input: CreateTicketInput, userId: number, role: UserRole): Promise<Ticket> {
    const object: Record<string, unknown> = { ...input };
    if (role === 'administrator') object.created_by = userId;
    const data = await graphqlRequest<{ insert_tickets_one: Ticket | null }>(CREATE_TICKET, { object });
    if (!data.insert_tickets_one) throw new Error('The ticket was not created.');
    return { ...data.insert_tickets_one, comments: [], history: [] };
  },

  async update(ticketId: number, changes: {
    status?: TicketStatus;
    priority?: TicketPriority;
    assigned_to?: number | null;
  }): Promise<Ticket> {
    const data = await graphqlRequest<{ update_tickets_by_pk: Ticket | null }>(UPDATE_TICKET, { ticketId, changes });
    if (!data.update_tickets_by_pk) throw new Error('The ticket was not updated.');
    return { ...data.update_tickets_by_pk, comments: [], history: [] };
  },

  async addComment(ticketId: number, commentText: string): Promise<void> {
    await graphqlRequest(ADD_COMMENT, { object: { ticket_id: ticketId, comment_text: commentText } });
  },

  async listEngineers(): Promise<GraphqlUser[]> {
    const data = await graphqlRequest<{ users: GraphqlUser[] }>(LIST_ENGINEERS);
    return data.users;
  },
};
