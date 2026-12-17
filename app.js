"use strict";

/**
 * Payment rails per package.
 *
 * "paypal"   -> a PayPal invoice link (PayPal "Request money" / invoice). This is
 *               the rail that works for a Vietnam-based seller: PayPal VN can
 *               receive money and the buyer can pay with a card or PayPal balance.
 *               PayPal.Me is NOT available on PayPal VN, so it is not used here.
 * "checkout" -> a hosted checkout URL (Lemon Squeezy / Polar / Stripe) that takes
 *               the buyer straight to payment.
 * ""         -> no live rail yet; the intake falls back to a GitHub brief so the
 *               seller can send the invoice manually.
 *
 * The seller fills these in once. Empty strings are safe: the intake modal then
 * offers the manual path instead of sending anyone to a dead link.
 */
const CONFIG = {
  checkoutLinks: {
    "speed-rescue": "",
    "automation-fix": "",
    "landing-page": "",
  },
  // Payment rail used when no hosted checkout URL is set: "paypal" | "" | null.
  // With "paypal" the buyer is sent to the invoice link below.
  fallbackRail: "",
  paypalInvoiceUrl: "",
  // Where the buyer reaches you. Shown in the intake confirmation so a buyer who
  // cannot pay online still knows how to start the conversation.
  contactEmail: "minhdtn@gmail.com",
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
  // Public issue body: scope only. Never include the customer's email address —
  // it would be visible to anyone browsing the repo, and it is how they are
  // contacted anyway (the brief text carries the reply address).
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
    `*(Please do not post passwords, API keys, or other private credentials in a public issue. A private handoff and invoice link are arranged right after scope confirmation.)*`,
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

  /**
   * The payment URL for a package: a hosted checkout if one is set, otherwise the
   * PayPal invoice link when that rail is enabled. Empty string means "no live
   * rail yet" and the intake falls back to the manual brief.
   */
  function resolvePaymentUrl(pkgKey) {
    const hosted = CONFIG.checkoutLinks[pkgKey] || "";
    if (hosted) return hosted;
    if (CONFIG.fallbackRail === "paypal") return CONFIG.paypalInvoiceUrl || "";
    return "";
  }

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
    const hasCheckout = Boolean(resolvePaymentUrl(pkgKey));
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

    const checkoutUrl = resolvePaymentUrl(selectedPackage);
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

      const mailLink = document.createElement("a");
      mailLink.href = `mailto:${CONFIG.contactEmail}?subject=${encodeURIComponent(
        `Sprint request — ${selectedTitle} (${selectedPrice})`
      )}&body=${encodeURIComponent(fullBrief)}`;
      mailLink.className = "btn btn-sm btn-ghost";
      mailLink.textContent = "Email the brief";
      actions.appendChild(mailLink);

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
