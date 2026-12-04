import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { assertOrg, assertRole, loadActor, logAudit } from "@/lib/org.server";
import { seedDemo, clearDemo } from "@/lib/demo.server";

const asList = (result) => (Array.isArray(result) ? result : result?.items || []);

export const getSession = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const actor = await loadActor(context);
    if (!actor.orgId) return { actor, organization: null, driver: null, needsOnboarding: true };

    const sr = context.getBase44().asServiceRole;
    const organization = await sr.entities.Organization.get(actor.orgId).catch(() => null);
    const driver = actor.driverId ? await sr.entities.Driver.get(actor.driverId).catch(() => null) : null;

    return { actor, organization, driver, needsOnboarding: !organization };
  });

export const createOrg = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      name: z.string().min(2).max(80),
      address: z.string().max(240).optional(),
      contactNumber: z.string().max(30).optional(),
    })
  )
  .handler(async ({ data, context }) => {
    const actor = await loadActor(context);
    if (actor.orgId) throw Object.assign(new Error("This account already belongs to an organisation."), { status: 400 });

    const sr = context.getBase44().asServiceRole;
    const organization = await sr.entities.Organization.create({
      name: data.name,
      organizationCode: `LS${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
      address: data.address || "",
      contactNumber: data.contactNumber || "",
      status: "active",
      isDemo: false,
    });

    await sr.entities.User.update(actor.userId, { organizationId: organization.id, orgRole: "org_admin" });

    await logAudit(
      sr,
      { ...actor, orgId: organization.id, role: "org_admin" },
      {
        action: "organization.created",
        entityType: "Organization",
        entityId: organization.id,
        description: `Organisation ${organization.name} created`,
        isDemo: false,
      }
    );

    return { id: organization.id, name: organization.name };
  });

export const updateOrg = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      name: z.string().min(2).max(80),
      address: z.string().max(240).optional(),
      contactNumber: z.string().max(30).optional(),
      organizationCode: z.string().max(12).optional(),
    })
  )
  .handler(async ({ data, context }) => {
    const actor = await loadActor(context);
    assertRole(actor, ["org_admin"]);
    const sr = context.getBase44().asServiceRole;
    await sr.entities.Organization.update(assertOrg(actor), {
      name: data.name,
      address: data.address || "",
      contactNumber: data.contactNumber || "",
      organizationCode: data.organizationCode || "",
    });
    await logAudit(sr, actor, {
      action: "organization.updated",
      entityType: "Organization",
      entityId: actor.orgId,
      description: "Organisation profile updated",
    });
    return { ok: true };
  });

export const setDemoMode = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ enabled: z.boolean() }))
  .handler(async ({ data, context }) => {
    const actor = await loadActor(context);
    assertOrg(actor);
    const sr = context.getBase44().asServiceRole;
    await sr.entities.User.update(actor.userId, { demoMode: data.enabled });
    return { demoMode: data.enabled };
  });

export const setLanguage = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ language: z.enum(["en", "hi", "kn"]) }))
  .handler(async ({ data, context }) => {
    const actor = await loadActor(context);
    const sr = context.getBase44().asServiceRole;
    await sr.entities.User.update(actor.userId, { preferredLanguage: data.language });
    return { language: data.language };
  });

export const seedDemoData = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const actor = await loadActor(context);
    assertRole(actor, ["org_admin", "manager"]);
    const sr = context.getBase44().asServiceRole;
    await clearDemo(sr, actor);
    const counts = await seedDemo(sr, actor);
    await sr.entities.User.update(actor.userId, { demoMode: true });
    await logAudit(sr, actor, {
      action: "demo.seeded",
      entityType: "Organization",
      entityId: actor.orgId,
      description: `Demo dataset seeded (${counts.shipments} shipments)`,
      isDemo: true,
    });
    return counts;
  });

export const clearDemoData = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const actor = await loadActor(context);
    assertRole(actor, ["org_admin", "manager"]);
    const sr = context.getBase44().asServiceRole;
    await clearDemo(sr, actor);
    await sr.entities.User.update(actor.userId, { demoMode: false });
    return { ok: true };
  });

export const getDashboard = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const actor = await loadActor(context);
    const orgId = assertOrg(actor);
    const sr = context.getBase44().asServiceRole;
    const query = { organizationId: orgId, isDemo: actor.isDemo };
    const shipmentQuery = actor.role === "driver" ? { ...query, assignedDriverId: actor.driverId } : query;
    const financeQuery = actor.role === "driver" ? { ...query, driverId: actor.driverId } : query;

    const [shipments, drivers, vehicles, expenses, cash, issues] = await Promise.all([
      sr.entities.Shipment.filter(shipmentQuery, { sort: "-created_date", limit: 500 }).then(asList),
      sr.entities.Driver.filter(query, { limit: 200 }).then(asList),
      sr.entities.Vehicle.filter(query, { limit: 200 }).then(asList),
      sr.entities.Expense.filter(financeQuery, { limit: 500 }).then(asList),
      sr.entities.CashCollection.filter(financeQuery, { limit: 500 }).then(asList),
      sr.entities.VehicleIssue.filter(financeQuery, { limit: 200 }).then(asList),
    ]);

    const countBy = (list, key) =>
      list.reduce((acc, item) => {
        acc[item[key]] = (acc[item[key]] || 0) + 1;
        return acc;
      }, {});

    const shipmentStatus = countBy(shipments, "status");
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const activeStatuses = ["assigned", "picked_up", "in_transit"];
    const activeShipments = shipments.filter((s) => activeStatuses.includes(s.status)).length;
    const delivered = shipmentStatus.delivered || 0;
    const failed = shipmentStatus.failed || 0;
    const delayed = shipments.filter(
      (s) => activeStatuses.includes(s.status) && s.scheduledDate && new Date(s.scheduledDate) < today
    ).length;

    const expenseTotal = expenses.reduce((sum, e) => sum + (e.amountPaise || 0), 0);
    const cashTotal = cash.reduce((sum, c) => sum + (c.amountPaise || 0), 0);
    const pendingCash = cash.filter((c) => c.reconciliationStatus === "pending");
    const pendingExpenses = expenses.filter((e) => e.reconciliationStatus === "pending");

    const days = Array.from({ length: 14 }, (_, index) => {
      const day = new Date();
      day.setHours(0, 0, 0, 0);
      day.setDate(day.getDate() - (13 - index));
      return day;
    });

    const trend = days.map((day) => {
      const next = new Date(day);
      next.setDate(day.getDate() + 1);
      const booked = shipments.filter((s) => {
        const created = new Date(s.created_date);
        return created >= day && created < next;
      }).length;
      const completed = shipments.filter((s) => {
        if (!s.deliveredAt) return false;
        const when = new Date(s.deliveredAt);
        return when >= day && when < next;
      }).length;
      return {
        label: day.toLocaleDateString("en-IN", { day: "2-digit", month: "short" }),
        shipments: booked,
        delivered: completed,
      };
    });

    const expenseMix = ["fuel", "maintenance", "toll", "food", "parking", "other"].map((category) => ({
      label: category,
      amountPaise: expenses.filter((e) => e.category === category).reduce((sum, e) => sum + (e.amountPaise || 0), 0),
    }));

    const driverById = drivers.reduce((acc, driver) => ({ ...acc, [driver.id]: driver }), {});

    return {
      hasData: shipments.length > 0 || drivers.length > 0,
      kpis: {
        totalShipments: shipments.length,
        activeShipments,
        delivered,
        delayed,
        successRate: delivered + failed ? Math.round((delivered / (delivered + failed)) * 100) : 0,
        drivers: drivers.length,
        activeDrivers: drivers.filter((d) => d.status === "active").length,
        availableVehicles: vehicles.filter((v) => v.status === "available").length,
        utilisationPct: vehicles.length
          ? Math.round((vehicles.filter((v) => ["on_trip", "maintenance"].includes(v.status)).length / vehicles.length) * 100)
          : 0,
        expensesPaise: expenseTotal,
        cashCollectedPaise: cashTotal,
        outstandingPaise: pendingCash.reduce((sum, c) => sum + (c.amountPaise || 0), 0),
        pendingReconciliations: pendingCash.length + pendingExpenses.length,
      },
      trend,
      statusMix: [
        { label: "Delivered", value: delivered, color: "#10B981" },
        { label: "In transit", value: shipmentStatus.in_transit || 0, color: "#2E6BFF" },
        { label: "Assigned", value: shipmentStatus.assigned || 0, color: "#6366F1" },
        { label: "Created", value: shipmentStatus.created || 0, color: "#94A3B8" },
        { label: "Failed", value: failed, color: "#F43F5E" },
        { label: "Cancelled", value: shipmentStatus.cancelled || 0, color: "#CBD5E1" },
      ],
      expenseMix,
      vehicles: vehicles.slice(0, 4).map((vehicle) => ({
        id: vehicle.id,
        registrationNumber: vehicle.registrationNumber,
        vehicleType: vehicle.vehicleType,
        status: vehicle.status,
        driverName: driverById[vehicle.assignedDriverId]?.name || null,
      })),
      recent: shipments.slice(0, 5).map((shipment) => ({
        id: shipment.id,
        shipmentId: shipment.shipmentId,
        customerName: shipment.customerName,
        pickupAddress: shipment.pickupAddress,
        deliveryAddress: shipment.deliveryAddress,
        status: shipment.status,
        scheduledDate: shipment.scheduledDate,
      })),
      issues: issues
        .filter((issue) => issue.status !== "resolved")
        .slice(0, 4)
        .map((issue) => ({
          id: issue.id,
          issueType: issue.issueType,
          severity: issue.severity,
          vehicle: vehicles.find((vehicle) => vehicle.id === issue.vehicleId)?.registrationNumber || "Vehicle",
        })),
    };
  });

export const listMembers = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const actor = await loadActor(context);
    const orgId = assertOrg(actor);
    assertRole(actor, ["org_admin", "manager", "auditor_readonly"]);
    const sr = context.getBase44().asServiceRole;
    const users = await sr.entities.User.filter({ organizationId: orgId }).catch(() => []);
    return asList(users).map((user) => ({
      id: user.id,
      full_name: user.full_name,
      email: user.email,
      orgRole: user.orgRole || "auditor_readonly",
      created_date: user.created_date,
    }));
  });

export const addMember = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ email: z.string().email(), role: z.enum(["org_admin", "manager", "driver", "auditor_readonly"]) }))
  .handler(async ({ data, context }) => {
    const actor = await loadActor(context);
    assertRole(actor, ["org_admin"]);
    const sr = context.getBase44().asServiceRole;

    const matches = asList(await sr.entities.User.filter({ email: data.email }).catch(() => []));
    if (!matches.length) {
      await sr.users.inviteUser(data.email, "user");
      return { invited: true, message: "Invitation sent. Set their role once they sign in." };
    }

    await sr.entities.User.update(matches[0].id, { organizationId: assertOrg(actor), orgRole: data.role });
    await logAudit(sr, actor, {
      action: "member.added",
      entityType: "User",
      entityId: matches[0].id,
      description: `${data.email} added as ${data.role.replace(/_/g, " ")}`,
    });
    return { invited: false, message: "Member added to your organisation." };
  });

export const updateMemberRole = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      userId: z.string().min(1),
      role: z.enum(["org_admin", "manager", "driver", "auditor_readonly"]),
    })
  )
  .handler(async ({ data, context }) => {
    const actor = await loadActor(context);
    assertRole(actor, ["org_admin"]);
    const sr = context.getBase44().asServiceRole;
    const target = await sr.entities.User.get(data.userId).catch(() => null);
    if (!target || target.organizationId !== assertOrg(actor)) {
      throw Object.assign(new Error("That member is not in your organisation."), { status: 404 });
    }
    await sr.entities.User.update(data.userId, { orgRole: data.role });
    await logAudit(sr, actor, {
      action: "member.role_changed",
      entityType: "User",
      entityId: data.userId,
      description: `${target.email} role changed to ${data.role.replace(/_/g, " ")}`,
    });
    return { ok: true };
  });