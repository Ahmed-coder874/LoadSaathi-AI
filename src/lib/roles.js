export const ROLE_LABELS = {
  org_admin: "Organisation admin",
  manager: "Logistics manager",
  driver: "Driver",
  auditor_readonly: "Auditor (read-only)",
};

export const ROLE_OPTIONS = [
  { value: "org_admin", label: "Organisation admin" },
  { value: "manager", label: "Logistics manager" },
  { value: "driver", label: "Driver" },
  { value: "auditor_readonly", label: "Auditor (read-only)" },
];

export const SHIPMENT_STATUS_FLOW = {
  created: ["assigned", "cancelled"],
  assigned: ["picked_up", "failed", "cancelled"],
  picked_up: ["in_transit", "failed", "cancelled"],
  in_transit: ["delivered", "failed", "cancelled"],
  delivered: [],
  failed: ["assigned", "cancelled"],
  cancelled: [],
};

export const SHIPMENT_STATUSES = [
  { value: "created", label: "Created" },
  { value: "assigned", label: "Assigned" },
  { value: "picked_up", label: "Picked up" },
  { value: "in_transit", label: "In transit" },
  { value: "delivered", label: "Delivered" },
  { value: "failed", label: "Failed" },
  { value: "cancelled", label: "Cancelled" },
];

export const EXPENSE_CATEGORIES = [
  { value: "fuel", label: "Fuel" },
  { value: "maintenance", label: "Maintenance" },
  { value: "toll", label: "Toll" },
  { value: "food", label: "Food" },
  { value: "parking", label: "Parking" },
  { value: "other", label: "Other" },
];

export const PAYMENT_MODES = [
  { value: "cash", label: "Cash" },
  { value: "upi", label: "UPI" },
  { value: "bank_transfer", label: "Bank transfer" },
  { value: "cheque", label: "Cheque" },
];

export const CONSIGNMENT_TYPES = [
  { value: "parcel", label: "Parcels and packages" },
  { value: "groceries", label: "Groceries and essentials" },
  { value: "shop_stock", label: "Stock for local shops" },
  { value: "furniture", label: "Furniture and bulky goods" },
];

export const CUSTOMER_TYPES = [
  { value: "shop_owner", label: "Shop owner" },
  { value: "individual", label: "Individual / family" },
  { value: "wholesaler", label: "Wholesaler / distributor" },
  { value: "online_seller", label: "Online seller" },
];

export const ISSUE_TYPES = [
  { value: "breakdown", label: "Breakdown" },
  { value: "tyre", label: "Tyre problem" },
  { value: "engine", label: "Engine issue" },
  { value: "accident", label: "Accident" },
  { value: "maintenance", label: "Maintenance needed" },
  { value: "other", label: "Other" },
];