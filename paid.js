const API_BASE = "https://easybuy-wifi-api.onrender.com";
const params = new URLSearchParams(window.location.search);
const paymentId = params.get("payment");
const set = (id, value) => { document.getElementById(id).textContent = value; };

async function loadPayment() {
  if (!paymentId) {
    set("status", "No payment reference was provided. Please return to the checkout page.");
    set("package", "Not available"); set("amount", "Not available"); set("receipt", "Not available"); set("reference", "Not available");
    return;
  }
  set("reference", paymentId);
  try {
    const response = await fetch(API_BASE + "/api/daraja/status/" + encodeURIComponent(paymentId));
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Unable to retrieve payment details.");
    if (data.status !== "payment_confirmed_access_pending") {
      set("status", "Payment status is currently: " + data.status.replaceAll("_", " ") + ". Please contact support if you have already been charged.");
      set("package", data.packageName || "Pending");
      set("amount", data.amount ? "KES " + Number(data.amount).toLocaleString("en-KE") : "Pending");
      set("receipt", data.receipt || "Pending");
      return;
    }
    set("package", data.packageName || "WiFi package");
    set("amount", "KES " + Number(data.amount).toLocaleString("en-KE"));
    set("receipt", data.receipt || "Confirmed");
    set("status", "Payment verified successfully. Keep this page for your records.");
  } catch (error) {
    set("status", error.message + " Keep your M-Pesa confirmation SMS as proof.");
    set("package", "Unavailable"); set("amount", "Unavailable"); set("receipt", "See M-Pesa SMS");
  }
}
loadPayment();