const packages = {
  hour: { name: "1 Hour plan", duration: "60 minutes", price: 5 },
  threeHours: { name: "3 Hours plan", duration: "3 hours", price: 10 },
  twelveHours: { name: "12 Hours plan", duration: "12 hours", price: 15 },
  daily: { name: "Daily plan", duration: "24 hours", price: 20 },
  weekly: { name: "Weekly plan", duration: "7 days", price: 100 },
  monthly: { name: "Monthly plan", duration: "30 days", price: 300 }
};

let selectedPackage = "weekly";
const planButtons = document.querySelectorAll(".plan-card");
const selectedPlan = document.getElementById("selected-plan");
const selectedPrice = document.getElementById("selected-price");
const form = document.getElementById("payment-form");
const phoneInput = document.getElementById("phone");
const message = document.getElementById("form-message");

function choosePackage(key) {
  if (!packages[key]) return;
  selectedPackage = key;
  const plan = packages[key];
  planButtons.forEach(button => {
    const active = button.dataset.plan === key;
    button.setAttribute("aria-pressed", String(active));
  });
  selectedPlan.textContent = plan.name + " · " + plan.duration;
  selectedPrice.textContent = "KES " + plan.price;
  message.textContent = "You’ll receive an M-Pesa prompt on your phone.";
  message.classList.remove("error");
}

planButtons.forEach(button => {
  button.addEventListener("click", () => choosePackage(button.dataset.plan));
});

phoneInput.addEventListener("input", () => {
  phoneInput.value = phoneInput.value.replace(/\\D/g, "").slice(0, 9);
});

form.addEventListener("submit", event => {
  event.preventDefault();
  const phone = phoneInput.value.trim();
  if (!/^(7|1)\\d{8}$/.test(phone)) {
    message.textContent = "Enter a valid Kenyan number, for example 712345678.";
    message.classList.add("error");
    phoneInput.focus();
    return;
  }

  // Payment is intentionally not simulated. Connect this form to a secure
  // server-side Daraja STK Push endpoint before accepting real payments.
  message.textContent = "The portal design is ready. M-Pesa checkout will activate after the payment server is connected.";
  message.classList.remove("error");
});

document.getElementById("year").textContent = new Date().getFullYear();
choosePackage(selectedPackage);