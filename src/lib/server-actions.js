import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { assertOrg, assertRole, loadActor, logAudit } from "@/lib/org.server";
import {
  performAssignDriver,
  performCreateCash,
  performCreateExpense,
  performCreateShipment,
  performReconcile,
  performReportIssue,
  performShipmentStatus,
} from "@/lib/actions.server";

const srOf = (context) => context.getBase44().asServiceRole;

export const createShipment = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      customerName: z.string().min(2).max(160),
      customerType: z.string().optional(),
      consignmentType: z.string().optional(),
      pickupAddress: z.string().min(2).max(200),
      deliveryAddress: z.string().min(2).max(200),
      scheduledDate: z.string().optional(),
      priority: z.string().optional(),
      deliveryNotes: z.string().max(400).optional(),
      driverId: z.string().optional().nullable(),
      vehicleId: z.string().optional().nullable(),
    })
  )
  .handler(async ({ data, context }) => {
    const actor = await loadActor(context);
    return performCreateShipment(srOf(context), actor, data);
  });

export const updateShipment = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      id: z.string().min(1),
      customerName: z.string().min(2).max(160).optional(),
      pickupAddress: z.string().max(200).optional(),
      deliveryAddress: z.string().max(200).optional(),
      scheduledDate: z.string().optional(),
      priority: z.string().optional(),
      deliveryNotes: z.string().max(400).optional(),
    })
  )
  .handler(async ({ data, context }) => {
    const actor = await loadActor(context);
    assertRole(actor, ["org_admin", "manager"]);
    const sr = srOf(context);
    const shipment = await sr.entities.Shipment.get(data.id).catch(() => null);
    if (!shipment || shipment.organizationId !== assertOrg(actor)) {
      throw Object.assign(new Error("Shipment not found."), { status: 404 });
    }
    const patch = { ...data };
    delete patch.id;
    await sr.entities.Shipment.update(data.id, patch);
    await logAudit(sr, actor, {
      action: "shipment.updated",
      entityType: "Shipment",
      entityId: data.id,
      description: `${shipment.shipmentId} details updated`,
      isDemo: shipment.isDemo,
    });
    return { ok: true };
  });

export const transitionShipment = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      shipmentId: z.string().min(1),
      status: z.enum(["assigned", "picked_up", "in_transit", "delivered", "failed", "cancelled"]),
      recipientName: z.string().max(160).optional(),
      proofOfDelivery: z.string().max(300).optional(),
    })
  )
  .handler(async ({ data, context }) => performShipmentStatus(srOf(context), await loadActor(context), data));

export const assignShipment = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ shipmentId: z.string().min(1), driverId: z.string().nullable(), vehicleId: z.string().nullable().optional() }))
  .handler(async ({ data, context }) => performAssignDriver(srOf(context), await loadActor(context), data));

export const createExpense = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      driverId: z.string().optional().nullable(),
      vehicleId: z.string().optional().nullable(),
      category: z.enum(["fuel", "maintenance", "toll", "food", "parking", "other"]),
      amountPaise: z.number().int().positive(),
      description: z.string().max(400).optional(),
      expenseDate: z.string().optional(),
    })
  )
  .handler(async ({ data, context }) => performCreateExpense(srOf(context), await loadActor(context), data));

export const createCashCollection = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      driverId: z.string().optional().nullable(),
      shipmentId: z.string().optional().nullable(),
      amountPaise: z.number().int().positive(),
      collectionDate: z.string().optional(),
      paymentMode: z.enum(["cash", "upi", "bank_transfer", "cheque"]).optional(),
      reference: z.string().max(200).optional(),
    })
  )
  .handler(async ({ data, context }) => performCreateCash(srOf(context), await loadActor(context), data));

export const reconcileEntry = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ entity: z.enum(["Expense", "CashCollection"]), id: z.string().min(1), decision: z.enum(["reconcile", "dispute"]) }))
  .handler(async ({ data, context }) => performReconcile(srOf(context), await loadActor(context), data));

export const createIssue = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      vehicleId: z.string().min(1),
      driverId: z.string().optional().nullable(),
      issueType: z.enum(["breakdown", "tyre", "engine", "accident", "maintenance", "other"]),
      description: z.string().max(500).optional(),
      severity: z.enum(["low", "medium", "high", "critical"]),
    })
  )
  .handler(async ({ data, context }) => performReportIssue(srOf(context), await loadActor(context), data));

export const updateIssue = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      id: z.string().min(1),
      status: z.enum(["reported", "in_repair", "resolved"]),
      followUpNotes: z.string().max(500).optional(),
    })
  )
  .handler(async ({ data, context }) => {
    const actor = await loadActor(context);
    assertRole(actor, ["org_admin", "manager"]);
    const sr = srOf(context);
    const issue = await sr.entities.VehicleIssue.get(data.id).catch(() => null);
    if (!issue || issue.organizationId !== assertOrg(actor)) {
      throw Object.assign(new Error("Issue not found."), { status: 404 });
    }
    await sr.entities.VehicleIssue.update(data.id, { status: data.status, followUpNotes: data.followUpNotes || issue.followUpNotes || "" });
    if (data.status === "resolved" && issue.vehicleId) {
      await sr.entities.Vehicle.update(issue.vehicleId, { status: "available" }).catch(() => null);
    }
    await logAudit(sr, actor, {
      action: "issue.status_changed",
      entityType: "VehicleIssue",
      entityId: data.id,
      description: `Issue marked ${data.status.replace(/_/g, " ")}`,
      isDemo: issue.isDemo,
    });
    return { ok: true };
  });

export const createDriver = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      name: z.string().min(2).max(120),
      phone: z.string().max(20).optional(),
      licenseNumber: z.string().max(40).optional(),
      assignedVehicleId: z.string().optional().nullable(),
    })
  )
  .handler(async ({ data, context }) => {
    const actor = await loadActor(context);
    assertRole(actor, ["org_admin", "manager"]);
    const sr = srOf(context);
    const driver = await sr.entities.Driver.create({
      organizationId: assertOrg(actor),
      name: data.name,
      phone: data.phone || "",
      licenseNumber: data.licenseNumber || "",
      assignedVehicleId: data.assignedVehicleId || null,
      status: "active",
      isDemo: actor.isDemo,
    });
    if (data.assignedVehicleId) {
      await sr.entities.Vehicle.update(data.assignedVehicleId, { assignedDriverId: driver.id }).catch(() => null);
    }
    await logAudit(sr, actor, {
      action: "driver.created",
      entityType: "Driver",
      entityId: driver.id,
      description: `Driver ${driver.name} added`,
    });
    return { id: driver.id };
  });

export const updateDriver = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      id: z.string().min(1),
      status: z.enum(["active", "on_leave", "inactive"]).optional(),
      phone: z.string().max(20).optional(),
      licenseNumber: z.string().max(40).optional(),
      assignedVehicleId: z.string().optional().nullable(),
    })
  )
  .handler(async ({ data, context }) => {
    const actor = await loadActor(context);
    assertRole(actor, ["org_admin", "manager"]);
    const sr = srOf(context);
    const driver = await sr.entities.Driver.get(data.id).catch(() => null);
    if (!driver || driver.organizationId !== assertOrg(actor)) {
      throw Object.assign(new Error("Driver not found."), { status: 404 });
    }
    const patch = { ...data };
    delete patch.id;
    await sr.entities.Driver.update(data.id, patch);
    await logAudit(sr, actor, {
      action: "driver.updated",
      entityType: "Driver",
      entityId: data.id,
      description: `Driver ${driver.name} updated`,
    });
    return { ok: true };
  });

export const createVehicle = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      registrationNumber: z.string().min(4).max(20),
      vehicleType: z.enum(["Tempo", "Pickup", "Mini truck", "Auto", "Van", "Truck"]),
      model: z.string().max(80).optional(),
      capacity: z.string().max(40).optional(),
      currentLocation: z.string().max(120).optional(),
      assignedDriverId: z.string().optional().nullable(),
    })
  )
  .handler(async ({ data, context }) => {
    const actor = await loadActor(context);
    assertRole(actor, ["org_admin", "manager"]);
    const sr = srOf(context);
    const vehicle = await sr.entities.Vehicle.create({
      organizationId: assertOrg(actor),
      registrationNumber: data.registrationNumber.toUpperCase(),
      vehicleType: data.vehicleType,
      model: data.model || "",
      capacity: data.capacity || "",
      currentLocation: data.currentLocation || "",
      assignedDriverId: data.assignedDriverId || null,
      status: "available",
      isDemo: actor.isDemo,
    });
    if (data.assignedDriverId) {
      await sr.entities.Driver.update(data.assignedDriverId, { assignedVehicleId: vehicle.id }).catch(() => null);
    }
    await logAudit(sr, actor, {
      action: "vehicle.created",
      entityType: "Vehicle",
      entityId: vehicle.id,
      description: `Vehicle ${vehicle.registrationNumber} added`,
    });
    return { id: vehicle.id };
  });

export const updateVehicle = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      id: z.string().min(1),
      status: z.enum(["available", "on_trip", "maintenance", "inactive"]).optional(),
      currentLocation: z.string().max(120).optional(),
      assignedDriverId: z.string().optional().nullable(),
    })
  )
  .handler(async ({ data, context }) => {
    const actor = await loadActor(context);
    assertRole(actor, ["org_admin", "manager"]);
    const sr = srOf(context);
    const vehicle = await sr.entities.Vehicle.get(data.id).catch(() => null);
    if (!vehicle || vehicle.organizationId !== assertOrg(actor)) {
      throw Object.assign(new Error("Vehicle not found."), { status: 404 });
    }
    const patch = { ...data };
    delete patch.id;
    await sr.entities.Vehicle.update(data.id, patch);
    await logAudit(sr, actor, {
      action: "vehicle.updated",
      entityType: "Vehicle",
      entityId: data.id,
      description: `Vehicle ${vehicle.registrationNumber} updated`,
    });
    return { ok: true };
  });