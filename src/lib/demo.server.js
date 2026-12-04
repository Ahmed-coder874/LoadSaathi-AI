import { assertOrg } from "@/lib/org.server";

const DRIVERS = [
  { name: "Ramesh Naik", phone: "9845012345", license: "KA25-2019-004512" },
  { name: "Basavaraj Patil", phone: "9845123456", license: "KA25-2018-007733" },
  { name: "Suresh Kamble", phone: "9731234567", license: "KA25-2020-001908" },
  { name: "Imran Pasha", phone: "9900112233", license: "KA25-2021-003344" },
  { name: "Lakshmi Devi", phone: "9740011223", license: "KA25-2017-006677" },
  { name: "Manjunath Gowda", phone: "9880456789", license: "KA25-2022-009001" },
  { name: "Shivanand Bhat", phone: "9632233445", license: "KA25-2016-002211" },
];

const VEHICLES = [
  { registrationNumber: "KA-25-AB-1234", vehicleType: "Tempo", model: "Tata Ace Gold", capacity: "750 kg", status: "available", currentLocation: "Hubballi depot" },
  { registrationNumber: "KA-25-CD-5678", vehicleType: "Pickup", model: "Mahindra Bolero Pik-Up", capacity: "1250 kg", status: "on_trip", currentLocation: "Navalgund" },
  { registrationNumber: "KA-25-EF-9012", vehicleType: "Mini truck", model: "Ashok Leyland Dost", capacity: "2500 kg", status: "maintenance", currentLocation: "Dharwad workshop" },
  { registrationNumber: "KA-25-GH-3456", vehicleType: "Auto", model: "Piaggio Ape Xtra", capacity: "500 kg", status: "available", currentLocation: "Hubballi depot" },
  { registrationNumber: "KA-25-IJ-7890", vehicleType: "Pickup", model: "Isuzu D-Max", capacity: "1000 kg", status: "on_trip", currentLocation: "Gadag" },
  { registrationNumber: "KA-25-KL-2345", vehicleType: "Tempo", model: "Tata Intra V30", capacity: "900 kg", status: "available", currentLocation: "Dharwad depot" },
];

const ROUTES = [
  { pickupAddress: "Hubballi", deliveryAddress: "Navalgund", customerName: "Sri Ganesh Provision Store", customerType: "shop_stock", consignment: "8 crates of biscuits and staples" },
  { pickupAddress: "Dharwad", deliveryAddress: "Kundgol", customerName: "Annapurna Kirana", customerType: "grocery", consignment: "12 grocery crates" },
  { pickupAddress: "Hubballi", deliveryAddress: "Gadag", customerName: "Kulkarni Wholesale Traders", customerType: "shop_stock", consignment: "40 bags of rice" },
  { pickupAddress: "Hubballi", deliveryAddress: "Kalghatgi", customerName: "Meenakshi R.", customerType: "parcel", consignment: "2 household parcels" },
  { pickupAddress: "Dharwad", deliveryAddress: "Annigeri", customerName: "Basava General Store", customerType: "shop_stock", consignment: "6 cartons of packaged snacks" },
  { pickupAddress: "Hubballi", deliveryAddress: "Shiggaon", customerName: "QuickKart Seller Hub", customerType: "parcel", consignment: "22 e-commerce parcels" },
  { pickupAddress: "Hubballi", deliveryAddress: "Ron", customerName: "Shri Renuka Furniture Works", customerType: "furniture", consignment: "1 wooden almirah" },
  { pickupAddress: "Navalgund", deliveryAddress: "Hubballi", customerName: "Grameen Grocery Mart", customerType: "grocery", consignment: "10 sacks of vegetables" },
  { pickupAddress: "Dharwad", deliveryAddress: "Hubballi", customerName: "Sunil Deshpande", customerType: "parcel", consignment: "1 sealed carton" },
  { pickupAddress: "Hubballi", deliveryAddress: "Haveri", customerName: "Sri Ganesh Provision Store", customerType: "shop_stock", consignment: "15 crates of soft drinks" },
];

const EXPENSES = [
  { category: "fuel", amountPaise: 145000, description: "Diesel for Hubballi to Gadag route" },
  { category: "fuel", amountPaise: 250000, description: "Diesel refill before morning trips" },
  { category: "maintenance", amountPaise: 185000, description: "Brake pad replacement" },
  { category: "toll", amountPaise: 32000, description: "Toll on NH-48" },
  { category: "food", amountPaise: 20000, description: "Meals for driver and loader" },
  { category: "fuel", amountPaise: 132000, description: "Diesel for Kundgol delivery" },
  { category: "parking", amountPaise: 5000, description: "Market yard parking" },
  { category: "other", amountPaise: 60000, description: "Loading charges at depot" },
  { category: "toll", amountPaise: 24000, description: "Toll for Haveri drop" },
  { category: "maintenance", amountPaise: 430000, description: "Brake pad replacement" },
];

function isoDaysAgo(days) {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return date;
}

export async function seedDemo(sr, actor) {
  const organizationId = assertOrg(actor);

  const drivers = await sr.entities.Driver.bulkCreate(
    DRIVERS.map((driver, index) => ({
      organizationId,
      name: driver.name,
      phone: driver.phone,
      licenseNumber: driver.license,
      status: index === 6 ? "on_leave" : "active",
      isDemo: true,
    }))
  );

  const vehicles = await sr.entities.Vehicle.bulkCreate(
    VEHICLES.map((vehicle, index) => ({
      organizationId,
      ...vehicle,
      assignedDriverId: drivers[index]?.id || null,
      isDemo: true,
    }))
  );

  await sr.entities.Driver.bulkUpdate(
    drivers.map((driver, index) => ({ id: driver.id, assignedVehicleId: vehicles[index]?.id || null }))
  );

  const statuses = [
    "delivered", "delivered", "in_transit", "delivered", "assigned", "in_transit",
    "delivered", "delivered", "picked_up", "delivered", "delivered", "created",
    "delivered", "in_transit", "assigned", "delivered", "failed", "delivered",
    "delivered", "picked_up", "delivered", "created", "delivered", "delivered",
  ];

  const shipments = await sr.entities.Shipment.bulkCreate(
    statuses.map((status, index) => {
      const route = ROUTES[index % ROUTES.length];
      const createdDate = isoDaysAgo(23 - index);
      const driver = drivers[index % drivers.length];
      const vehicle = vehicles[index % vehicles.length];
      const assigned = !["created"].includes(status);
      return {
        organizationId,
        shipmentId: `LS${1045 + index}`,
        customerName: route.customerName,
        customerType: route.customerType,
        pickupAddress: route.pickupAddress,
        deliveryAddress: route.deliveryAddress,
        deliveryNotes: route.consignment,
        assignedDriverId: assigned ? driver.id : null,
        assignedVehicleId: assigned ? vehicle.id : null,
        scheduledDate: createdDate.toISOString().slice(0, 10),
        status,
        priority: index % 7 === 0 ? "urgent" : index % 3 === 0 ? "express" : "standard",
        deliveredAt: status === "delivered" ? isoDaysAgo(Math.max(0, 23 - index - 1)).toISOString() : null,
        isDemo: true,
        created_date: createdDate.toISOString(),
      };
    })
  );

  const delivered = shipments.filter((shipment) => shipment.status === "delivered");

  await sr.entities.Delivery.bulkCreate(
    delivered.map((shipment) => ({
      organizationId,
      shipmentId: shipment.id,
      driverId: shipment.assignedDriverId,
      deliveryDate: shipment.deliveredAt || new Date().toISOString(),
      recipientName: shipment.customerName,
      proofOfDelivery: "Signed at the door",
      status: "delivered",
      isDemo: true,
    }))
  );

  await sr.entities.Expense.bulkCreate(
    EXPENSES.map((expense, index) => ({
      organizationId,
      driverId: drivers[index % drivers.length].id,
      vehicleId: vehicles[index % vehicles.length].id,
      category: expense.category,
      amountPaise: expense.amountPaise,
      description: expense.description,
      expenseDate: isoDaysAgo(index * 2).toISOString().slice(0, 10),
      reconciliationStatus: index < 3 ? "reconciled" : "pending",
      isDemo: true,
    }))
  );

  await sr.entities.CashCollection.bulkCreate(
    delivered.slice(0, 9).map((shipment, index) => ({
      organizationId,
      driverId: shipment.assignedDriverId,
      shipmentId: shipment.id,
      amountPaise: 45000 + index * 15000,
      collectionDate: isoDaysAgo(index + 1).toISOString().slice(0, 10),
      paymentMode: index % 3 === 0 ? "upi" : "cash",
      reconciliationStatus: index < 4 ? "reconciled" : "pending",
      reference: `DEMO-${1000 + index}`,
      isDemo: true,
    }))
  );

  await sr.entities.VehicleIssue.bulkCreate([
    {
      organizationId,
      vehicleId: vehicles[2].id,
      driverId: drivers[2].id,
      issueType: "engine",
      description: "Engine overheating on the Dharwad bypass, coolant leaking.",
      severity: "critical",
      status: "in_repair",
      reportedAt: isoDaysAgo(2).toISOString(),
      followUpNotes: "Moved to Dharwad workshop for a coolant line replacement.",
      isDemo: true,
    },
    {
      organizationId,
      vehicleId: vehicles[1].id,
      driverId: drivers[1].id,
      issueType: "tyre",
      description: "Rear left tyre puncture near Navalgund.",
      severity: "medium",
      status: "reported",
      reportedAt: isoDaysAgo(1).toISOString(),
      isDemo: true,
    },
    {
      organizationId,
      vehicleId: vehicles[0].id,
      driverId: drivers[0].id,
      issueType: "maintenance",
      description: "Brake pads worn, needs replacement this week.",
      severity: "high",
      status: "reported",
      reportedAt: isoDaysAgo(4).toISOString(),
      isDemo: true,
    },
  ]);

  return {
    drivers: drivers.length,
    vehicles: vehicles.length,
    shipments: shipments.length,
    expenses: EXPENSES.length,
  };
}

export async function clearDemo(sr, actor) {
  const organizationId = assertOrg(actor);
  const query = { organizationId, isDemo: true };
  const entities = [
    sr.entities.Delivery,
    sr.entities.Expense,
    sr.entities.CashCollection,
    sr.entities.VehicleIssue,
    sr.entities.Shipment,
    sr.entities.Driver,
    sr.entities.Vehicle,
    sr.entities.AuditLog,
  ];
  for (const entity of entities) {
    await entity.deleteMany(query);
  }
  return { cleared: true };
}