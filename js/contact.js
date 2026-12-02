/* Contact form: the site has no server, so the message is opened in the visitor's email app */
(() => {
  "use strict";
  const form = document.getElementById("form");
  const status = document.getElementById("status");

  form.addEventListener("submit", (e) => {
    e.preventDefault();   // the browser has already checked the required fields
    const v = (name) => form.elements[name].value.trim();
    const lines = [
      `Name: ${v("name")}`,
      `Email: ${v("email")}`,
      v("phone") && `Phone: ${v("phone")}`,
      v("need") && `Needs: ${v("need")}`,
      v("company") && `Company or product: ${v("company")}`,
      v("timeline") && `Timeline: ${v("timeline")}`,
    ].filter(Boolean);
    const subject = `Project enquiry from ${v("name")}`;
    const body = `${lines.join("\n")}\n\n${v("message")}`;
    const to = form.dataset.email;
    location.href = `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    status.textContent = `Your email app should open with the message ready to send. If it doesn't, write to ${to}.`;
  });
})();
