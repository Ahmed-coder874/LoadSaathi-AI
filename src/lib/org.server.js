export const ROLE_LABELS = {
  org_admin: "Organisation admin",
  manager: "Logistics manager",
  driver: "Driver",
  auditor_readonly: "Auditor (read-only)",
};

export const ROLES = ["org_admin", "manager", "driver", "auditor_readonly"];

// Every request derives the organisation and role from the stored user record.
// Nothing supplied by the browser is trusted.
export function resolveActor(user) {
  const orgId = user?.organizationId || null;
  let role = user?.orgRole || null;
  if (!role && orgId) role = "auditor_readonly";

  return {
    userId: user?.id,
    name: user?.full_name || user?.email || "Unknown user",
    email: user?.email,
    orgId,
    role,
    driverId: user?.driverId || null,
    isDemo: Boolean(user?.demoMode),
    preferredLanguage: user?.preferredLanguage || "en",
    canManage: role === "org_admin" || role === "manager",
    canAdmin: role === "org_admin",
    canReadFinance: role === "org_admin" || role === "manager" || role === "auditor_readonly",
    canSubmitFinance: role === "driver" || role === "org_admin" || role === "manager",
  };
}

// The platform user record from auth.me() carries only built-in fields, so the
// organisation, role and demo preference are read from the User entity server-side.
export async function loadActor(context) {
  const sr = context.getBase44().asServiceRole;
  const record = await sr.entities.User.get(context.user.id).catch(() => null);
  return resolveActor({ ...context.user, ...(record || {}) });
}

export function assertOrg(actor) {
  if (!actor.orgId) {
    throw Object.assign(new Error("No organisation is linked to this account yet."), { status: 400 });
  }
  return actor.orgId;
}

export function assertRole(actor, allowed) {
  if (!allowed.includes(actor.role)) {
    throw Object.assign(new Error("You do not have permission to do that."), { status: 403 });
  }
}

export function scope(actor, extra = {}) {
  return { organizationId: assertOrg(actor), isDemo: actor.isDemo, ...extra };
}

export async function logAudit(sr, actor, { action, entityType, entityId, description, source = "manual", isDemo }) {
  await sr.entities.AuditLog.create({
    organizationId: assertOrg(actor),
    actorId: actor.userId,
    actorName: actor.name,
    actorRole: actor.role,
    action,
    entityType: entityType || null,
    entityId: entityId || null,
    timestamp: new Date().toISOString(),
    description,
    source,
    isDemo: isDemo ?? actor.isDemo,
  });
}