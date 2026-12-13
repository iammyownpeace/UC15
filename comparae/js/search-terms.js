import { normalize } from "./stores.js";

const key = "comparae.recent.v1";
export function recentTerms() {
  try {
    const terms = JSON.parse(sessionStorage.getItem(key) || "[]");
    return Array.isArray(terms)
      ? terms.filter((t) => typeof t === "string" && t.length >= 2 && t.length <= 100).slice(0, 5)
      : [];
  } catch {
    return [];
  }
}
export function saveTerms(terms) {
  try {
    if (terms.length) sessionStorage.setItem(key, JSON.stringify(terms.slice(0, 5)));
    else sessionStorage.removeItem(key);
  } catch {
    /* Search is still available without browser storage. */
  }
}
export function remember(term) {
  const q = term.trim();
  const terms = [q, ...recentTerms().filter((t) => normalize(t) !== normalize(q))].slice(0, 5);
  saveTerms(terms);
  return terms;
}

function oneEdit(a, b) {
  if (Math.abs(a.length - b.length) > 1 || a === b) return false;
  let i = 0;
  while (i < Math.min(a.length, b.length) && a[i] === b[i]) i++;
  if (a.length !== b.length)
    return a.length > b.length ? a.slice(i + 1) === b.slice(i) : b.slice(i + 1) === a.slice(i);
  return (
    a.slice(i + 1) === b.slice(i + 1) ||
    (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2))
  );
}

// Only suggest a unique correction to words. Never silently rewrite a query or model number.
export function suggestion(query, vocabulary) {
  const result = query.replace(/[\p{L}\d]+/gu, (word) => {
    const token = normalize(word);
    if (token.length < 5 || /\d/.test(token) || vocabulary.has(token)) return word;
    const options = [...vocabulary].filter((other) => oneEdit(token, other));
    return options.length === 1 ? options[0] : word;
  });
  return result !== query ? result : "";
}
