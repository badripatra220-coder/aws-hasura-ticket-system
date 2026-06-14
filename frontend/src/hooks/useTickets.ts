import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ticketApi } from '../api/ticketApi';
import type { CreateTicketInput, TicketPriority, TicketStatus, UserRole } from '../types/domain';

export const ticketKeys = {
  all: ['tickets'] as const,
  detail: (ticketId: number) => ['tickets', ticketId] as const,
  engineers: ['engineers'] as const,
};

export function useTickets() {
  return useQuery({ queryKey: ticketKeys.all, queryFn: ticketApi.list, staleTime: 30_000 });
}

export function useTicket(ticketId: number) {
  return useQuery({ queryKey: ticketKeys.detail(ticketId), queryFn: () => ticketApi.get(ticketId), enabled: Number.isInteger(ticketId) });
}

export function useCreateTicket(userId: number, role: UserRole) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateTicketInput) => ticketApi.create(input, userId, role),
    onSuccess: async () => { await queryClient.invalidateQueries({ queryKey: ticketKeys.all }); },
  });
}

export function useUpdateTicket(ticketId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (changes: { status?: TicketStatus; priority?: TicketPriority; assigned_to?: number | null }) => ticketApi.update(ticketId, changes),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ticketKeys.all }),
        queryClient.invalidateQueries({ queryKey: ticketKeys.detail(ticketId) }),
      ]);
    },
  });
}

export function useAddComment(ticketId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (commentText: string) => ticketApi.addComment(ticketId, commentText),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ticketKeys.all }),
        queryClient.invalidateQueries({ queryKey: ticketKeys.detail(ticketId) }),
      ]);
    },
  });
}

export function useEngineers(enabled: boolean) {
  return useQuery({ queryKey: ticketKeys.engineers, queryFn: ticketApi.listEngineers, enabled, staleTime: 60_000 });
}
