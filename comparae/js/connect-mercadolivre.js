(() => {
  const form = document.querySelector("#connect-form");
  const keyInput = document.querySelector("#setup-key");
  const status = document.querySelector("#connect-status");
  const submit = form.querySelector("button[type='submit']");

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    submit.disabled = true;
    status.textContent = "Preparando a autorização…";
    const key = keyInput.value;
    keyInput.value = "";

    try {
      const response = await fetch("/api/mercadolivre/connect", {
        method: "POST",
        headers: { "x-setup-key": key, accept: "application/json" },
        credentials: "same-origin",
        redirect: "error",
        signal: AbortSignal.timeout(12000),
        cache: "no-store",
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result.authorizationUrl) {
        status.textContent =
          response.status === 401
            ? "A chave não foi aceita. Confira a configuração no servidor."
            : "A integração ainda não está pronta no servidor.";
        submit.disabled = false;
        return;
      }
      const destination = new URL(result.authorizationUrl);
      if (
        destination.origin !== "https://auth.mercadolivre.com.br" ||
        destination.pathname !== "/authorization"
      ) {
        throw Error("invalid_destination");
      }
      window.location.assign(destination.href);
    } catch {
      status.textContent = "Não foi possível iniciar a conexão nesta hospedagem.";
      submit.disabled = false;
    }
  });
})();
