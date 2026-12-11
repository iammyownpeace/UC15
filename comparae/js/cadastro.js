const form = document.querySelector("#profile-form");
const nameInput = document.querySelector("#profile-name");
const emailInput = document.querySelector("#profile-email");
const statusMessage = document.querySelector("#profile-status");
const storageKey = "comparae.profile.v1";

function showSavedProfile() {
  document.querySelector(".signup-form h1").textContent = "Seu perfil.";
  form.querySelector("button").textContent = "Salvar alterações";
  document.querySelector("#profile-continue").hidden = false;
}

try {
  const saved = JSON.parse(localStorage.getItem(storageKey));
  if (saved?.name && saved?.email) {
    nameInput.value = saved.name;
    emailInput.value = saved.email;
    showSavedProfile();
  }
} catch {
  // The form can still be filled when browser storage is unavailable.
}

nameInput.addEventListener("input", () => nameInput.setCustomValidity(""));
form.addEventListener("submit", event => {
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
    statusMessage.textContent = "Seu navegador bloqueou o armazenamento. Permita salvar dados para concluir o cadastro.";
  }
});
