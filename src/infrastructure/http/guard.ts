export function requireUser(req: { user?: string }) {
  if (!req.user) throw new Error("unauthorized");
}
