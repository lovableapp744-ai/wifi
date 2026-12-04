const express = require("express");
const crypto = require("crypto");

const app = express();
app.use(express.json({ limit: "32kb" }));

const PORT = process.env.PORT || 10000;
const FRONTEND_ORIGIN = process.env.FRONTEND_ORIGIN || "https://easybuy-wifi-portal.onrender.com";
const TILL_NUMBER = process.env.MANUAL_TILL_NUMBER || "4270738";
const DARAJA_ENV = process.env.DARAJA_ENV || "sandbox";
const DARAJA_BASE_URL = DARAJA_ENV === "production" ? "https://api.safaricom.co.ke" : "https://sandbox.safaricom.co.ke";
const DARAJA_TILL_NUMBER = process.env.DARAJA_TILL_NUMBER || TILL_NUMBER;
const pendingManual = new Map();
const pendingStk = new Map();

const packages = {
  kumi: { name: "KUMI", amount: 10, duration: "40 minutes", devices: 1 },
  mbaO: { name: "MBAO", amount: 20, duration: "2 hours", devices: 1 },
  eightHour: { name: "8-HOUR", amount: 50, duration: "8 hours", devices: 1 },
  daily: { name: "DAILY", amount: 80, duration: "24 hours", devices: 1 },
  weeklySolo: { name: "WEEKLY SOLO", amount: 280, duration: "7 days", devices: 1 },
  monthlySolo: { name: "MONTHLY SOLO", amount: 720, duration: "30 days", devices: 1 },
  dailyDuo: { name: "DAILY DUO", amount: 140, duration: "24 hours", devices: 2 },
  weeklyDuo: { name: "WEEKLY DUO", amount: 380, duration: "7 days", devices: 2 },
  monthlyDuo: { name: "MONTHLY DUO", amount: 1000, duration: "30 days", devices: 2 },
  family3: { name: "FAMILY x3", amount: 1300, duration: "30 days", devices: 3 },
  family4: { name: "FAMILY x4", amount: 1600, duration: "30 days", devices: 4 },
  family5: { name: "FAMILY x5", amount: 1800, duration: "30 days", devices: 5 },
  family6: { name: "FAMILY x6", amount: 2000, duration: "30 days", devices: 6 },
  quarterlyDuo: { name: "QUARTERLY DUO", amount: 2700, duration: "90 days", devices: 2 },
  quarterlyFamily3: { name: "QTRLY FAMILY x3", amount: 3500, duration: "90 days", devices: 3 },
  quarterlyFamily4: { name: "QTRLY FAMILY x4", amount: 4200, duration: "90 days", devices: 4 },
  quarterlyFamily5: { name: "QTRLY FAMILY x5", amount: 4800, duration: "90 days", devices: 5 },
  quarterlyFamily6: { name: "QTRLY FAMILY x6", amount: 5300, duration: "90 days", devices: 6 }
};

app.use((req, res, next) => {
  const origin = req.headers.origin;
  if (origin === FRONTEND_ORIGIN || !origin) {
    res.setHeader("Access-Control-Allow-Origin", origin || FRONTEND_ORIGIN);
    res.setHeader("Vary", "Origin");
  }
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type,Authorization");
  if (req.method === "OPTIONS") return res.sendStatus(204);
  next();
});

function adminOnly(req, res, next) {
  const expectedUser = process.env.ADMIN_EMAIL;
  const expectedPass = process.env.ADMIN_PASSWORD;
  if (!expectedUser || !expectedPass) return res.status(503).json({ error: "Admin access is not configured." });
  const header = req.headers.authorization || "";
  const token = header.startsWith("Basic ") ? header.slice(6) : "";
  let supplied = "";
  try { supplied = Buffer.from(token, "base64").toString("utf8"); } catch {}
  const [user, ...passParts] = supplied.split(":");
  const pass = passParts.join(":");
  const a = Buffer.from(user || "");
  const b = Buffer.from(expectedUser);
  const c = Buffer.from(pass || "");
  const d = Buffer.from(expectedPass);
  if (a.length !== b.length || c.length !== d.length ||
      !crypto.timingSafeEqual(a, b) || !crypto.timingSafeEqual(c, d)) {
    res.setHeader("WWW-Authenticate", 'Basic realm="EASYBUY WiFi Admin"');
    return res.status(401).json({ error: "Admin authentication required." });
  }
  next();
}

function normalizePhone(value) {
  const digits = String(value || "").replace(/\D/g, "");
  if (/^(7|1)\d{8}$/.test(digits)) return "254" + digits;
  if (/^254(7|1)\d{8}$/.test(digits)) return digits;
  return null;
}

function packageFor(key) {
  return Object.prototype.hasOwnProperty.call(packages, key) ? packages[key] : null;
}

app.get("/health", (req, res) => res.json({ ok: true, service: "easybuy-wifi-api" }));
app.get("/api/config", (req, res) => res.json({ tillNumber: TILL_NUMBER, manualPaymentEnabled: true, darajaEnvironment: DARAJA_ENV, darajaConfigured: Boolean(process.env.DARAJA_CONSUMER_KEY && process.env.DARAJA_CONSUMER_SECRET && process.env.DARAJA_PASSKEY && process.env.DARAJA_CALLBACK_URL && process.env.DARAJA_SHORTCODE), tillNumber: DARAJA_TILL_NUMBER }));

app.post("/api/manual-payment", (req, res) => {
  const { packageId, phone, mpesaCode } = req.body || {};
  const plan = packageFor(packageId);
  const normalizedPhone = normalizePhone(phone);
  const receipt = String(mpesaCode || "").trim().toUpperCase();
  if (!plan || !normalizedPhone || !/^[A-Z0-9]{8,12}$/.test(receipt)) {
    return res.status(400).json({ error: "Enter a valid package, Kenyan phone number and M-Pesa receipt code." });
  }
  const duplicate = [...pendingManual.values()].some(item => item.mpesaCode === receipt);
  if (duplicate) return res.status(409).json({ error: "That M-Pesa receipt code has already been submitted." });
  const id = crypto.randomUUID();
  const record = { id, packageId, packageName: plan.name, amount: plan.amount, duration: plan.duration, devices: plan.devices, phone: normalizedPhone, mpesaCode: receipt, status: "pending_verification", createdAt: new Date().toISOString() };
  pendingManual.set(id, record);
  return res.status(201).json({ ok: true, reference: id, status: record.status, message: "Payment details submitted for manual verification. Internet access is not active yet." });
});

app.get("/api/admin/manual-payments", adminOnly, (req, res) => {
  res.json({ payments: [...pendingManual.values()].sort((a,b) => b.createdAt.localeCompare(a.createdAt)) });
});

app.post("/api/admin/manual-payments/:id/approve", adminOnly, (req, res) => {
  const record = pendingManual.get(req.params.id);
  if (!record) return res.status(404).json({ error: "Payment record not found." });
  if (record.status !== "pending_verification") return res.status(409).json({ error: "Payment is not awaiting verification." });
  record.status = "payment_confirmed_access_pending";
  record.verifiedAt = new Date().toISOString();
  return res.json({ ok: true, payment: record, message: "Payment marked confirmed. Omada access activation is not yet integrated." });
});

function darajaTimestamp() {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Africa/Nairobi",
    year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit",
    hourCycle: "h23"
  }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map(part => [part.type, part.value]));
  return values.year + values.month + values.day + values.hour + values.minute + values.second;
}

function darajaConfigReady() {
  return ["DARAJA_CONSUMER_KEY","DARAJA_CONSUMER_SECRET","DARAJA_PASSKEY","DARAJA_CALLBACK_URL","DARAJA_SHORTCODE"].every(key => Boolean(process.env[key])) && (DARAJA_ENV === "sandbox" || DARAJA_ENV === "production");
}
async function darajaToken() {
  const credentials = Buffer.from(process.env.DARAJA_CONSUMER_KEY + ":" + process.env.DARAJA_CONSUMER_SECRET).toString("base64");
  const response = await fetch(`${DARAJA_BASE_URL}/oauth/v1/generate?grant_type=client_credentials`, {
    headers: { Authorization: "Basic " + credentials }
  });
  const data = await response.json();
  if (!response.ok || !data.access_token) throw new Error(data.errorMessage || "Could not obtain Daraja access token.");
  return data.access_token;
}

app.post("/api/daraja/stkpush", async (req, res) => {
  try {
    if (!darajaConfigReady()) return res.status(503).json({ error: "Daraja credentials or live shortcode configuration are incomplete." });
    if (DARAJA_ENV === "production" && process.env.DARAJA_LIVE_ENABLED !== "true") return res.status(503).json({ error: "Live STK Push is temporarily disabled while production payment configuration is being verified. Use the Till payment instructions for now." });
    const { packageId, phone } = req.body || {};
    const plan = packageFor(packageId);
    const normalizedPhone = normalizePhone(phone);
    if (!plan || !normalizedPhone) return res.status(400).json({ error: "Choose a valid package and enter a valid Kenyan phone number." });
    const shortcode = process.env.DARAJA_SHORTCODE || "174379";
    const timestamp = darajaTimestamp();
    const password = Buffer.from(shortcode + process.env.DARAJA_PASSKEY + timestamp).toString("base64");
    const token = await darajaToken();
    const payload = {
      BusinessShortCode: shortcode,
      Password: password,
      Timestamp: timestamp,
      TransactionType: process.env.DARAJA_TRANSACTION_TYPE || (DARAJA_ENV === "production" ? "CustomerBuyGoodsOnline" : "CustomerPayBillOnline"),
      Amount: plan.amount,
      PartyA: normalizedPhone,
      PartyB: DARAJA_ENV === "production" ? DARAJA_TILL_NUMBER : shortcode,
      PhoneNumber: normalizedPhone,
      CallBackURL: process.env.DARAJA_CALLBACK_URL,
      AccountReference: "EASYBUY-WIFI",
      TransactionDesc: plan.name + " WiFi"
    };
    const response = await fetch(`${DARAJA_BASE_URL}/mpesa/stkpush/v1/processrequest`, {
      method: "POST",
      headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    const data = await response.json();
    if (!response.ok || data.ResponseCode !== "0") return res.status(502).json({ error: data.errorMessage || data.ResponseDescription || "Daraja rejected the STK request." });
    pendingStk.set(data.CheckoutRequestID, { packageId, packageName: plan.name, amount: plan.amount, duration: plan.duration, devices: plan.devices, phone: normalizedPhone, status: "stk_sent", createdAt: new Date().toISOString() });
    return res.status(202).json({ ok: true, checkoutRequestId: data.CheckoutRequestID, customerMessage: data.CustomerMessage || "Check your phone for the M-Pesa payment prompt." });
  } catch (error) {
    console.error("Daraja STK error:", error.message);
    return res.status(502).json({ error: "Unable to start Daraja payment. Check the production environment, shortcode, Till configuration and credentials." });
  }
});

async function queryDarajaPayment(checkoutRequestId) {
  const shortcode=process.env.DARAJA_SHORTCODE||"174379";
  const timestamp=darajaTimestamp();
  const password=Buffer.from(shortcode+process.env.DARAJA_PASSKEY+timestamp).toString("base64");
  const token=await darajaToken();
  const response=await fetch(`${DARAJA_BASE_URL}/mpesa/stkpushquery/v1/query`,{method:"POST",headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},body:JSON.stringify({BusinessShortCode:shortcode,Password:password,Timestamp:timestamp,CheckoutRequestID:checkoutRequestId})});
  return {httpOk:response.ok,data:await response.json()};
}

app.post("/api/daraja/callback", async (req, res) => {
  const callback = req.body && req.body.Body && req.body.Body.stkCallback;
  if (!callback || !callback.CheckoutRequestID) return res.status(400).json({ ResultCode: 1, ResultDesc: "Invalid callback payload" });
  const record = pendingStk.get(callback.CheckoutRequestID);
  if (record) {
    if (Number(callback.ResultCode) === 0) {
      try {
        const verification=await queryDarajaPayment(callback.CheckoutRequestID);
        const result=verification.data||{};
        if(verification.httpOk && String(result.ResponseCode)==="0" && Number(result.ResultCode)===0) {
          const items=callback.CallbackMetadata&&callback.CallbackMetadata.Item||[];
          const read=name=>(items.find(item=>item.Name===name)||{}).Value;
          const amount=Number(read("Amount"));
          if(amount===record.amount) {
            record.status="payment_confirmed_access_pending";
            record.mpesaReceiptNumber=read("MpesaReceiptNumber")||null;
            record.amountPaid=amount; record.paidPhone=read("PhoneNumber")||null;
            record.completedAt=new Date().toISOString();
          } else { record.status="verification_review"; record.failureReason="Amount mismatch; manual investigation required."; }
        } else { record.status="verification_review"; record.failureReason="Daraja STK query did not confirm payment."; }
      } catch(error) {
        console.error("Daraja callback verification error:",error.message);
        record.status="verification_review"; record.failureReason="Could not verify callback with Daraja STK query.";
      }
    } else {
      record.status = "failed";
      record.failureReason = callback.ResultDesc || "Payment was not completed.";
    }
  }
  console.log("Daraja callback received", callback.CheckoutRequestID, callback.ResultCode);
  res.json({ ResultCode: 0, ResultDesc: "Accepted" });
});

app.get("/api/daraja/status/:id", (req, res) => {
  const record = pendingStk.get(req.params.id);
  if (!record) return res.status(404).json({ error: "Payment request not found. Test records are held temporarily in service memory." });
  res.json({ status: record.status, packageName: record.packageName, amount: record.amount, receipt: record.mpesaReceiptNumber || null });
});

app.listen(PORT, "0.0.0.0", () => console.log("EASYBUY WiFi API listening on " + PORT));
