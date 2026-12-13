import { MapPin } from "lucide-react";
import { emptyAddress, type Address, useShop } from "./catalog";
import { cities, municipality } from "../js/delivery";

const sessionKey = "comparae.city.v1";
export function saveCity({ city, state }: Address) {
  try {
    if (city && state) sessionStorage.setItem(sessionKey, JSON.stringify({ city, state }));
    else sessionStorage.removeItem(sessionKey);
  } catch {
    /* Browsing still works without storage. */
  }
}
export function readCity(): Address {
  try {
    const { city, state } = JSON.parse(sessionStorage.getItem(sessionKey) || "{}");
    if (typeof city === "string" && city.trim() && city.length <= 90 && /^[A-Z]{2}$/.test(state))
      return { ...emptyAddress, city, state };
  } catch {
    /* No location until the user chooses one. */
  }
  return emptyAddress;
}
export function CityPicker({ onSave, busy }: { onSave: (a: Address) => void; busy: boolean }) {
  const { address } = useShop();
  return (
    <label className="city-picker">
      Ou escolha uma cidade com cardápio
      <select
        disabled={busy}
        value={municipality(address) || ""}
        onChange={(e) => {
          const entry = (cities as Record<string, string[]>)[e.target.value];
          if (entry) onSave({ ...emptyAddress, city: entry[0], state: entry[1] });
        }}
      >
        <option value="" disabled>
          Selecionar cidade
        </option>
        {Object.entries(cities)
          .sort(([, a], [, b]) => a[0].localeCompare(b[0], "pt-BR"))
          .map(([id, [city, state]]) => (
            <option value={id} key={id}>
              {city} · {state}
            </option>
          ))}
      </select>
    </label>
  );
}
export function DeliveryNotice({ hasOffers }: { hasOffers: boolean }) {
  const { address, changeAddress } = useShop();
  const name = address.city ? address.city + " · " + address.state : "";
  return (
    <section className="delivery-notice">
      <MapPin aria-hidden size={24} />
      <div role="status">
        <strong>{name || "Onde você quer pedir?"}</strong>
        <p>
          {!name
            ? "Escolha a cidade ou informe o CEP para ver preços das unidades locais."
            : hasOffers
              ? "Preços de referência da 99Food. Confira a entrega no seu bairro e as taxas no app."
              : "Ainda não há preço para esta seleção na sua cidade. Consulte os aplicativos de entrega abaixo."}
        </p>
      </div>
      <button className={name ? "secondary" : "primary"} onClick={changeAddress}>
        {name ? "Trocar cidade" : "Cidade ou CEP"}
      </button>
    </section>
  );
}
