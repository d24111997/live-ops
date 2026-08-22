/** Key factory cho TanStack Query — dùng chung toàn app. */
export const queryKeys = {
  sessions: (filters: { date?: string; roomId?: string; staffId?: string } = {}) =>
    ['sessions', filters] as const,
  dashboard: (filters: { date?: string; roomId?: string; staffId?: string } = {}) =>
    ['dashboard', filters] as const,
  rooms: () => ['rooms'] as const,
  users: () => ['users'] as const,
  managers: () => ['managers'] as const,
};
