const checkbox = document.getElementById("zeroBased");
const example = document.getElementById("example");

function reflect(zeroBased) {
  checkbox.checked = zeroBased;
  example.textContent = zeroBased ? "0" : "1";
}

chrome.storage.local.get({ zeroBased: false }, (cfg) => reflect(cfg.zeroBased));

checkbox.addEventListener("change", () => {
  const zeroBased = checkbox.checked;
  reflect(zeroBased);
  chrome.storage.local.set({ zeroBased });
});
