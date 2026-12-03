/* Contact form. The site has no server of its own, so:
   - "Send message" emails the enquiry through FormSubmit (formsubmit.co) to data-email
   - "Send on WhatsApp" opens a chat with data-whatsapp, the message already typed, for the visitor to send
   If the email service can't be reached, the visitor's own email app is offered instead. */
(() => {
  "use strict";
  const form = document.getElementById("form");
  const status = document.getElementById("status");
  const send = form.querySelector('button[type="submit"]');
  const wa = document.getElementById("waSend");
  const to = form.dataset.email;
  const v = (name) => form.elements[name].value.trim();

  const subject = () => `Portfolio enquiry from ${v("name")}`;
  const text = () => `${[
    `Name: ${v("name")}`,
    `Email: ${v("email")}`,
    v("phone") && `Phone: ${v("phone")}`,
    v("need") && `Needs: ${v("need")}`,
    v("company") && `Company or product: ${v("company")}`,
    v("timeline") && `Timeline: ${v("timeline")}`,
  ].filter(Boolean).join("\n")}\n\n${v("message")}`;

  const say = (message, link, label) => {
    status.textContent = message;
    if (!link) return;
    const a = document.createElement("a");
    a.href = link;
    a.textContent = label;
    status.append(" ", a);
  };

  wa.addEventListener("click", () => {
    if (!form.reportValidity()) return;
    const url = `https://wa.me/${form.dataset.whatsapp}?text=${encodeURIComponent(`${subject()}\n\n${text()}`)}`;
    if (!window.open(url, "_blank", "noopener")) { /* with noopener the return value is always null, so offer the link too */ }
    say("WhatsApp should open with your message typed. Press send there. If it didn't open,", url, "tap here.");
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();   // the browser has already checked the required fields
    if (form.elements._honey.value) return;   // filled only by bots
    send.disabled = true;
    say("Sending…");
    const mail = `mailto:${to}?subject=${encodeURIComponent(subject())}&body=${encodeURIComponent(text())}`;
    try {
      const res = await fetch(`https://formsubmit.co/ajax/${to}`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          _subject: subject(), _template: "table", _captcha: "false",
          name: v("name"), email: v("email"), phone: v("phone"), need: v("need"),
          company: v("company"), timeline: v("timeline"), message: v("message"),
        }),
        signal: AbortSignal.timeout ? AbortSignal.timeout(15000) : undefined,
      });
      const data = await res.json();
      if (!res.ok || String(data.success) !== "true") throw new Error(data.message || res.status);
      form.reset();
      say("Thank you, your message has been sent. I'll get back to you soon.");
    } catch (err) {
      say("The message couldn't be sent from here. Use WhatsApp, or", mail, "send it from your email app.");
    } finally {
      send.disabled = false;
    }
  });
})();
