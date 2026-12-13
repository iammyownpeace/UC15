const form = document.querySelector("#profile-form");
const nameInput = document.querySelector("#profile-name");
const emailInput = document.querySelector("#profile-email");
const statusMessage = document.querySelector("#profile-status");
const storageKey = "comparae.profile.v1";

function showSavedProfile() {
  document.querySelector(".signup-form h1").textContent = "Seu perfil";
  form.querySelector("button").textContent = "Salvar alterações";
}

try {
  const saved = JSON.parse(localStorage.getItem(storageKey));
  if (typeof saved?.name === "string" && saved.name) {
    nameInput.value = saved.name;
    emailInput.value = typeof saved.email === "string" ? saved.email : "";
    showSavedProfile();
  }
} catch {
  // The form can still be filled when browser storage is unavailable.
}

nameInput.addEventListener("input", () => nameInput.setCustomValidity(""));
const confirmDialog = document.querySelector("#confirm");
document.querySelector("#clear-data").addEventListener("click", () => {
  confirmDialog.returnValue = "";
  confirmDialog.showModal();
});
confirmDialog.addEventListener("close", () => {
  if (confirmDialog.returnValue !== "clear") return;
  try {
    for (const key of [storageKey, "comparae.favorites.v1", "comparae.compare.v1"]) {
      localStorage.removeItem(key);
    }
    sessionStorage.removeItem("comparae.recent.v1");
    form.reset();
    nameInput.setCustomValidity("");
    document.querySelector(".signup-form h1").textContent = "Crie seu perfil";
    form.querySelector("button").textContent = "Salvar perfil";
    statusMessage.textContent = "Perfil, favoritos e seleção apagados.";
  } catch {
    statusMessage.textContent = "Não foi possível limpar os dados. Confira as permissões do navegador.";
  }
});
form.addEventListener("submit", (event) => {
  event.preventDefault();
  const name = nameInput.value.trim();
  if (!name) {
    nameInput.setCustomValidity("Digite seu nome.");
    nameInput.reportValidity();
    return;
  }
  try {
    localStorage.setItem(storageKey, JSON.stringify({ name, email: emailInput.value.trim() }));
    showSavedProfile();
    statusMessage.textContent = "Perfil salvo neste navegador.";
  } catch {
    statusMessage.textContent =
      "Seu navegador bloqueou o armazenamento. Permita salvar dados para concluir o cadastro.";
  }
});
