import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { assertOrg, assertRole, loadActor } from "@/lib/org.server";

const asList = (result) => (Array.isArray(result) ? result : result?.items || []);
const byId = (list) => list.reduce((acc, item) => ({ ...acc, [item.id]: item }), {});
const DAY = 24 * 60 * 60 * 1000;

export const listShipments = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({ status: z.string().optional(), search: z.string().optional() }).optional())
  .handler(async ({ data, context }) => {
    const actor = await loadActor(context);
    const sr = context.getBase44().asServiceRole;
    const query = { organizationId: assertOrg(actor), isDemo: actor.isDemo };
    if (actor.role === "driver") query.assignedDriverId = actor.driverId;

    const [shipments, drivers, vehicles] = await Promise.all([
      sr.entities.Shipment.filter(query, { sort: "-created_date", limit: 300 }).then(asList),
      sr.entities.Driver.filter({ organizationId: actor.orgId, isDemo: actor.isDemo }, { limit: 200 }).then(asList),
      sr.entities.Vehicle.filter({ organizationId: actor.orgId, isDemo: actor.isDemo }, { limit: 200 }).then(asList),
    ]);

    const driverMap = byId(drivers);
    const vehicleMap = byId(vehicles);
    const search = (data?.search || "").trim().toLowerCase();

    return shipments
      .filter((shipment) => (data?.status ? shipment.status === data.status : true))
      .filter((shipment) =>
        search
          ? [shipment.shipmentId, shipment.customerName, shipment.pickupAddress, shipment.deliveryAddress]
              .filter(Boolean)
              .some((value) => String(value).toLowerCase().includes(search))
          : true
      )
      .map((shipment) => ({
        ...shipment,
        driverName: driverMap[shipment.assignedDriverId]?.name || null,
        vehicleNumber: vehicleMap[shipment.assignedVehicleId]?.registrationNumber || null,
      }));
  });

export const getShipmentDetail = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1) }))
  .handler(async ({ data, context }) => {
    const actor = await loadActor(context);
    const sr = context.getBase44().asServiceRole;
    const shipment = await sr.entities.Shipment.get(data.id).catch(() => null);
    if (!shipment || shipment.organizationId !== assertOrg(actor)) {
      throw Object.assign(new Error("Shipment not found."), { status: 404 });
    }
    if (actor.role === "driver" && shipment.assignedDriverId !== actor.driverId) {
      throw Object.assign(new Error("This shipment is not assigned to you."), { status: 403 });
    }

    const [driver, vehicle, deliveries, cash, history] = await Promise.all([
      shipment.assignedDriverId ? sr.entities.Driver.get(shipment.assignedDriverId).catch(() => null) : null,
      shipment.assignedVehicleId ? sr.entities.Vehicle.get(shipment.assignedVehicleId).catch(() => null) : null,
      sr.entities.Delivery.filter({ organizationId: shipment.organizationId, shipmentId: shipment.id }).then(asList).catch(() => []),
      sr.entities.CashCollection.filter({ organizationId: shipment.organizationId, shipmentId: shipment.id }).then(asList).catch(() => []),
      sr.entities.AuditLog.filter({ organizationId: shipment.organizationId, entityId: shipment.id }, { sort: "-timestamp", limit: 50 })
        .then(asList)
        .catch(() => []),
    ]);

    return { shipment, driver, vehicle, deliveries, cash, history };
  });

export const listDrivers = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const actor = await loadActor(context);
    const sr = context.getBase44().asServiceRole;
    const query = { organizationId: assertOrg(actor), isDemo: actor.isDemo };

    const [drivers, vehicles, shipments] = await Promise.all([
      sr.entities.Driver.filter(query, { limit: 200 }).then(asList),
      sr.entities.Vehicle.filter(query, { limit: 200 }).then(asList),
      sr.entities.Shipment.filter(query, { limit: 500 }).then(asList),
    ]);
    const vehicleMap = byId(vehicles);

    return drivers.map((driver) => {
      const own = shipments.filter((shipment) => shipment.assignedDriverId === driver.id);
      return {
        ...driver,
        vehicleNumber: vehicleMap[driver.assignedVehicleId]?.registrationNumber || null,
        activeShipments: own.filter((shipment) => ["assigned", "picked_up", "in_transit"].includes(shipment.status)).length,
        deliveredShipments: own.filter((shipment) => shipment.status === "delivered").length,
      };
    });
  });

export const getDriverDetail = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1) }))
  .handler(async ({ data, context }) => {
    const actor = await loadActor(context);
    const sr = context.getBase44().asServiceRole;
    const driver = await sr.entities.Driver.get(data.id).catch(() => null);
    if (!driver || driver.organizationId !== assertOrg(actor)) {
      throw Object.assign(new Error("Driver not found."), { status: 404 });
    }

    const [shipments, expenses, cash, vehicle, issues] = await Promise.all([
      sr.entities.Shipment.filter({ organizationId: driver.organizationId, assignedDriverId: driver.id }, { limit: 200 }).then(asList),
      sr.entities.Expense.filter({ organizationId: driver.organizationId, driverId: driver.id }, { sort: "-expenseDate", limit: 200 }).then(asList),
      sr.entities.CashCollection.filter({ organizationId: driver.organizationId, driverId: driver.id }, { sort: "-collectionDate", limit: 200 }).then(asList),
      driver.assignedVehicleId ? sr.entities.Vehicle.get(driver.assignedVehicleId).catch(() => null) : null,
      sr.entities.VehicleIssue.filter({ organizationId: driver.organizationId, driverId: driver.id }, { limit: 100 }).then(asList),
    ]);

    const delivered = shipments.filter((shipment) => shipment.status === "delivered").length;
    const failed = shipments.filter((shipment) => shipment.status === "failed").length;

    return {
      driver,
      vehicle,
      shipments,
      expenses,
      cash,
      issues,
      performance: {
        total: shipments.length,
        delivered,
        active: shipments.filter((shipment) => ["assigned", "picked_up", "in_transit"].includes(shipment.status)).length,
        successRate: delivered + failed ? Math.round((delivered / (delivered + failed)) * 100) : 0,
        expensePaise: expenses.reduce((sum, expense) => sum + (expense.amountPaise || 0), 0),
        cashPaise: cash.reduce((sum, item) => sum + (item.amountPaise || 0), 0),
      },
    };
  });

export const listVehicles = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const actor = await loadActor(context);
    const sr = context.getBase44().asServiceRole;
    const query = { organizationId: assertOrg(actor), isDemo: actor.isDemo };

    const [vehicles, drivers, issues] = await Promise.all([
      sr.entities.Vehicle.filter(query, { limit: 200 }).then(asList),
      sr.entities.Driver.filter(query, { limit: 200 }).then(asList),
      sr.entities.VehicleIssue.filter(query, { limit: 200 }).then(asList),
    ]);
    const driverMap = byId(drivers);

    return vehicles.map((vehicle) => ({
      ...vehicle,
      driverName: driverMap[vehicle.assignedDriverId]?.name || null,
      openIssues: issues.filter((issue) => issue.vehicleId === vehicle.id && issue.status !== "resolved").length,
    }));
  });

export const listExpenses = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const actor = await loadActor(context);
    assertRole(actor, ["org_admin", "manager", "auditor_readonly", "driver"]);
    const sr = context.getBase44().asServiceRole;
    const query = { organizationId: assertOrg(actor), isDemo: actor.isDemo };
    if (actor.role === "driver") query.driverId = actor.driverId;

    const [expenses, drivers, vehicles] = await Promise.all([
      sr.entities.Expense.filter(query, { sort: "-expenseDate", limit: 300 }).then(asList),
      sr.entities.Driver.filter({ organizationId: actor.orgId, isDemo: actor.isDemo }, { limit: 200 }).then(asList),
      sr.entities.Vehicle.filter({ organizationId: actor.orgId, isDemo: actor.isDemo }, { limit: 200 }).then(asList),
    ]);
    const driverMap = byId(drivers);
    const vehicleMap = byId(vehicles);

    return {
      items: expenses.map((expense) => ({
        ...expense,
        driverName: driverMap[expense.driverId]?.name || "—",
        vehicleNumber: vehicleMap[expense.vehicleId]?.registrationNumber || "—",
      })),
      totals: {
        all: expenses.reduce((sum, expense) => sum + (expense.amountPaise || 0), 0),
        pending: expenses
          .filter((expense) => expense.reconciliationStatus === "pending")
          .reduce((sum, expense) => sum + (expense.amountPaise || 0), 0),
      },
    };
  });

export const listCashCollections = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const actor = await loadActor(context);
    const sr = context.getBase44().asServiceRole;
    const query = { organizationId: assertOrg(actor), isDemo: actor.isDemo };
    if (actor.role === "driver") query.driverId = actor.driverId;

    const [cash, drivers, shipments] = await Promise.all([
      sr.entities.CashCollection.filter(query, { sort: "-collectionDate", limit: 300 }).then(asList),
      sr.entities.Driver.filter({ organizationId: actor.orgId, isDemo: actor.isDemo }, { limit: 200 }).then(asList),
      sr.entities.Shipment.filter({ organizationId: actor.orgId, isDemo: actor.isDemo }, { limit: 500 }).then(asList),
    ]);
    const driverMap = byId(drivers);
    const shipmentMap = byId(shipments);

    return {
      items: cash.map((item) => ({
        ...item,
        driverName: driverMap[item.driverId]?.name || "—",
        shipmentNumber: shipmentMap[item.shipmentId]?.shipmentId || null,
      })),
      totals: {
        all: cash.reduce((sum, item) => sum + (item.amountPaise || 0), 0),
        outstanding: cash
          .filter((item) => item.reconciliationStatus === "pending")
          .reduce((sum, item) => sum + (item.amountPaise || 0), 0),
      },
    };
  });

export const listIssues = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const actor = await loadActor(context);
    const sr = context.getBase44().asServiceRole;
    const query = { organizationId: assertOrg(actor), isDemo: actor.isDemo };
    if (actor.role === "driver") query.driverId = actor.driverId;

    const [issues, vehicles, drivers] = await Promise.all([
      sr.entities.VehicleIssue.filter(query, { sort: "-reportedAt", limit: 200 }).then(asList),
      sr.entities.Vehicle.filter({ organizationId: actor.orgId, isDemo: actor.isDemo }, { limit: 200 }).then(asList),
      sr.entities.Driver.filter({ organizationId: actor.orgId, isDemo: actor.isDemo }, { limit: 200 }).then(asList),
    ]);
    const vehicleMap = byId(vehicles);
    const driverMap = byId(drivers);

    return issues.map((issue) => ({
      ...issue,
      vehicleNumber: vehicleMap[issue.vehicleId]?.registrationNumber || "—",
      driverName: driverMap[issue.driverId]?.name || "—",
    }));
  });

export const getAnalytics = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({ days: z.number().min(7).max(180).optional() }).optional())
  .handler(async ({ data, context }) => {
    const actor = await loadActor(context);
    assertRole(actor, ["org_admin", "manager", "auditor_readonly"]);
    const sr = context.getBase44().asServiceRole;
    const query = { organizationId: assertOrg(actor), isDemo: actor.isDemo };
    const days = data?.days || 30;
    const since = Date.now() - days * DAY;

    const [shipments, drivers, vehicles, expenses, cash] = await Promise.all([
      sr.entities.Shipment.filter(query, { sort: "-created_date", limit: 500 }).then(asList),
      sr.entities.Driver.filter(query, { limit: 200 }).then(asList),
      sr.entities.Vehicle.filter(query, { limit: 200 }).then(asList),
      sr.entities.Expense.filter(query, { limit: 500 }).then(asList),
      sr.entities.CashCollection.filter(query, { limit: 500 }).then(asList),
    ]);

    const inRange = shipments.filter((shipment) => new Date(shipment.created_date).getTime() >= since);
    const delivered = inRange.filter((shipment) => shipment.status === "delivered").length;
    const failed = inRange.filter((shipment) => shipment.status === "failed").length;

    const series = Array.from({ length: days }, (_, index) => {
      const day = new Date();
      day.setHours(0, 0, 0, 0);
      day.setDate(day.getDate() - (days - 1 - index));
      const next = new Date(day);
      next.setDate(day.getDate() + 1);
      return {
        label: day.toLocaleDateString("en-IN", { day: "2-digit", month: "short" }),
        booked: inRange.filter((shipment) => {
          const created = new Date(shipment.created_date);
          return created >= day && created < next;
        }).length,
        delivered: inRange.filter((shipment) => {
          if (!shipment.deliveredAt) return false;
          const when = new Date(shipment.deliveredAt);
          return when >= day && when < next;
        }).length,
      };
    });

    const driverPerformance = drivers.map((driver) => {
      const own = inRange.filter((shipment) => shipment.assignedDriverId === driver.id);
      const ownDelivered = own.filter((shipment) => shipment.status === "delivered").length;
      const ownFailed = own.filter((shipment) => shipment.status === "failed").length;
      return {
        id: driver.id,
        name: driver.name,
        total: own.length,
        delivered: ownDelivered,
        successRate: ownDelivered + ownFailed ? Math.round((ownDelivered / (ownDelivered + ownFailed)) * 100) : 0,
        expensePaise: expenses.filter((expense) => expense.driverId === driver.id).reduce((sum, expense) => sum + (expense.amountPaise || 0), 0),
        cashPaise: cash.filter((item) => item.driverId === driver.id).reduce((sum, item) => sum + (item.amountPaise || 0), 0),
      };
    });

    const expenseByCategory = ["fuel", "maintenance", "toll", "food", "parking", "other"].map((category) => ({
      category,
      amountPaise: expenses.filter((expense) => expense.category === category).reduce((sum, expense) => sum + (expense.amountPaise || 0), 0),
    }));

    const pendingCash = cash.filter((item) => item.reconciliationStatus === "pending");
    const pendingExpenses = expenses.filter((expense) => expense.reconciliationStatus === "pending");

    return {
      days,
      shipments: {
        total: inRange.length,
        delivered,
        failed,
        active: inRange.filter((shipment) => ["assigned", "picked_up", "in_transit"].includes(shipment.status)).length,
        successRate: delivered + failed ? Math.round((delivered / (delivered + failed)) * 100) : 0,
      },
      series,
      driverPerformance,
      fleet: {
        total: vehicles.length,
        available: vehicles.filter((vehicle) => vehicle.status === "available").length,
        onTrip: vehicles.filter((vehicle) => vehicle.status === "on_trip").length,
        maintenance: vehicles.filter((vehicle) => vehicle.status === "maintenance").length,
        utilisationPct: vehicles.length
          ? Math.round((vehicles.filter((vehicle) => vehicle.status !== "inactive").length / vehicles.length) * 100)
          : 0,
      },
      expenseByCategory,
      expenseTotalPaise: expenses.reduce((sum, expense) => sum + (expense.amountPaise || 0), 0),
      cash: {
        collectedPaise: cash.reduce((sum, item) => sum + (item.amountPaise || 0), 0),
        outstandingPaise: pendingCash.reduce((sum, item) => sum + (item.amountPaise || 0), 0),
        reconciledCount: cash.filter((item) => item.reconciliationStatus === "reconciled").length,
        pendingCount: pendingCash.length,
      },
      reconciliation: {
        pendingCash: pendingCash.slice(0, 10),
        pendingExpenses: pendingExpenses.slice(0, 10),
      },
    };
  });

export const listAuditLogs = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const actor = await loadActor(context);
    assertRole(actor, ["org_admin", "manager", "auditor_readonly"]);
    const sr = context.getBase44().asServiceRole;
    const logs = await sr.entities.AuditLog.filter(
      { organizationId: assertOrg(actor), isDemo: actor.isDemo },
      { sort: "-timestamp", limit: 200 }
    )
      .then(asList)
      .catch(() => []);
    return logs;
  });