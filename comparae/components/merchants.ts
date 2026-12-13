const groups: Record<string, [string, string]> = {
  casa: [
    "Móveis, eletrodomésticos e utensílios para cada ambiente. Confira dimensões e voltagem antes de escolher.",
    "Magalu|Casas Bahia|MadeiraMadeira|Mobly|Leroy Merlin|Camicado",
  ],
  eletronicos: [
    "Compare TVs, áudio e dispositivos pelo modelo, pelas conexões e pela capacidade.",
    "Amazon|Mercado Livre|KaBuM!|Fast Shop|AliExpress|Shopee",
  ],
  acessorios: [
    "Relógios, óculos, bolsas e acessórios para seus dispositivos. Confira tamanho, cor e compatibilidade.",
    "Shopee|Amazon|Mercado Livre|SHEIN|Vivara|Chilli Beans",
  ],
  roupas: [
    "Encontre o seu tamanho e compare a mesma peça em diferentes lojas.",
    "SHEIN|Renner|C&A|Riachuelo|Zara|Hering",
  ],
  celulares: [
    "Confira a versão, a memória e o armazenamento de cada smartphone.",
    "Mercado Livre|Amazon|Magalu|Samsung|Apple|Motorola",
  ],
  games: [
    "De consoles a controles e jogos. Veja a plataforma e a edição antes de comprar.",
    "KaBuM!|Amazon|Mercado Livre|Nuuvem|PlayStation Store|Xbox Store",
  ],
  calcados: [
    "Compare calçados pela marca e numeração. Confira a grade de tamanhos da loja.",
    "Netshoes|Nike|adidas|Centauro|Dafiti|Authentic Feet",
  ],
  beleza: [
    "Perfumes, maquiagem e cuidados pessoais. Compare o volume e a apresentação de cada produto.",
    "O Boticário|Natura|Beleza na Web|Sephora|Época Cosméticos|Eudora",
  ],
  informatica: [
    "Compare notebooks, peças e periféricos pela configuração e pelo código do fabricante.",
    "KaBuM!|Pichau|TerabyteShop|Dell|Lenovo|Amazon",
  ],
  delivery: [
    "Veja a mesma porção da mesma rede por unidade. Cardápios regionais, taxas e cupons dependem do endereço.",
    "iFood|99Food|Rappi",
  ],
  pets: [
    "Para cada espécie e fase da vida. Confira o sabor, o peso da embalagem e a quantidade.",
    "Petz|Cobasi|Petlove|Amazon|Mercado Livre",
  ],
  livros: [
    "Pesquise por título ou ISBN. Confira o idioma, o formato, a edição e o estado de conservação.",
    "Amazon|Estante Virtual|Livraria Leitura|Livraria da Travessa|Mercado Livre",
  ],
  brinquedos: [
    "Jogos, brinquedos e colecionáveis. Confira a faixa etária e as peças incluídas em cada conjunto.",
    "Ri Happy|Amazon|Mercado Livre|PBKids|Shopee|Magalu",
  ],
  bebe: [
    "Compare itens de cuidado, alimentação e passeio por tamanho e quantidade na embalagem.",
    "Amazon|Mercado Livre|Alô Bebê|Pampers|Ri Happy|Magalu",
  ],
};
export const description = (id: string) => groups[id]?.[0];
export const merchants = (id: string) => groups[id]?.[1].split("|") ?? [];
