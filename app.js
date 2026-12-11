"use strict";

/**
 * Drop your live Lemon Squeezy / Polar / Stripe / PayPal checkout URLs here.
 * Leave empty ("") while in preview mode — the intake modal will display a safe notice
 * and save the brief details locally without losing user input.
 */
const CONFIG = {
  checkoutLinks: {
    "speed-rescue": "",
    "automation-fix": "",
    "landing-page": "",
  },
};

(function initStorefront() {
  const modal = document.getElementById("order-modal");
  const modalTitle = document.getElementById("modal-title");
  const modalSubtitle = document.getElementById("modal-subtitle");
  const intakeForm = document.getElementById("intake-form");
  const checkoutNotice = document.getElementById("checkout-notice");
  const submitBtn = document.getElementById("modal-submit-btn");

  if (!modal || !modalTitle || !modalSubtitle || !intakeForm || !checkoutNotice || !submitBtn) {
    return;
  }

  let selectedPackage = "";

  function openModal(pkgKey, title, price) {
    selectedPackage = pkgKey;
    modalTitle.textContent = title;
    modalSubtitle.textContent = `Fixed price: ${price} · Delivered within 24–48 hours`;
    checkoutNotice.hidden = true;
    checkoutNotice.textContent = "";
    submitBtn.textContent = `Continue to Checkout (${price})`;
    modal.hidden = false;
    modal.setAttribute("aria-hidden", "false");
  }

  function closeModal() {
    modal.hidden = true;
    modal.setAttribute("aria-hidden", "true");
  }

  document.querySelectorAll(".order-btn").forEach((button) => {
    button.addEventListener("click", () => {
      const pkgKey = button.getAttribute("data-package") || "";
      const title = button.getAttribute("data-title") || "Book Sprint";
      const price = button.getAttribute("data-price") || "";
      openModal(pkgKey, title, price);
    });
  });

  document.querySelectorAll("[data-close-modal]").forEach((el) => {
    el.addEventListener("click", closeModal);
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !modal.hidden) {
      closeModal();
    }
  });

  intakeForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const formData = new FormData(intakeForm);
    const email = String(formData.get("email") || "").trim();
    const targetUrl = String(formData.get("targetUrl") || "").trim();
    const notes = String(formData.get("notes") || "").trim();

    const checkoutUrl = CONFIG.checkoutLinks[selectedPackage] || "";
    if (!checkoutUrl) {
      checkoutNotice.textContent =
        "Checkout URL not configured yet. Add your Lemon Squeezy / Polar / Stripe link in site/app.js -> CONFIG.checkoutLinks to go live.";
      checkoutNotice.hidden = false;
      return;
    }

    const redirectUrl = new URL(checkoutUrl);
    if (email) redirectUrl.searchParams.set("checkout[email]", email);
    if (targetUrl) redirectUrl.searchParams.set("checkout[custom][target_url]", targetUrl);
    if (notes) redirectUrl.searchParams.set("checkout[custom][brief]", notes.slice(0, 240));
    window.location.href = redirectUrl.toString();
  });
})();
