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
const pup = document.querySelector(".joke");
const jokes = [
  "I saved<br>your spot!",
  "It works on<br>my machine!",
  "I fetch<br>branches!",
  "No bugs.<br>Only fleas.",
  "Sit. Stay.<br>Commit.",
  "Paws for<br>review!",
];
let joke = 0;
pup.onclick = () => {
  pup.querySelector("span").innerHTML = jokes[++joke % jokes.length];
  burst(pup);
};
const grass = document.querySelector("#grass");
for (let i = 0; i < 36; i++) {
  const x = 16 + i * 40,
    y = 116 + ((i * 43) % 68);
  const flower = [1, 5, 12, 16, 33, 35].includes(i);
  grass.insertAdjacentHTML(
    "beforeend",
    `<g transform="translate(${x} ${y}) rotate(${i % 2 ? 10 : -9})" stroke="#212319" stroke-linecap="round" stroke-width="2.5" fill="none"><path d="M-10 -6Q-5 -6 -4 0M0 -10L1 0M6 -2L11 -7"/>${flower ? '<path d="M0 0Q7 -14 1 -29"/><g transform="translate(1 -32)"><path fill="#fff" d="M-5 -6C-14 -22 10 -24 5 -6C20 -16 24 5 8 5C19 19 -3 22 -2 9C-14 24 -24 4 -9 2C-27 -3 -15 -18 -5 -6Z"/><circle r="6" fill="#ffcd21"/></g>' : ""}</g>`,
  );
}
const examples = [
  [
    "Where does the CLI choose a mode?",
    "tui/runHello.ts opens the launcher.\n\nmodes/cli.ts routes your choice to Agent, Plan or Ask.",
  ],
  [
    "Add a shortcut for Ask Mode.",
    "1. Register the shortcut in index.ts.\n2. Reuse runAskMode() from modes/ask.\n3. Test the shortcut and the existing menu.",
  ],
  [
    "Add an Ask shortcut to the CLI.",
    'Proposed change in index.ts\n+ program.command("ask")\n+   .action(() => runAskMode())',
  ],
];
const output = document.querySelector(".output");
const modes = document.querySelectorAll(".choices button");
function show(index) {
  output.closest(".terminal").classList.remove("break");
  modes.forEach((b, i) => b.setAttribute("aria-pressed", i === index));
  if (index === 0) {
    output.replaceChildren(
      document.querySelector("#sample").content.cloneNode(true),
    );
    const form = output.querySelector("form");
    const input = form.querySelector("input");
    form.onsubmit = (event) => {
      event.preventDefault();
      const next = input.value.trim();
      if (!next) return input.focus();
      const resume = document.createElement("button");
      resume.textContent = "Resume after coffee →";
      output.replaceChildren(
        "Saved on fix/login.\n\nA new commit changed src/auth.ts, a file you were editing.",
        resume,
      );
      output.closest(".terminal").classList.add("break");
      resume.onclick = () => {
        output.closest(".terminal").classList.remove("break");
        const again = document.createElement("button");
        again.textContent = "Try another note ↻";
        again.onclick = () => show(0);
        output.replaceChildren(
          "Next: " +
            next +
            "\nReview first · committed changes to paths you had in progress (1)\n  src/auth.ts\nChanged since pause (1)\n  src/auth.ts\nStill in progress (1)\n  tests/login.test.ts",
          again,
        );
        again.focus({ preventScroll: true });
        burst(again);
      };
      resume.focus({ preventScroll: true });
      pop(output);
    };
    return;
  }
  const [question, answer] = examples[index - 1];
  const prompt = document.createElement("strong");
  prompt.textContent = "> " + question;
  output.replaceChildren(prompt, answer);
  if (index === 3) {
    const decline = document.createElement("button");
    decline.textContent = "Decline change";
    decline.onclick = () =>
      decline.replaceWith("\n\nDeclined. No files changed.");
    output.append(decline);
  }
  pop(output);
}
modes.forEach((b, i) => (b.onclick = () => show(i)));
show(0);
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
function burst(target) {
  if (reduced.matches) return;
  const rect = target.getBoundingClientRect();
  for (let i = 0; i < 14; i++) {
    const bit = document.createElement("div");
    bit.className = "confetti";
    bit.style.left = rect.left + rect.width / 2 + "px";
    bit.style.top = rect.top + rect.height / 2 + "px";
    bit.style.background = ["#ffdb43", "#ff6057", "#9dea69", "#fff"][i % 4];
    document.body.append(bit);
    const theta = (2 * Math.PI * i) / 14;
    const x = Math.sin(theta) * 130,
      y = Math.cos(theta) * 85;
    bit.animate(
      [
        { transform: "scale(.5)" },
        {
          transform: `translate(${x}px,${y - 38}px) rotate(180deg)`,
          offset: 0.6,
        },
        {
          transform: `translate(${x * 1.15}px,${y + 30}px) rotate(290deg)`,
          opacity: 0,
        },
      ],
      { duration: 760, easing: "ease-out" },
    ).onfinish = () => bit.remove();
  }
}
const weather = document.querySelector(".weather");
const sky = document.querySelector(".sky");
weather.onclick = () => {
  const dark = sky.classList.toggle("night");
  weather.title = dark ? "Switch to day" : "Switch to night";
  weather.setAttribute("aria-label", weather.title);
  burst(weather);
};
document.querySelector("#letter").onsubmit = (event) => {
  event.preventDefault();
  const message = document.querySelector("#message");
  if (!message.value.trim()) return message.focus();
  const params = new URLSearchParams({
    title:
      document.querySelector("#topic").value +
      " · " +
      message.value.trim().split("\n")[0].slice(0, 60),
    body: message.value.trim(),
  });
  window.open(
    "https://github.com/VedxntDev/Snoppy/issues/new?" + params,
    "_blank",
    "noopener,noreferrer",
  );
};
const plane = document.querySelector(".launch");
plane.onclick = async () => {
  if (!reduced.matches) {
    const flight = plane.animate(
      [
        { transform: "translate(0) rotate(0)" },
        { transform: "translate(5vw,-16vh) rotate(-15deg)", offset: 0.38 },
        { transform: "translate(75vw,-40vh) rotate(22deg)" },
      ],
      { duration: 800, easing: "ease-in-out" },
    );
    await flight.finished;
  }
  document.querySelector("#feedback").scrollIntoView();
  document.querySelector("#message").focus({ preventScroll: true });
};
