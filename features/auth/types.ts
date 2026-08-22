export type Role = 'admin' | 'manager' | 'staff';
export type AccountStatus = 'active' | 'disabled';

export interface LoginInput {
  email: string;
  password: string;
}

export interface CurrentUser {
  id: string;
  email: string;
  role: Role;
  displayName: string | null;
}
