// The slider changes the width of the demo
const frame = document.getElementById("frame");
const slider = document.getElementById("width");
slider.min = Math.round(Math.min(90, 25600 / frame.parentElement.clientWidth)); // never below about 256px
slider.addEventListener("input", () => { frame.style.width = slider.value + "%"; });

// Copy buttons
for (const button of document.querySelectorAll("[data-copy]")) {
  const label = button.textContent;
  button.addEventListener("click", async () => {
    const code = document.getElementById(button.dataset.copy);
    try {
      await navigator.clipboard.writeText(code.textContent);
      button.textContent = "Copied";
    } catch {
      getSelection().selectAllChildren(code); // no clipboard access: select it instead
      button.textContent = "Selected";
    }
    setTimeout(() => { button.textContent = label; }, 1800);
  });
}
