import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";

const asList = (result) => (Array.isArray(result) ? result : result?.items || []);
const PENDING_TTL_MS = 10 * 60 * 1000;

const STATUS_WORDS = [
  { status: "delivered", words: ["delivered", "deliver", "पहुंच", "डिलीवर", "ಡೆಲಿವರ್", "ಮುಟ್ಟಿಸ"] },
  { status: "in_transit", words: ["in transit", "on the way", "रवाना", "ದಾರಿಯಲ್ಲಿ", "transit"] },
  { status: "picked_up", words: ["picked up", "pick up", "picked", "उठा", "ಲೋಡ್", "collected from"] },
  { status: "failed", words: ["failed", "could not deliver", "फेल", "ವಿಫಲ"] },
];

const CATEGORY_WORDS = [
  { category: "fuel", words: ["diesel", "fuel", "petrol", "डीजल", "पेट्रोल", "ಡೀಸೆಲ್", "ಇಂಧನ"] },
  { category: "toll", words: ["toll", "टोल", "ಟೋಲ್"] },
  { category: "food", words: ["food", "khana", "भोजन", "खाना", "ಊಟ"] },
  { category: "parking", words: ["parking", "पार्किंग", "ಪಾರ್ಕಿಂಗ್"] },
  { category: "maintenance", words: ["repair", "service", "maintenance", "मरम्मत", "दुरुस्ती"] },
];

const ISSUE_WORDS = [
  { issueType: "tyre", words: ["tyre", "tire", "puncture", "टायर", "ಟೈರ್"] },
  { issueType: "engine", words: ["engine", "इंजन", "ಎಂಜಿನ್"] },
  { issueType: "accident", words: ["accident", "दुर्घटना", "ಅಪಘಾತ"] },
  { issueType: "breakdown", words: ["breakdown", "खराब", "ಬ್ರೇಕ್‌ಡೌನ್", "not starting"] },
  { issueType: "maintenance", words: ["service due", "maintenance"] },
];

const LIST_WORDS = ["show", "list", "my shipments", "shipments", "बताओ", "दिखाओ", "लिस्ट", "ತೋರಿಸು", "ಪಟ್ಟಿ"];
const CASH_WORDS = ["cash", "collect", "collection", "वसूली", "कलेक्शन", "ಸಂಗ್ರಹ", "ಕಲೆಕ್ಷನ್"];

function normalize(text) {
  return String(text || "").toLowerCase();
}

function includesAny(text, words) {
  return words.some((word) => text.includes(word.toLowerCase()));
}

function extractAmountPaise(text) {
  const cleaned = text.replace(/ls\s?-?\d{3,5}/gi, " ").replace(/\d{1,2}:\d{2}/g, " ");
  const matches = cleaned.match(/\d{2,7}(?:\.\d{1,2})?/g);
  if (!matches) return 0;
  const value = Math.max(...matches.map((match) => Number.parseFloat(match)));
  return Number.isFinite(value) ? Math.round(value * 100) : 0;
}

function ruleBasedParse(text) {
  const lower = normalize(text);
  const shipmentMatch = lower.match(/ls\s?-?(\d{3,5})/i);
  const shipmentId = shipmentMatch ? `LS${shipmentMatch[1]}` : "";
  const amountPaise = extractAmountPaise(lower);
  const statusHit = STATUS_WORDS.find((entry) => includesAny(lower, entry.words));
  const categoryHit = CATEGORY_WORDS.find((entry) => includesAny(lower, entry.words));
  const issueHit = ISSUE_WORDS.find((entry) => includesAny(lower, entry.words));

  if (shipmentId && statusHit) return { intent: "shipment_status", shipmentId, status: statusHit.status };
  if (amountPaise && categoryHit) return { intent: "create_expense", amountPaise, category: categoryHit.category };
  if (amountPaise && includesAny(lower, CASH_WORDS)) return { intent: "create_cash", amountPaise };
  if (issueHit) return { intent: "report_issue", issueType: issueHit.issueType, description: text };
  if (includesAny(lower, LIST_WORDS)) return { intent: "list_shipments" };
  return { intent: "unknown" };
}

const COPY = {
  en: {
    listTitle: "Here are your shipments",
    noShipments: "No shipments are assigned to you yet.",
    noMatch: "I could not find that shipment in your organisation.",
    pending: "I have prepared this change. Please confirm before I apply it.",
    confirmed: "Done. The change has been applied and written to the audit trail.",
    cancelled: "Cancelled. Nothing was changed.",
    expired: "That confirmation expired. Please ask again.",
    unknown:
      "I can show shipments, update a delivery status, log an expense or cash collection, and report a vehicle issue.",
    missingAmount: "Tell me the amount, for example: 2500 rupees for diesel.",
    askDriver: "This action needs a driver profile linked to your account.",
  },
  hi: {
    listTitle: "आपके shipments",
    noShipments: "अभी आपको कोई shipment सौंपा नहीं गया है।",
    noMatch: "यह shipment आपकी संस्था में नहीं मिला।",
    pending: "मैंने यह बदलाव तैयार किया है। लागू करने से पहले पुष्टि करें।",
    confirmed: "हो गया। बदलाव लागू हुआ और ऑडिट में दर्ज हो गया।",
    cancelled: "रद्द कर दिया। कुछ नहीं बदला।",
    expired: "पुष्टि का समय समाप्त हो गया। कृपया दोबारा कहें।",
    unknown: "मैं shipments दिखा सकता हूँ, delivery status बदल सकता हूँ, खर्च या cash दर्ज कर सकता हूँ।",
    missingAmount: "राशि बताइए, जैसे: डीजल के लिए 2500 रुपये।",
    askDriver: "इसके लिए आपके खाते से जुड़ा driver प्रोफ़ाइल चाहिए।",
  },
  kn: {
    listTitle: "ನಿಮ್ಮ shipments",
    noShipments: "ಇನ್ನೂ ನಿಮಗೆ ಯಾವುದೇ shipment ನಿಗದಿಯಾಗಿಲ್ಲ.",
    noMatch: "ಈ shipment ನಿಮ್ಮ ಸಂಸ್ಥೆಯಲ್ಲಿ ಸಿಗಲಿಲ್ಲ.",
    pending: "ಬದಲಾವಣೆ ಸಿದ್ಧವಾಗಿದೆ. ಅನ್ವಯಿಸುವ ಮೊದಲು ದೃಢೀಕರಿಸಿ.",
    confirmed: "ಆಯಿತು. ಬದಲಾವಣೆ ಅನ್ವಯವಾಗಿ ಆಡಿಟ್‌ನಲ್ಲಿ ದಾಖಲಾಗಿದೆ.",
    cancelled: "ರದ್ದುಗೊಳಿಸಲಾಗಿದೆ. ಏನೂ ಬದಲಾಗಿಲ್ಲ.",
    expired: "ದೃಢೀಕರಣ ಅವಧಿ ಮುಗಿದಿದೆ. ದಯವಿಟ್ಟು ಮತ್ತೆ ಹೇಳಿ.",
    unknown: "shipments ತೋರಿಸಬಹುದು, delivery status ಬದಲಿಸಬಹುದು, ಖರ್ಚು ಅಥವಾ cash ದಾಖಲಿಸಬಹುದು.",
    missingAmount: "ಮೊತ್ತ ಹೇಳಿ, ಉದಾಹರಣೆಗೆ: ಡೀಸೆಲ್‌ಗೆ 2500 ರೂಪಾಯಿ.",
    askDriver: "ಇದಕ್ಕೆ ನಿಮ್ಮ ಖಾತೆಗೆ ಜೋಡಿಸಿದ driver ಪ್ರೊಫೈಲ್ ಬೇಕು.",
  },
};

const t = (language, key) => (COPY[language] || COPY.en)[key] || COPY.en[key];

export const getAssistantContext = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const { assertOrg, loadActor } = await import("@/lib/org.server");
    const { geminiConfigured } = await import("@/lib/gemini.server");
    const actor = await loadActor(context);
    const sr = context.getBase44().asServiceRole;
    const orgId = assertOrg(actor);

    const query = { organizationId: orgId, isDemo: actor.isDemo };
    if (actor.role === "driver") query.assignedDriverId = actor.driverId;

    const [shipments, activity, drivers, vehicles] = await Promise.all([
      sr.entities.Shipment.filter(query, { sort: "-created_date", limit: 20 }).then(asList),
      sr.entities.AuditLog.filter({ organizationId: orgId, isDemo: actor.isDemo }, { sort: "-timestamp", limit: 6 })
        .then(asList)
        .catch(() => []),
      sr.entities.Driver.filter({ organizationId: orgId, isDemo: actor.isDemo }, { limit: 50 }).then(asList),
      sr.entities.Vehicle.filter({ organizationId: orgId, isDemo: actor.isDemo }, { limit: 50 }).then(asList),
    ]);

    return {
      configured: geminiConfigured(),
      role: actor.role,
      driverName: drivers.find((driver) => driver.id === actor.driverId)?.name || null,
      shipments: shipments.map((shipment) => ({
        id: shipment.id,
        shipmentId: shipment.shipmentId,
        customerName: shipment.customerName,
        status: shipment.status,
        deliveryAddress: shipment.deliveryAddress,
      })),
      drivers: drivers.map((driver) => ({ id: driver.id, name: driver.name })),
      vehicles: vehicles.map((vehicle) => ({ id: vehicle.id, registrationNumber: vehicle.registrationNumber })),
      activity: activity.map((entry) => ({
        id: entry.id,
        description: entry.description,
        actorName: entry.actorName,
        timestamp: entry.timestamp,
        source: entry.source,
      })),
    };
  });

export const runAssistantCommand = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ text: z.string().min(2).max(500), language: z.enum(["en", "hi", "kn"]).optional() }))
  .handler(async ({ data, context }) => {
    const { assertOrg, loadActor } = await import("@/lib/org.server");
    const { parseWithGemini } = await import("@/lib/gemini.server");
    const actor = await loadActor(context);
    const sr = context.getBase44().asServiceRole;
    const orgId = assertOrg(actor);
    const language = data.language || "en";
    const query = { organizationId: orgId, isDemo: actor.isDemo };

    const gemini = await parseWithGemini(data.text);
    const parsed = gemini || ruleBasedParse(data.text);
    const intent = parsed.intent || "unknown";

    if (intent === "list_shipments") {
      const scoped = actor.role === "driver" ? { ...query, assignedDriverId: actor.driverId } : query;
      const shipments = await sr.entities.Shipment.filter(scoped, { sort: "-created_date", limit: 20 }).then(asList);
      if (!shipments.length) return { intent, reply: t(language, "noShipments"), shipments: [] };
      return {
        intent,
        reply: `${t(language, "listTitle")} (${shipments.length})`,
        shipments: shipments.map((shipment) => ({
          id: shipment.id,
          shipmentId: shipment.shipmentId,
          customerName: shipment.customerName,
          status: shipment.status,
          deliveryAddress: shipment.deliveryAddress,
        })),
      };
    }

    if (intent === "shipment_status") {
      const shipments = await sr.entities.Shipment.filter({ ...query, shipmentId: parsed.shipmentId }, { limit: 5 }).then(asList);
      const shipment = shipments[0];
      if (!shipment) return { intent, reply: t(language, "noMatch") };
      if (actor.role === "driver" && shipment.assignedDriverId !== actor.driverId) {
        return { intent, reply: t(language, "noMatch") };
      }
      const summary = `${shipment.shipmentId} · ${shipment.customerName} → ${shipment.deliveryAddress}: mark as ${String(
        parsed.status
      ).replace(/_/g, " ")}`;
      const pending = await sr.entities.PendingAction.create({
        organizationId: orgId,
        actorId: actor.userId,
        actionType: "shipment_status",
        summary,
        exactPayload: { shipmentId: shipment.id, status: parsed.status },
        status: "pending",
        expiresAt: new Date(Date.now() + PENDING_TTL_MS).toISOString(),
        isDemo: actor.isDemo,
      });
      return { intent, reply: t(language, "pending"), pending: { id: pending.id, summary } };
    }

    if (intent === "create_expense") {
      const amountPaise = parsed.amountPaise || extractAmountPaise(data.text);
      if (!amountPaise) return { intent, reply: t(language, "missingAmount") };
      const category = parsed.category || "other";
      const driver = actor.driverId ? await sr.entities.Driver.get(actor.driverId).catch(() => null) : null;
      const summary = `Log ${category} expense of ₹${(amountPaise / 100).toLocaleString("en-IN")}${
        driver ? ` for ${driver.name}` : ""
      } dated ${new Date().toLocaleDateString("en-IN")}`;
      const pending = await sr.entities.PendingAction.create({
        organizationId: orgId,
        actorId: actor.userId,
        actionType: "create_expense",
        summary,
        exactPayload: {
          driverId: actor.driverId || null,
          vehicleId: driver?.assignedVehicleId || null,
          category,
          amountPaise,
          description: `Logged from the voice assistant: ${data.text}`.slice(0, 300),
          expenseDate: new Date().toISOString().slice(0, 10),
        },
        status: "pending",
        expiresAt: new Date(Date.now() + PENDING_TTL_MS).toISOString(),
        isDemo: actor.isDemo,
      });
      return { intent, reply: t(language, "pending"), pending: { id: pending.id, summary } };
    }

    if (intent === "create_cash") {
      if (!actor.driverId) return { intent, reply: t(language, "askDriver") };
      const amountPaise = parsed.amountPaise || extractAmountPaise(data.text);
      if (!amountPaise) return { intent, reply: t(language, "missingAmount") };
      const driver = await sr.entities.Driver.get(actor.driverId).catch(() => null);
      const summary = `Record cash collection of ₹${(amountPaise / 100).toLocaleString("en-IN")} from ${driver?.name || "driver"}`;
      const pending = await sr.entities.PendingAction.create({
        organizationId: orgId,
        actorId: actor.userId,
        actionType: "create_cash_collection",
        summary,
        exactPayload: {
          driverId: actor.driverId,
          amountPaise,
          paymentMode: "cash",
          collectionDate: new Date().toISOString().slice(0, 10),
          reference: "Voice assistant entry",
        },
        status: "pending",
        expiresAt: new Date(Date.now() + PENDING_TTL_MS).toISOString(),
        isDemo: actor.isDemo,
      });
      return { intent, reply: t(language, "pending"), pending: { id: pending.id, summary } };
    }

    if (intent === "report_issue") {
      const vehicle = actor.driverId
        ? await sr.entities.Driver.get(actor.driverId).then((driver) => driver?.assignedVehicleId).catch(() => null)
        : null;
      const vehicles = await sr.entities.Vehicle.filter(query, { limit: 1 }).then(asList);
      const vehicleId = vehicle || vehicles[0]?.id;
      if (!vehicleId) return { intent, reply: t(language, "unknown") };
      const vehicleRecord = await sr.entities.Vehicle.get(vehicleId).catch(() => null);
      const summary = `Report ${String(parsed.issueType || "other").replace(/_/g, " ")} issue on ${
        vehicleRecord?.registrationNumber || "vehicle"
      } (${parsed.severity || "medium"} severity)`;
      const pending = await sr.entities.PendingAction.create({
        organizationId: orgId,
        actorId: actor.userId,
        actionType: "report_issue",
        summary,
        exactPayload: {
          vehicleId,
          driverId: actor.driverId || null,
          issueType: parsed.issueType || "other",
          severity: parsed.severity || "medium",
          description: String(parsed.description || data.text).slice(0, 400),
        },
        status: "pending",
        expiresAt: new Date(Date.now() + PENDING_TTL_MS).toISOString(),
        isDemo: actor.isDemo,
      });
      return { intent, reply: t(language, "pending"), pending: { id: pending.id, summary } };
    }

    return { intent: "unknown", reply: t(language, "unknown") };
  });

export const confirmPendingAction = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1), language: z.enum(["en", "hi", "kn"]).optional() }))
  .handler(async ({ data, context }) => {
    const { assertOrg, loadActor, logAudit } = await import("@/lib/org.server");
    const {
      performAssignDriver,
      performCreateCash,
      performCreateExpense,
      performReportIssue,
      performShipmentStatus,
    } = await import("@/lib/actions.server");
    const actor = await loadActor(context);
    const sr = context.getBase44().asServiceRole;
    const language = data.language || "en";

    const pending = await sr.entities.PendingAction.get(data.id).catch(() => null);
    if (!pending) throw Object.assign(new Error("That request could not be found."), { status: 404 });
    if (pending.actorId !== actor.userId || pending.organizationId !== assertOrg(actor)) {
      throw Object.assign(new Error("You can only confirm your own requests."), { status: 403 });
    }
    if (pending.status !== "pending") {
      throw Object.assign(new Error("This request was already handled."), { status: 409 });
    }
    if (new Date(pending.expiresAt).getTime() < Date.now()) {
      await sr.entities.PendingAction.update(pending.id, { status: "expired" });
      return { status: "expired", reply: t(language, "expired") };
    }

    const previous = await sr.entities.IdempotencyRecord.filter({ idempotencyKey: pending.id }).then(asList).catch(() => []);
    if (previous.length) {
      return { status: "confirmed", reply: t(language, "confirmed"), result: previous[0].result };
    }

    const payload = pending.exactPayload;
    const result = await (async () => {
      switch (pending.actionType) {
        case "shipment_status":
          return performShipmentStatus(sr, actor, { ...payload, source: "assistant" });
        case "create_expense":
          return performCreateExpense(sr, actor, { ...payload, source: "assistant" });
        case "create_cash_collection":
          return performCreateCash(sr, actor, { ...payload, source: "assistant" });
        case "report_issue":
          return performReportIssue(sr, actor, { ...payload, source: "assistant" });
        case "assign_driver":
          return performAssignDriver(sr, actor, { ...payload, source: "assistant" });
        default:
          throw Object.assign(new Error("That action is not supported."), { status: 400 });
      }
    })();

    await sr.entities.PendingAction.update(pending.id, {
      status: "confirmed",
      confirmedAt: new Date().toISOString(),
    });
    await sr.entities.IdempotencyRecord.create({
      organizationId: assertOrg(actor),
      idempotencyKey: pending.id,
      requestHash: `${pending.actionType}:${JSON.stringify(pending.exactPayload)}`.slice(0, 500),
      result,
      createdAt: new Date().toISOString(),
    });
    await logAudit(sr, actor, {
      action: "assistant.action_confirmed",
      entityType: pending.actionType === "shipment_status" ? "Shipment" : "PendingAction",
      entityId: pending.id,
      description: `Confirmed from the assistant: ${pending.summary}`,
      source: "assistant",
      isDemo: actor.isDemo,
    });

    return { status: "confirmed", reply: t(language, "confirmed"), result };
  });

export const cancelPendingAction = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1), language: z.enum(["en", "hi", "kn"]).optional() }))
  .handler(async ({ data, context }) => {
    const { loadActor } = await import("@/lib/org.server");
    const actor = await loadActor(context);
    const sr = context.getBase44().asServiceRole;
    const pending = await sr.entities.PendingAction.get(data.id).catch(() => null);
    if (!pending || pending.actorId !== actor.userId) {
      throw Object.assign(new Error("That request could not be found."), { status: 404 });
    }
    if (pending.status === "pending") {
      await sr.entities.PendingAction.update(pending.id, { status: "cancelled" });
    }
    return { status: "cancelled", reply: t(data.language || "en", "cancelled") };
  });