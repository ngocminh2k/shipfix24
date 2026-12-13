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
  intakeIssueBaseUrl: "https://github.com/ngocminh2k/shipfix24/issues/new",
};

function buildBriefText(pkgTitle, price, email, targetUrl, notes) {
  return [
    `Package: ${pkgTitle} (${price})`,
    `Contact Email: ${email || "(not provided)"}`,
    `Target URL / Repo: ${targetUrl || "(not provided)"}`,
    `Sprint Brief: ${notes || "(not provided)"}`,
  ].join("\n");
}

function buildPublicIntakeUrl(baseUrl, pkgTitle, price, targetUrl, notes) {
  const url = new URL(baseUrl);
  url.searchParams.set("title", `[Sprint Request] ${pkgTitle} (${price})`);
  const publicBody = [
    `### Sprint Package`,
    `${pkgTitle} (${price})`,
    "",
    `### Target URL / Repo`,
    targetUrl || "(add link here)",
    "",
    `### Scope / Bottleneck`,
    notes.slice(0, 600) || "(describe the bottleneck in 2-3 sentences)",
    "",
    `*(For privacy, please do not post passwords, API keys, or private credentials in public issues. Invoice/checkout link and private handoff will be arranged right after scope confirmation.)*`,
  ].join("\n");
  url.searchParams.set("body", publicBody);
  return url.toString();
}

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
  let selectedTitle = "";
  let selectedPrice = "";

  function clearNotice() {
    checkoutNotice.hidden = true;
    checkoutNotice.replaceChildren();
  }

  function openModal(pkgKey, title, price) {
    selectedPackage = pkgKey;
    selectedTitle = title;
    selectedPrice = price;
    modalTitle.textContent = title;
    modalSubtitle.textContent = `Fixed price: ${price} · Delivered within 24–48 hours`;
    clearNotice();
    const hasCheckout = Boolean(CONFIG.checkoutLinks[pkgKey]);
    submitBtn.textContent = hasCheckout
      ? `Continue to Checkout (${price})`
      : `Prepare Sprint Intake (${price})`;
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
      const fullBrief = buildBriefText(selectedTitle, selectedPrice, email, targetUrl, notes);
      const issueUrl = buildPublicIntakeUrl(
        CONFIG.intakeIssueBaseUrl,
        selectedTitle,
        selectedPrice,
        targetUrl,
        notes
      );

      checkoutNotice.replaceChildren();
      const lead = document.createElement("p");
      lead.style.margin = "0 0 0.65rem";
      lead.textContent =
        "Your sprint brief is ready. Submit it via Direct GitHub Intake for a free 60-second pre-check + invoice link, or copy the brief to DM/email:";
      checkoutNotice.appendChild(lead);

      const actions = document.createElement("div");
      actions.style.display = "flex";
      actions.style.flexWrap = "wrap";
      actions.style.gap = "0.5rem";

      const openLink = document.createElement("a");
      openLink.href = issueUrl;
      openLink.target = "_blank";
      openLink.rel = "noopener noreferrer";
      openLink.className = "btn btn-sm btn-primary";
      openLink.textContent = "Submit Sprint Brief on GitHub";
      actions.appendChild(openLink);

      const copyBtn = document.createElement("button");
      copyBtn.type = "button";
      copyBtn.className = "btn btn-sm btn-ghost";
      copyBtn.textContent = "Copy Brief";
      copyBtn.addEventListener("click", () => {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(fullBrief).then(() => {
            copyBtn.textContent = "Copied!";
          }).catch(() => {
            copyBtn.textContent = "Copy manually below";
          });
        }
      });
      actions.appendChild(copyBtn);

      checkoutNotice.appendChild(actions);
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
