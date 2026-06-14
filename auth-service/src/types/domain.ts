export const roles = ['employee', 'support_engineer', 'administrator'] as const;
export type UserRole = (typeof roles)[number];

export interface PublicUser {
  userId: number;
  fullName: string;
  email: string;
  role: UserRole;
  department: string | null;
}

export interface DatabaseUser extends PublicUser {
  passwordHash: string;
  isActive: boolean;
  lockedUntil: Date | null;
}

export interface AuthenticatedUser {
  userId: number;
  role: UserRole;
  email: string;
}
