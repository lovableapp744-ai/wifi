const packages = {
  kumi: { name: "KUMI", duration: "40 minutes", price: 10, devices: 1, group: "quick" },
  mbaO: { name: "MBAO", duration: "2 hours", price: 20, devices: 1, group: "quick" },
  eightHour: { name: "8-HOUR", duration: "8 hours", price: 50, devices: 1, group: "quick" },
  daily: { name: "DAILY", duration: "24 hours", price: 80, devices: 1, group: "quick" },
  weeklySolo: { name: "WEEKLY SOLO", duration: "7 days", price: 280, devices: 1, group: "solo" },
  monthlySolo: { name: "MONTHLY SOLO", duration: "30 days", price: 720, devices: 1, group: "solo" },
  dailyDuo: { name: "DAILY DUO", duration: "24 hours", price: 140, devices: 2, group: "multi" },
  weeklyDuo: { name: "WEEKLY DUO", duration: "7 days", price: 380, devices: 2, group: "multi" },
  monthlyDuo: { name: "MONTHLY DUO", duration: "30 days", price: 1000, devices: 2, group: "multi" },
  family3: { name: "FAMILY x3", duration: "30 days", price: 1300, devices: 3, group: "multi" },
  family4: { name: "FAMILY x4", duration: "30 days", price: 1600, devices: 4, group: "multi" },
  family5: { name: "FAMILY x5", duration: "30 days", price: 1800, devices: 5, group: "multi" },
  family6: { name: "FAMILY x6", duration: "30 days", price: 2000, devices: 6, group: "multi" },
  quarterlyDuo: { name: "QUARTERLY DUO", duration: "90 days", price: 2700, devices: 2, group: "quarterly" },
  quarterlyFamily3: { name: "QTRLY FAMILY x3", duration: "90 days", price: 3500, devices: 3, group: "quarterly" },
  quarterlyFamily4: { name: "QTRLY FAMILY x4", duration: "90 days", price: 4200, devices: 4, group: "quarterly" },
  quarterlyFamily5: { name: "QTRLY FAMILY x5", duration: "90 days", price: 4800, devices: 5, group: "quarterly" },
  quarterlyFamily6: { name: "QTRLY FAMILY x6", duration: "90 days", price: 5300, devices: 6, group: "quarterly" }
};

const groupTargets = {
  quick: document.getElementById("quick-plans"),
  solo: document.getElementById("solo-plans"),
  multi: document.getElementById("multi-plans"),
  quarterly: document.getElementById("quarterly-plans")
};

let selectedPackage = "kumi";
const selectedPlan = document.getElementById("selected-plan");
const selectedPrice = document.getElementById("selected-price");
const form = document.getElementById("payment-form");
const phoneInput = document.getElementById("phone");
const message = document.getElementById("form-message");

function renderPackages() {
  Object.entries(packages).forEach(([key, plan]) => {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "plan-card";
    card.dataset.plan = key;
    card.setAttribute("aria-pressed", "false");
    const deviceLabel = plan.devices === 1 ? "1 device" : plan.devices + " devices";
    card.innerHTML = `
      ${key === "weeklySolo" ? '<span class="popular-tag">WEEKLY PLAN</span>' : ""}
      <span class="plan-name">${plan.name}</span>
      <strong class="plan-price">KES ${plan.price.toLocaleString("en-KE")}</strong>
      <span class="plan-duration">${plan.duration} · ${deviceLabel}</span>
      <span class="plan-cta">Select package <b>→</b></span>`;
    card.addEventListener("click", () => choosePackage(key));
    groupTargets[plan.group].appendChild(card);
  });
}

function choosePackage(key) {
  if (!packages[key]) return;
  selectedPackage = key;
  const plan = packages[key];
  document.querySelectorAll(".plan-card").forEach(button => {
    button.setAttribute("aria-pressed", String(button.dataset.plan === key));
  });
  const deviceLabel = plan.devices === 1 ? "1 device" : plan.devices + " devices";
  selectedPlan.textContent = plan.name + " · " + plan.duration + " · " + deviceLabel;
  selectedPrice.textContent = "KES " + plan.price.toLocaleString("en-KE");
  message.textContent = "Selected: " + plan.name + ". Enter your M-Pesa number to continue.";
  message.classList.remove("error");
}

phoneInput.addEventListener("input", () => {
  phoneInput.value = phoneInput.value.replace(/\D/g, "").slice(0, 9);
});

form.addEventListener("submit", event => {
  event.preventDefault();
  const phone = phoneInput.value.trim();
  if (!/^(7|1)\d{8}$/.test(phone)) {
    message.textContent = "Enter a valid Kenyan number, for example 712345678.";
    message.classList.add("error");
    phoneInput.focus();
    return;
  }

  // Payment is intentionally not simulated. Connect this form to a secure
  // server-side Daraja STK Push endpoint before accepting real payments.
  message.textContent = "Package selected. M-Pesa checkout will activate after the secure payment server is connected.";
  message.classList.remove("error");
});

renderPackages();
document.getElementById("year").textContent = new Date().getFullYear();
choosePackage(selectedPackage);
