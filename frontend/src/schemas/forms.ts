import { z } from 'zod';

export const loginFormSchema = z.object({
  email: z.string().trim().email('Enter a valid email address.'),
  password: z.string().min(12, 'Password must contain at least 12 characters.').max(128),
});

export const ticketFormSchema = z.object({
  title: z.string().trim().min(5, 'Title must contain at least 5 characters.').max(200),
  description: z.string().trim().min(10, 'Description must contain at least 10 characters.').max(4000),
  category: z.enum(['Hardware', 'Software', 'Network', 'Email', 'Access', 'Other']),
  priority: z.enum(['Low', 'Medium', 'High', 'Critical']),
});

export const commentFormSchema = z.object({
  commentText: z.string().trim().min(1, 'Enter a comment.').max(2000),
});

export type LoginFormValues = z.infer<typeof loginFormSchema>;
export type TicketFormValues = z.infer<typeof ticketFormSchema>;
export type CommentFormValues = z.infer<typeof commentFormSchema>;
