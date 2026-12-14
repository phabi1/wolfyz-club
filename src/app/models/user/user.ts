import type { RoleRef } from './role';

/** Account of the auth (OIDC) server, managed through its /api/users API. */
export type User = {
  id: string;
  email: string;
  email_verified: boolean;
  /** The user must replace the password at their next sign-in. */
  password_temporary: boolean;
  name: string;
  firstname: string | null;
  lastname: string | null;
  roles: RoleRef[];
  created_at: Date | null;
};

export type UserCreate = {
  email: string;
  firstname: string;
  lastname: string;
  /** Optional: without it, the user sets a password through "forgot password". */
  password?: string;
  /** With the password: the user must replace it at their next sign-in. */
  password_temporary?: boolean;
  name?: string;
  email_verified?: boolean;
  /** Role identifiers. */
  roles?: string[];
};

export type UserUpdate = Partial<UserCreate>;

/** A user who can take the attendance of the lessons, to assign to a lesson (GET /api/coaches) */
export type Coach = {
  id: string;
  name: string | null;
  firstname: string | null;
  lastname: string | null;
  email: string | null;
};
