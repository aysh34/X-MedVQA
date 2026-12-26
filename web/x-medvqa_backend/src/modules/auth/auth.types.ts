export type AppPrincipal = {
  id: string;
  clerkUserId: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  role: "Student" | "Radiologist" | "Admin";
  permissions: ReadonlySet<string>;
};
