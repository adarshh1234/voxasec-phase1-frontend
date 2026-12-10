import { z } from "zod";

export const LoginSchema = z.object({
  email: z.string().email("Enter a valid work email"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});
export type LoginInput = z.infer<typeof LoginSchema>;

export const SignupSchema = z.object({
  name: z.string().min(2, "Full name is required"),
  organization: z.string().min(2, "Organization name is required"),
  email: z.string().email("Enter a valid work email"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});
export type SignupInput = z.infer<typeof SignupSchema>;

export const UserSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string().email(),
  role: z.enum(["owner", "admin", "member", "viewer"]),
  avatarInitials: z.string(),
});
export type User = z.infer<typeof UserSchema>;

export const OrganizationSchema = z.object({
  id: z.string(),
  name: z.string(),
  slug: z.string(),
  plan: z.enum(["Sandbox", "Pro Firewall", "Enterprise"]),
});
export type Organization = z.infer<typeof OrganizationSchema>;

export const AuthSessionSchema = z.object({
  token: z.string(),
  user: UserSchema,
  organizations: z.array(OrganizationSchema),
});
export type AuthSession = z.infer<typeof AuthSessionSchema>;
