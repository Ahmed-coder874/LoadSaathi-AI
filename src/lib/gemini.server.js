import { secrets } from "base44:runtime";

export function geminiConfigured() {
  return Boolean(secrets.get("GEMINI_API_KEY"));
}

const SYSTEM_PROMPT = `You are the intent parser for LoadSaathi AI, an Indian logistics operations assistant.
Return ONLY JSON with this shape:
{"intent":"list_shipments|shipment_status|create_expense|create_cash|report_issue|unknown",
 "shipmentId":"LS1045 or empty",
 "status":"assigned|picked_up|in_transit|delivered|failed|cancelled or empty",
 "amountRupees":number or 0,
 "category":"fuel|maintenance|toll|food|parking|other or empty",
 "paymentMode":"cash|upi|bank_transfer|cheque or empty",
 "vehicleRegistration":"or empty",
 "issueType":"breakdown|tyre|engine|accident|maintenance|other or empty",
 "severity":"low|medium|high|critical or empty",
 "description":"short english summary"}
The command may be English, Hindi, Kannada or Hinglish. Never invent a shipment id that is not in the text.`;

export async function parseWithGemini(text) {
  const key = secrets.get("GEMINI_API_KEY");
  if (!key) return null;

  try {
    const response = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent",
      {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": key },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
          contents: [{ role: "user", parts: [{ text }] }],
          generationConfig: { temperature: 0, responseMimeType: "application/json" },
        }),
      }
    );
    if (!response.ok) return null;
    const payload = await response.json();
    const raw = payload?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && parsed.intent ? parsed : null;
  } catch {
    return null;
  }
}