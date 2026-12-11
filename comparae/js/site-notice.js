(() => {
  const notice = document.querySelector("#cookie-notice");
  const dismiss = document.querySelector("#cookie-dismiss");
  dismiss?.addEventListener("click", () => {
    if (notice) notice.hidden = true;
  });
})();
