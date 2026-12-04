import { assertOrg, assertRole, logAudit } from "@/lib/org.server";

export const SHIPMENT_TRANSITIONS = {
  created: ["assigned", "cancelled"],
  assigned: ["picked_up", "failed", "cancelled"],
  picked_up: ["in_transit", "failed", "cancelled"],
  in_transit: ["delivered", "failed", "cancelled"],
  delivered: [],
  failed: ["assigned", "cancelled"],
  cancelled: [],
};

export const EXPENSE_CATEGORIES = ["fuel", "maintenance", "toll", "food", "parking", "other"];
export const PAYMENT_MODES = ["cash", "upi", "bank_transfer", "cheque"];

function fail(message, status = 400) {
  throw Object.assign(new Error(message), { status });
}

function assertAmount(amountPaise) {
  const amount = Number(amountPaise);
  if (!Number.isInteger(amount) || amount <= 0) fail("Amount must be a whole number of paise greater than zero.");
  if (amount > 100000000) fail("Amount looks too large. Check the figure and try again.");
  return amount;
}

async function loadShipment(sr, actor, shipmentId) {
  const shipment = await sr.entities.Shipment.get(shipmentId).catch(() => null);
  if (!shipment || shipment.organizationId !== assertOrg(actor)) fail("Shipment not found in your organisation.", 404);
  return shipment;
}

export async function performShipmentStatus(sr, actor, payload) {
  assertRole(actor, ["org_admin", "manager", "driver"]);
  const shipment = await loadShipment(sr, actor, payload.shipmentId);
  if (actor.role === "driver" && shipment.assignedDriverId !== actor.driverId) {
    fail("This shipment is not assigned to you.", 403);
  }
  const allowed = SHIPMENT_TRANSITIONS[shipment.status] || [];
  if (!allowed.includes(payload.status)) {
    fail(
      `Cannot move a ${String(shipment.status).replace(/_/g, " ")} shipment to ${String(payload.status).replace(/_/g, " ")}.`
    );
  }

  const patch = { status: payload.status };
  if (payload.status === "delivered") patch.deliveredAt = new Date().toISOString();
  await sr.entities.Shipment.update(shipment.id, patch);

  if (payload.status === "delivered") {
    await sr.entities.Delivery.create({
      organizationId: shipment.organizationId,
      shipmentId: shipment.id,
      driverId: shipment.assignedDriverId || actor.driverId || null,
      deliveryDate: new Date().toISOString(),
      recipientName: payload.recipientName || shipment.customerName,
      proofOfDelivery: payload.proofOfDelivery || "Marked delivered from the LoadSaathi console",
      status: "delivered",
      isDemo: shipment.isDemo,
    });
    if (shipment.assignedVehicleId) {
      const vehicle = await sr.entities.Vehicle.get(shipment.assignedVehicleId).catch(() => null);
      if (vehicle && vehicle.status === "on_trip") {
        await sr.entities.Vehicle.update(vehicle.id, { status: "available" });
      }
    }
  }

  await logAudit(sr, actor, {
    action: "shipment.status_changed",
    entityType: "Shipment",
    entityId: shipment.id,
    description: `${shipment.shipmentId} moved from ${shipment.status.replace(/_/g, " ")} to ${payload.status.replace(/_/g, " ")}`,
    source: payload.source || "manual",
    isDemo: shipment.isDemo,
  });

  return { id: shipment.id, status: payload.status };
}

export async function performAssignDriver(sr, actor, payload) {
  assertRole(actor, ["org_admin", "manager"]);
  const shipment = await loadShipment(sr, actor, payload.shipmentId);
  if (["delivered", "cancelled"].includes(shipment.status)) fail("This shipment is already closed.");

  const driver = payload.driverId ? await sr.entities.Driver.get(payload.driverId).catch(() => null) : null;
  if (payload.driverId && (!driver || driver.organizationId !== assertOrg(actor))) {
    fail("Driver not found in your organisation.", 404);
  }

  const patch = { assignedDriverId: payload.driverId || null, assignedVehicleId: payload.vehicleId || null };
  if (payload.driverId && shipment.status === "created") patch.status = "assigned";

  await sr.entities.Shipment.update(shipment.id, patch);
  await logAudit(sr, actor, {
    action: "shipment.assigned",
    entityType: "Shipment",
    entityId: shipment.id,
    description: `${shipment.shipmentId} assigned to ${driver ? driver.name : "no driver"}`,
    isDemo: shipment.isDemo,
  });
  return { id: shipment.id };
}

export async function performCreateExpense(sr, actor, payload) {
  assertRole(actor, ["org_admin", "manager", "driver"]);
  const driverId = actor.role === "driver" ? actor.driverId : payload.driverId || null;
  if (actor.role === "driver" && !driverId) fail("This account is not linked to a driver profile.", 403);

  const driver = driverId ? await sr.entities.Driver.get(driverId).catch(() => null) : null;
  if (driverId && (!driver || driver.organizationId !== assertOrg(actor))) fail("Driver not found in your organisation.", 404);

  const record = await sr.entities.Expense.create({
    organizationId: assertOrg(actor),
    driverId: driverId || null,
    vehicleId: payload.vehicleId || driver?.assignedVehicleId || null,
    category: EXPENSE_CATEGORIES.includes(payload.category) ? payload.category : "other",
    amountPaise: assertAmount(payload.amountPaise),
    description: String(payload.description || "").slice(0, 400),
    expenseDate: payload.expenseDate || new Date().toISOString().slice(0, 10),
    reconciliationStatus: "pending",
    isDemo: actor.isDemo,
  });

  await logAudit(sr, actor, {
    action: "expense.created",
    entityType: "Expense",
    entityId: record.id,
    description: `Expense of ₹${(record.amountPaise / 100).toFixed(2)} logged under ${record.category}`,
    source: payload.source || "manual",
  });

  return { id: record.id, amountPaise: record.amountPaise };
}

export async function performCreateCash(sr, actor, payload) {
  assertRole(actor, ["org_admin", "manager", "driver"]);
  const driverId = actor.role === "driver" ? actor.driverId : payload.driverId;
  if (!driverId) fail("Select the driver who collected this cash.");

  const driver = await sr.entities.Driver.get(driverId).catch(() => null);
  if (!driver || driver.organizationId !== assertOrg(actor)) fail("Driver not found in your organisation.", 404);

  if (payload.shipmentId) {
    const shipment = await loadShipment(sr, actor, payload.shipmentId);
    if (actor.role === "driver" && shipment.assignedDriverId !== actor.driverId) {
      fail("This shipment is not assigned to you.", 403);
    }
  }

  const record = await sr.entities.CashCollection.create({
    organizationId: assertOrg(actor),
    driverId,
    shipmentId: payload.shipmentId || null,
    amountPaise: assertAmount(payload.amountPaise),
    collectionDate: payload.collectionDate || new Date().toISOString().slice(0, 10),
    paymentMode: PAYMENT_MODES.includes(payload.paymentMode) ? payload.paymentMode : "cash",
    reconciliationStatus: "pending",
    reference: String(payload.reference || "").slice(0, 200),
    isDemo: actor.isDemo,
  });

  await logAudit(sr, actor, {
    action: "cash.collected",
    entityType: "CashCollection",
    entityId: record.id,
    description: `Cash of ₹${(record.amountPaise / 100).toFixed(2)} recorded via ${record.paymentMode.replace(/_/g, " ")}`,
    source: payload.source || "manual",
  });

  return { id: record.id, amountPaise: record.amountPaise };
}

export async function performReportIssue(sr, actor, payload) {
  assertRole(actor, ["org_admin", "manager", "driver"]);
  if (!payload.vehicleId) fail("Select the vehicle with the issue.");

  const vehicle = await sr.entities.Vehicle.get(payload.vehicleId).catch(() => null);
  if (!vehicle || vehicle.organizationId !== assertOrg(actor)) fail("Vehicle not found in your organisation.", 404);

  const driverId = actor.role === "driver" ? actor.driverId : payload.driverId || null;

  const record = await sr.entities.VehicleIssue.create({
    organizationId: assertOrg(actor),
    vehicleId: vehicle.id,
    driverId,
    issueType: ["breakdown", "tyre", "engine", "accident", "maintenance", "other"].includes(payload.issueType)
      ? payload.issueType
      : "other",
    description: String(payload.description || "").slice(0, 500),
    severity: ["low", "medium", "high", "critical"].includes(payload.severity) ? payload.severity : "medium",
    status: "reported",
    reportedAt: new Date().toISOString(),
    isDemo: actor.isDemo,
  });

  if (["breakdown", "accident", "engine"].includes(record.issueType)) {
    await sr.entities.Vehicle.update(vehicle.id, { status: "maintenance" });
  }

  await logAudit(sr, actor, {
    action: "issue.reported",
    entityType: "VehicleIssue",
    entityId: record.id,
    description: `${vehicle.registrationNumber}: ${record.issueType} reported (${record.severity})`,
    source: payload.source || "manual",
  });

  return { id: record.id };
}

export async function performReconcile(sr, actor, payload) {
  assertRole(actor, ["org_admin", "manager"]);
  const isCash = payload.entity === "CashCollection";
  const collection = isCash ? sr.entities.CashCollection : sr.entities.Expense;
  const record = await collection.get(payload.id).catch(() => null);
  if (!record || record.organizationId !== assertOrg(actor)) fail("Record not found in your organisation.", 404);
  if (record.reconciliationStatus !== "pending") fail("This entry has already been processed.", 409);

  const status = payload.decision === "dispute" ? "disputed" : "reconciled";
  await collection.update(record.id, {
    reconciliationStatus: status,
    reconciledBy: actor.userId,
    reconciledAt: new Date().toISOString(),
  });

  await logAudit(sr, actor, {
    action: `reconciliation.${status}`,
    entityType: isCash ? "CashCollection" : "Expense",
    entityId: record.id,
    description: `${status === "reconciled" ? "Reconciled" : "Disputed"} ₹${(record.amountPaise / 100).toFixed(2)} entry`,
    isDemo: record.isDemo,
  });

  return { reconciliationStatus: status };
}

export async function performCreateShipment(sr, actor, payload) {
  assertRole(actor, ["org_admin", "manager"]);
  const last = await sr.entities.Shipment.filter({ organizationId: assertOrg(actor) }, { sort: "-created_date", limit: 1 })
    .then((page) => (Array.isArray(page) ? page : page.items || []))
    .catch(() => []);
  const nextNumber = 1045 + (await sr.entities.Shipment.count({ organizationId: assertOrg(actor) }));

  const record = await sr.entities.Shipment.create({
    organizationId: assertOrg(actor),
    shipmentId: `LS${nextNumber}`,
    customerName: String(payload.customerName || "").slice(0, 160),
    customerType: ["shop_owner", "individual", "wholesaler", "online_seller"].includes(payload.customerType)
      ? payload.customerType
      : "shop_owner",
    consignmentType: ["parcel", "groceries", "shop_stock", "furniture"].includes(payload.consignmentType)
      ? payload.consignmentType
      : "parcel",
    pickupAddress: String(payload.pickupAddress || "").slice(0, 200),
    deliveryAddress: String(payload.deliveryAddress || "").slice(0, 200),
    scheduledDate: payload.scheduledDate || new Date().toISOString().slice(0, 10),
    priority: ["standard", "express", "urgent"].includes(payload.priority) ? payload.priority : "standard",
    deliveryNotes: String(payload.deliveryNotes || "").slice(0, 400),
    assignedDriverId: payload.driverId || null,
    assignedVehicleId: payload.vehicleId || null,
    status: payload.driverId ? "assigned" : "created",
    isDemo: actor.isDemo,
  });

  await logAudit(sr, actor, {
    action: "shipment.created",
    entityType: "Shipment",
    entityId: record.id,
    description: `Shipment ${record.shipmentId} created for ${record.customerName}`,
  });

  return { id: record.id, shipmentId: record.shipmentId, lastId: last[0]?.id || null };
}