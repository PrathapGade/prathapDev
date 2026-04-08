export type JwtUser = {
  sub: number;
  uuid: string;
  email: string;
  tenantId: number | null;
  roles: string[];
  permissions: string[];
  isSuperAdmin: boolean;
};
