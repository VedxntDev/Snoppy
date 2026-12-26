const find = (id) => document.getElementById(id);
const task = find("task");
const isNight = () => sky.classList.contains("night");
let previousTime = false;
function changePage(id, night) {
  if (isNight() !== night) weather.click();
  sky.dataset.page = id;
  pup.querySelector("span").innerHTML = {
    leave: "Need a<br>coffee?",
    away: "I saved<br>your spot!",
    back: "Back to<br>business!",
  }[id];
  document
    .querySelectorAll("#story .page")
    .forEach((page) => (page.hidden = page.id !== id));
  if (!reduced.matches) {
    find(id).animate(
      [
        { transform: "translateY(40px) rotate(-4deg)", opacity: 0 },
        { transform: "translateY(-6px) rotate(1deg)", opacity: 1 },
        { transform: "none" },
      ],
      { duration: 520, easing: "ease-out" },
    );
    weather.animate(
      [
        { transform: "translateY(0)" },
        { transform: "translateY(-170%) rotate(130deg)" },
        { transform: "translateY(0) rotate(360deg)" },
      ],
      { duration: 750 },
    );
  }
  const control = find(id).querySelector("input,button,summary");
  control.focus({ preventScroll: true });
  if (innerWidth <= 760) sky.scrollIntoView();
}
find("pause").onsubmit = (e) => {
  e.preventDefault();
  if (!task.value.trim()) return task.focus();
  previousTime = isNight();
  if (!reduced.matches) {
    const paper = document.createElement("div");
    paper.className = "flying";
    paper.textContent = task.value;
    const rect = task.getBoundingClientRect();
    const to = document.querySelector(".pup img").getBoundingClientRect();
    document.body.append(paper);
    const x = to.left + to.width * 0.2 - rect.left,
      y = to.top + to.height * 0.46 - rect.top;
    Object.assign(paper.style, {
      left: rect.left + "px",
      top: rect.top + "px",
    });
    paper.animate(
      [
        { transform: "rotate(-5deg)" },
        {
          transform:
            "translate(" +
            x * 0.55 +
            "px," +
            (y * 0.3 - 105) +
            "px) rotate(18deg)",
        },
        {
          transform:
            "translate(" + x + "px," + y + "px) rotate(-25deg) scale(.08)",
          opacity: 0,
        },
      ],
      { duration: 1050, easing: "ease-in-out" },
    ).onfinish = () => paper.remove();
  }
  changePage("away", true);
};
find("return").onclick = () => {
  find("reminder").textContent = "Next on fix/login: " + task.value.trim();
  changePage("back", false);
  burst(find("reminder"));
};
find("rewind").onclick = () => changePage("leave", previousTime);
const board = document.querySelector(".board"),
  play = find("play"),
  statusLine = find("score");
let high = 0,
  score = 0,
  end = 0,
  timer,
  fastest = 0;
try {
  fastest = Number(localStorage.getItem("bug-time")) || 0;
  high = Number(localStorage.getItem("bug-best")) || 0;
} catch {}
const bugs = Array.from({ length: 5 }, (_, i) => {
  const b = document.createElement("button");
  b.className = "beetle";
  b.setAttribute("aria-label", "Catch bug " + (i + 1));
  b.innerHTML = `<svg viewBox="0 0 80 80" fill="none" stroke="#121223" stroke-linecap="round" stroke-width="4" aria-hidden="true"><path d="M29 25L19 6M51 25L62 6M20 37L8 28M18 46H4M21 55L9 66M60 37L72 28M62 46H76M59 55L71 66" stroke="#fff9c6"/><ellipse cx="40" cy="45" rx="26" ry="30" fill="${["#ff785a", "#ffdc42", "#b094ff", "#8aefa4", "#ff9ec3"][i]}"/><g fill="white"><circle cx="30" cy="22" r="11"/><circle cx="50" cy="22" r="11"/></g><path d="M33 22v3M47 22v3"/></svg><b>${i + 1}</b>`;
  b.onclick = () => catchBug(b);
  board.append(b);
  return b;
});
function scatter() {
  const cells = [0, 1, 2, 3, 4, 5, 6, 7, 8];
  bugs.forEach((bug, i) => {
    const pos = cells.splice(Math.floor(Math.random() * cells.length), 1)[0];
    bug.style.left = 5 + (pos % 3) * 32 + Math.random() * 7 + "%";
    bug.style.top = 3 + Math.floor(pos / 3) * 31 + Math.random() * 5 + "%";
    bug.style.animationDelay = -i * 0.35 + "s";
  });
}
function updateBest() {
  find("best").textContent = fastest
    ? "Best " + fastest.toFixed(2) + "s"
    : "Best " + high + "/5";
}
function stopRound() {
  const elapsed = Math.max(0.01, 15 - (end - performance.now()) / 1000);
  clearInterval(timer);
  end = 0;
  if (score === 5 && (!fastest || elapsed < fastest)) {
    fastest = elapsed;
    try {
      localStorage.setItem("bug-time", String(fastest));
    } catch {}
  }
  bugs.forEach((b) => (b.disabled = true));
  high = Math.max(score, high);
  updateBest();
  try {
    localStorage.setItem("bug-best", String(high));
  } catch {}
  play.textContent = "Play again ↻";
  statusLine.textContent =
    score === 5
      ? "5/5 in " + elapsed.toFixed(2) + "s · Build passed!"
      : score + "/5 · Time’s up. Give it another go!";
  if (score === 5) burst(play);
}
function catchBug(b) {
  if (!end || b.hidden) return;
  if (performance.now() >= end) return stopRound();
  burst(b);
  b.hidden = true;
  score++;
  statusLine.textContent = score + "/5 caught";
  if (score === 5) stopRound();
  else if (!reduced.matches) scatter();
}
function tick() {
  const remaining = Math.max(0, Math.ceil((end - performance.now()) / 1000));
  find("clock").textContent = remaining + "s";
  if (!remaining) stopRound();
}
play.onclick = () => {
  clearInterval(timer);
  score = 0;
  bugs.forEach((b) => {
    b.hidden = false;
    b.disabled = false;
  });
  scatter();
  statusLine.textContent = "0/5 · Click a bug or press its number.";
  end = performance.now() + 15000;
  tick();
  timer = setInterval(tick, 120);
  play.textContent = "Restart round ↻";
};
document.addEventListener("keydown", (e) => {
  if (
    !end ||
    e.repeat ||
    e.altKey ||
    e.metaKey ||
    e.ctrlKey ||
    e.target.matches("input,textarea,select")
  )
    return;
  if (/^[1-5]$/.test(e.key)) catchBug(bugs[+e.key - 1]);
});
bugs.forEach((b) => (b.disabled = true));
updateBest();
scatter();
