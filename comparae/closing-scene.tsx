import { createRoot } from "react-dom/client";
import { Search } from "lucide-react";
import { ClosingTiles } from "@/components/ui/closing-tiles-sphere";

const container = document.getElementById("closing-scene");
if (container) {
  createRoot(container).render(
    <ClosingTiles
      title="O que você quer comparar agora?"
      ctaLabel="Buscar um produto"
      ctaSub="Compare nas lojas"
      href="#search-query"
      avatar={<Search size="50%" color="#15151a" />}
      height="clamp(560px, 85svh, 900px)"
    />,
  );
}
