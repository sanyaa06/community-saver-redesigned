export const ROLES = {
  CITIZEN: 'CITIZEN',
  STAFF: 'STAFF',
  ADMIN: 'ADMIN',
} as const;

export type UserRole = typeof ROLES[keyof typeof ROLES];
