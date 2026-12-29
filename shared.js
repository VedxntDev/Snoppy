const reduced = matchMedia("(prefers-reduced-motion: reduce)");
function pop(element) {
  if (!reduced.matches)
    element.animate(
      [
        { transform: "translateY(6px)", opacity: 0.45 },
        { transform: "translateY(0)", opacity: 1 },
      ],
      { duration: 210 },
    );
}
document.querySelectorAll(".snippet button").forEach((button) => {
  const pre = button.previousElementSibling;
  button.setAttribute("aria-live", "polite");
  button.onclick = async () => {
    try {
      await navigator.clipboard.writeText(pre.textContent);
      button.textContent = "Copied!";
    } catch {
      const range = document.createRange();
      range.selectNodeContents(pre);
      const selection = getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      button.textContent = "Selected";
    }
    setTimeout(() => (button.textContent = "Copy"), 2000);
  };
});
const observer = new IntersectionObserver((entries) =>
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      pop(entry.target);
      observer.unobserve(entry.target);
    }
  }),
);
document
  .querySelectorAll("h2, .terminal, li")
  .forEach((el) => observer.observe(el));

const search = document.querySelector("#find");
if (search) {
  const items = [...document.querySelectorAll("details")];
  const open = items.map((d) => d.open);
  search.oninput = () => {
    const term = search.value.trim().toLowerCase();
    let count = 0;
    items.forEach((d, i) => {
      d.hidden = !d.textContent.toLowerCase().includes(term);
      d.open = term ? !d.hidden : open[i];
      if (!d.hidden) count++;
    });
    for (const section of document.querySelectorAll("#fix,#faq"))
      section.hidden = !section.querySelector("details:not([hidden])");
    document.querySelector("#matches").textContent = term
      ? count
        ? count + " matching guides"
        : "No results. Try Git, setup or a command name."
      : "";
  };
  document.querySelectorAll("details").forEach(
    (d) =>
      (d.ontoggle = () => {
        if (d.open) pop(d);
      }),
  );
}

const indiaTime = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Kolkata",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});
function updateCredits() {
  const now = new Date();
  const parts = Object.fromEntries(
    indiaTime.formatToParts(now).map(({ type, value }) => [type, value]),
  );
  document.getElementById("year").textContent = parts.year;
  const clock = document.getElementById("ist");
  clock.dateTime = now.toISOString();
  clock.textContent = parts.hour + ":" + parts.minute + " IST";
  clock.hidden = false;
  setTimeout(updateCredits, 60000 - (Date.now() % 60000));
}
updateCredits();
