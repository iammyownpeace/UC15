# Comparaê • fontes, cobertura e operação

[Vitrine pública](https://comparae-precos-br.remarkableghost8.chatgpt.site/produtos/) · [Delivery por cidade](https://comparae-precos-br.remarkableghost8.chatgpt.site/categoria/delivery/)

## O que se consegue comparar

A vitrine de 13/12/2026 tem 9.008 fichas de varejo, com 11.915 ofertas ou referências em 34 lojas. São 2.537 fichas com pelo menos duas lojas e 350 com três ou mais. A cobertura de Delivery é separada e depende da cidade.

| Categoria | Fichas em 2+ lojas | Em 3+ lojas |
| --- | ---: | ---: |
| Casa | 2 | 0 |
| Eletrônicos | 1 | 0 |
| Acessórios | 12 | 0 |
| Roupas | 135 | 26 |
| Celulares | 2 | 1 |
| Games | 1 | 0 |
| Calçados | 511 | 16 |
| Beleza | 717 | 233 |
| Informática | 1 | 0 |
| Delivery | 13 pratos por unidade | Fora da classificação |
| Pets | 1 | 0 |
| Livros | 878 | 0 |
| Brinquedos | 6 | 0 |
| Bebê | 270 | 74 |

A busca por tênis tem 511 variantes comparáveis agrupadas em 132 cartões. Para camisetas há 113 variantes comparáveis em 21 cartões. Um cartão reúne nomes normalizados para navegação. As ofertas, o GTIN e os links são da variante selecionada. Duas vitrines do mesmo grupo podem praticar preços iguais. Artwalk e Authentic Feet pertencem ao Grupo Afeet. Em Ri Happy e PBKids, o sistema evita duplicar a mesma oferta com SKU compartilhado, vendedor e preço iguais.

O modo de similares avalia tipo de produto, modelo, público, tamanho, finalidade, marca e proximidade de preço quando esses campos existem. Exclui a própria ficha e procura outras lojas. A similaridade serve para descoberta. A economia exibida considera apenas ofertas da ficha exata. Produtos com apenas uma fonte ficam acessíveis em “Todas as fichas”. Em Delivery a simulação é manual e por unidade, sem presumir que um cupom, taxa ou prazo esteja disponível.

## Critérios de seleção e uso diário

A seleção de 13/12/2026 cruza indicadores diferentes. A pesquisa de [compras recentes da YouGov](https://mercadoeconsumo.com.br/11/08/2026/noticias/shopee-lidera-compras-recentes-mas-mercado-livre-e-o-mais-recomendado/) e o [levantamento de transações da Klavi](https://timesbrasil.com.br/empresas-e-negocios/servicos-e-varejo/shopee-lidera-em-numero-de-compras-mas-mercado-livre-concentra-a-maior-parte-do-gasto-do-brasileiro/) orientam a escolha de grandes varejistas. O [levantamento setorial da Conversion](https://www.conversion.com.br/estudos-e-pesquisas/relatorio-setores-ecommerce/) e os [dados de uso de aplicativos](https://www.conversion.com.br/api/media/file/State%20of%20Channels.pdf#page=80) ajudam a identificar redes de uso frequente por categoria. O [Panorama CBL/Nielsen](https://www.cbl.org.br/wp-content/uploads/2026/03/Panorama_Consumo_BR_2025-1.pdf#page=35), o [Mapa do Varejo infantil](https://mapadovarejo.com.br/redes/bebes-e-brinquedos) e a [ABF](https://abf.com.br/wp-content/uploads/2026/03/Desempenho_do_Franchising_Brasileiro_4Tri_2025.pdf#page=27) complementam livros, brinquedos e acessórios.

Os dados públicos não permitem ordenar todas as lojas por compradores diários de cada município. A regra é uma lista de redes por categoria em `js/retail.js`. Ela se aplica às ofertas do catálogo e aos canais de busca. Os marketplaces podem ter lojistas terceiros, indicados na ficha quando o nome é fornecido pela plataforma. Redes como Webcontinental, Bemol e CASA&VIDEO saíram das ofertas exibidas inclusive quando identificadas como vendedoras em outro site. O histórico de pesquisa segue em disco. O catálogo de referência do mouse Logitech M90 associa o [modelo 910-004053 ao código de barras](https://fichastecnicas.pchmayoreo.com/097855102355-L.pdf#page=2) e à [oferta KaBuM!](https://www.kabum.com.br/produto/49461/mouse-com-fio-usb-logitech-m90-com-design-ambidestro-e-facilidade-plug-and-play-910-004053).

## Delivery e localização

A [pesquisa da Kantar](https://www.kantar.com/brazil/Inspiration/Consumo/2025/guerra-do-delivery-brasil) contextualiza os serviços. A base inclui 95 preços de referência de 13 pratos em 28 unidades de McDonald’s, Burger King e Subway em 13 municípios. As unidades variam por cidade. As páginas da 99Food estão em cada oferta de `components/products.json`, com código do município e data do cardápio. iFood e Rappi são atalhos de consulta externa. As taxas, os cupons, os horários, a área de entrega e o preço de checkout precisam ser confirmados no app.

O segmento da cidade no endereço da 99Food pode abranger uma região metropolitana. A [unidade Francisco Morato](https://www.mcdonalds.com.br/restaurantes/francisco-morato/francisco-morato-frm-frm) fica fora da capital. A [D’avó](https://www.mcdonalds.com.br/restaurantes/sao-paulo/hipermercado-davo-avo-avo) e a [Capão Redondo](https://www.mcdonalds.com.br/restaurantes/sao-paulo/capao-redondo-drive-crd-crd) ficam na capital. Conferimos também a [lista de lojas Burger King](https://bk-latam-prod.s3.amazonaws.com/sites/burgerking.com.br/files/documents/Lojas%20Participantes%20V5%20-%20Delivery.pdf#page=8) e a [relação de municípios do McDonald’s](https://cupons.mcdonalds.com.br/mcdiafeliz-restaurantes-participantes-adesao-fisico).

O visitante escolhe uma cidade, informa o CEP ao ViaCEP ou autoriza o GPS. `js/delivery.js` verifica o ponto com as [malhas municipais do IBGE](https://servicodados.ibge.gov.br/api/v3/malhas/municipios/3550308?formato=application/vnd.geo+json&qualidade=maxima), guardadas em `assets/municipios.json` por código IBGE. Para ampliar a cobertura, acrescente o código e a malha do município, confira o endereço de cada unidade e inclua a oferta com cityId e menuDate. O site guarda cidade e UF na sessão da aba. Para trocar ou apagar essa preferência, use o marcador de localização. O CEP e as coordenadas ficam apenas na memória da página. A posição pode ser imprecisa junto às divisas.

## Imagens e navegação

As fotos de categoria são locais, com origem nas fichas indicadas por `js/showcases.js`. Os arquivos novos em `assets/categorias` vêm das fotos de produtos de ASICS, Chilli Beans, Drogarias Pacheco, Livrarias Curitiba e Ri Happy. As fotos têm profundidade em CSS, com transições de perspectiva em `components/room.tsx` e `components/room.css`. O gesto de arrastar troca o produto exibido. A página inicial e as fichas não repetem a seção Casa. A aba Delivery prioriza a seleção do município.

## Cobertura técnica

A [API de busca VTEX](https://developers.vtex.com/docs/api-reference/search-api) permitiu consultar os 25 catálogos ativos abaixo. Cada configuração cria um adaptador independente com domínio, origem das imagens e categorias. A fonte de uma ficha específica pode ser apenas uma referência. A [simulação de entrega](https://developers.vtex.com/docs/api-reference/checkout-api) é opcional, por CEP e SKU. O servidor aceita apenas respostas da mesma loja, variante e vendedor, com uma unidade e preço compatível. Retirada em loja não equivale a frete grátis.

| Área atendida | Fontes consultáveis, conforme a categoria |
| --- | --- |
| Eletro, informática, celular, games e casa | Americanas, Motorola, Brastemp, Consul e Electrolux |
| Roupas, acessórios e calçados | C&A, Hering, Chilli Beans, Authentic Feet, Artwalk, ASICS, Olympikus, Mizuno, Fila e New Balance |
| Livros | Livrarias Curitiba e Martins Fontes Paulista |
| Brinquedos, bebê e pets | Ri Happy, PBKids, Alô Bebê e Cobasi |
| Beleza e cuidados | Época Cosméticos, Drogaria São Paulo, Drogarias Pacheco e Pague Menos |

As outras nove lojas com referências datadas são Amazon, KaBuM!, Carrefour, Fast Shop, adidas, Shopee, LG, O Boticário e Magalu.

As consultas públicas verificam disponibilidade técnica. Elas não comprovam licença comercial para fotos, textos, marcas ou preços. Não há credenciais de parceiro ativas. A interface usa nomes e iniciais no lugar de logotipos sem licença confirmada. Não houve tentativa de contornar bloqueios. Uma loja sem resposta, com limite de acesso ou sem feed autorizado fica sem cotação nova. Os preços da coleta indicam a data de registro. Não há dados de demonstração expostos.

## Candidatas originais e fontes consultadas

Há evidência de operação ou presença de marca no Brasil para as 57 candidatas únicas. A seleção original para cada categoria está em `components/merchants.ts`. A lista operacional está em `js/selection.js`. Presença comercial não garante um programa de comparação ativo. A relação abaixo reúne também canais de afiliados, APIs de vendedores e sites com acesso apenas para o consumidor. “Referência” significa que há um valor datado na base original. “VTEX” identifica integração técnica testada.

| Candidata | Canal, situação ou limite |
| --- | --- |
| [Magalu](https://www.magazineluiza.com.br/cama-mesa-e-banho/l/cm/) | Referência e [API de gestão de portfólio](https://developers.magalu.com/docs/apis/products/overview/index.html) |
| [Casas Bahia](https://www.grupocasasbahia.com.br/nossas-marcas/) | [B2B por contrato](https://developers.grupocasasbahia.com.br/b2b/docs/visao-geral) |
| [MadeiraMadeira](https://www.madeiramadeira.com.br/moveis) | [Programa de criadores](https://www.madeiramadeira.com.br/landing/torne-se-afiliado) |
| [Mobly](https://www.mobly.com.br/moveis) | [Awin, conferir elegibilidade](https://ui.awin.com/merchant-profile-terms/17777) |
| [Leroy Merlin](https://www.leroymerlin.com.br/ofertas-decoracao) | [Afiliados profissionais](https://www.leroymerlin.com.br/afiliados) |
| [Camicado](https://www.camicado.com.br/camilovers) | [Camilovers e Awin](https://ui.awin.com/merchant-profile/70754) |
| [Amazon Brasil](https://www.amazon.com.br/) | Referência. [Creators API](https://affiliate-program.amazon.com/creatorsapi/docs/en-us/concepts/common-request-headers-and-parameters) e [regras de uso para histórico e alertas](https://associados.amazon.com.br/help/operating/policies). Aprovação específica pendente |
| [Mercado Livre](https://www.mercadolivre.com.br/) | Adaptador disponível em Pages Functions. [OAuth e permissão de consulta](https://developers.mercadolivre.com.br/pt_br/itens-e-buscas) pendentes |
| [KaBuM!](https://www.kabum.com.br/hotsite/afiliados/) | Referência e [Awin](https://ui.awin.com/merchant-profile/17729) |
| [Fast Shop](https://site.fastshop.com.br/audio) | Referência e [Awin](https://ui.awin.com/merchant-profile/17590) |
| [AliExpress](https://pt.aliexpress.com/) | [API de afiliados](https://developer.alibaba.com/docs/api.htm?apiId=45803). Exige credenciais, validação de variante, tributos e frete |
| [Shopee](https://shopee.com.br/search?keyword=acessorios) | Referência e [programa de afiliados](https://help.shopee.com.br/portal/10/article/124092-Como-se-inscrever-no-Programa-de-Afiliados-da-Shopee) |
| [SHEIN](https://br.shein.com/) | [Afiliados](https://br.shein.com/affiliate-a-427.html) |
| [Vivara](https://secure.vivara.com.br/) | Excluída do importador pelas [restrições de divulgação de preços](https://ui.awin.com/merchant-profile/17662) |
| [Chilli Beans](https://loja.chillibeans.com.br/oculos-feminino) | VTEX |
| [Renner](https://www.lojasrenner.com.br/favoritos-renner) | [Favoritos Renner e Awin](https://ui.awin.com/merchant-profile/70694) |
| [C&A](https://www.cea.com.br/) | VTEX. Sem GTIN, o SKU fica separado. [Awin](https://ui.awin.com/merchant-profile/17648) |
| [Riachuelo](https://www.riachuelo.com.br/afiliados) | [Awin](https://ui.awin.com/advertiser-terms/86589?setLocale=pt_BR) |
| [Zara](https://www.zara.com/br/) | Sem feed brasileiro confirmado |
| [Hering](https://www.hering.com.br/ofertas-do-dia) | VTEX e [Awin](https://ui.awin.com/merchant-profile/127543) |
| [Samsung](https://www.samsung.com/br/smartphones/all-smartphones/) | [Awin](https://ui.awin.com/merchant-profile/25539) |
| [Apple](https://www.apple.com/br/shop/buy-iphone) | Sem feed brasileiro de hardware confirmado |
| [Motorola](https://www.motorola.com.br/ofertas) | VTEX e [Awin](https://ui.awin.com/merchant-profile/24534) |
| [Nuuvem](https://www.nuuvem.com/br-pt/) | [Co-op](https://www.nuuvem.com/lp/pt/nuuvem-coop/) |
| [PlayStation Store](https://www.playstation.com/pt-br/about-playstation-store/) | Sem feed brasileiro autorizado confirmado |
| [Xbox Store](https://www.xbox.com/pt-BR/microsoft-store) | Mesma limitação. Conferir edição, região e licença |
| [Netshoes](https://www.netshoes.com.br/busca/lojas-de-calcados) | [Programa de parceria](https://www.netshoes.com.br/sub/afiliados) |
| [Nike](https://www.nike.com.br/) | [Awin](https://ui.awin.com/merchant-profile/17652) |
| [adidas](https://www.adidas.com.br/calcados) | Referência. [Awin contempla comparação de preços](https://ui.awin.com/merchant-profile/79926) mediante aprovação |
| [Centauro](https://www.centauro.com.br/nav/categorias/calcados) | [Awin](https://ui.awin.com/merchant-profile/17806). Conferir elegibilidade |
| [Dafiti](https://www.dafiti.com.br/) | [Awin](https://ui.awin.com/merchant-profile/17697) |
| [Authentic Feet](https://www.authenticfeet.com.br/tenis/masculino/adidas/) | VTEX e [Awin](https://ui.awin.com/merchant-profile/28775) |
| [O Boticário](https://www.boticario.com.br/) | Referência. [Vitrine com adesão](https://www.boticario.com.br/minhavitrineboti-regulamento) |
| [Natura](https://www.natura.com.br/) | [Natura ON](https://www.natura.com.br/naturaon) |
| [Beleza na Web](https://www.belezanaweb.com.br/) | [Minha BLZ](https://www.belezanaweb.com.br/minhablz-pro), inscrições suspensas na consulta |
| [Sephora](https://www.sephora.com.br/) | [Programa Rakuten](https://prod.sfcc.sephora.com.br/regulamento-afiliados-sephora-rakuten.html) sujeito a aprovação |
| [Época Cosméticos](https://www.epocacosmeticos.com.br/) | VTEX |
| [Eudora](https://www.eudora.com.br/) | [Revenda](https://cadastro.eudora.com.br/) |
| [Pichau](https://www.pichau.com.br/quem-somos) | [Creator Network](https://afiliados.pichau.com.br/) |
| [TerabyteShop](https://landing.terabyteshop.com.br/parceiros/) | [Programa de parceiros](https://www.terabyteshop.com.br/site/regras-programa-de-parceiros) |
| [Dell](https://www.dell.com/pt-br/shop/scc/scr/laptop) | [Parcerias comerciais](https://www.dell.com/pt-br/shop/member/lp/dell-business-partnerships-program) |
| [Lenovo](https://www.lenovo.com/br/pt/) | [Afiliados](https://www.lenovo.com/br/pt/programa-de-afiliados/) |
| [iFood](https://www.ifood.com.br/) | [Acesso autorizado por estabelecimento](https://developer.ifood.com.br/pt-BR/) |
| [Rappi](https://www.rappi.com.br/) | [Gestão do catálogo de parceiros](https://dev-portal.rappi.com/pt/api-reference/content/) |
| [99Food](https://99app.com/99food/restaurantes/) | Referências de unidades. [API para parceiros](https://developer-food.99app.com/) |
| [aiqfome](https://aiqfome.com/) | [API de integração](https://developer.aiqfome.com/docs/api/versions) |
| [Zé Delivery](https://www.ze.delivery/) | [API de vendedores](https://seller-public-api.ze.delivery/docs) |
| [Petz](https://www.petz.com.br/) | [Vitrine e cupons](https://static-file.petz.com.br/parceiropetz/termos-condicoes.pdf) |
| [Cobasi](https://www.cobasi.com.br/) | VTEX e [Minha Loja](https://www.cobasi.com.br/institucional/crie-sua-loja) |
| [Petlove](https://www.petlove.com.br/) | [Afiliados e cupons selecionados](https://www.petlove.com.br/dicas/como-participar-do-programa-de-afiliados-da-petlove) |
| [Estante Virtual](https://www.estantevirtual.com.br/home) | [Marketplace de sebos](https://www.estantevirtual.com.br/contrato-de-compra-e-venda). Conferir conservação e edição |
| [Livraria Leitura](https://leitura.com.br/) | [Links de afiliados](https://leitura.com.br/afiliados) |
| [Livraria da Travessa](https://www.travessa.com.br/) | [Parceiros literários](https://www.travessa.com.br/wpgParceiroLiterarios.aspx) |
| [Ri Happy](https://www.rihappy.com.br/baby/passeio-do-bebe) | VTEX |
| [PBKids](https://www.pbkids.com.br/) | VTEX |
| [Alô Bebê](https://www.alobebe.com.br/) | VTEX |
| [Pampers](https://www.pampers.com.br/produto/pampers-fraldas-para-os-primeiros-dias) | Fabricante com direcionamento a lojistas |

## Como executar

Na pasta `UC15-main/comparae`, com Node.js 22.12 ou superior, execute os comandos abaixo. Na primeira instalação rode `npm ci` antes deles. As dependências já estavam instaladas no ambiente testado.

```powershell
npm.cmd test
npm.cmd run dev
```

Abra [a instalação local](http://127.0.0.1:8789/). O servidor usa PGlite no perfil local. Para testar sem persistência, defina `$env:COMPARAE_DATA='memory://'` antes de iniciar. O ambiente desta sessão usa uma instalação temporária de Node. Se ela ainda estiver disponível e o executável estiver fora do PATH, use `$env:Path="$env:TEMP\task-node-v22.24.0;$env:Path"` na sessão PowerShell. O modo arquivo dispensa o servidor para ler o catálogo, mas não permite consultar preços, conta, frete ou histórico. O teste de rede `npm.cmd run test:live` faz chamadas reais aos lojistas.

## Catálogo, coleta e validade

- Os produtos curados são lidos de `components/products.json` e `components/catalog-extra.json`. O build valida destinos e gera o arquivo compacto de leitura no navegador. Os 14 ambientes 3D e a navegação foram preservados.
- A rotina `node lib/partners.mjs` atualiza uma seleção inicial no catálogo existente. Para ampliar a cobertura, use `node lib/discover.mjs`, depois `node lib/discover.mjs --codes` e `node lib/discover.mjs --sizes`. O primeiro passo busca famílias de produtos por loja. Os outros consultam lotes de códigos para procurar o mesmo produto em outras lojas. A opção `--apparel` restringe a busca adicional às peças da Americanas. A variável `ONLY` separa lojas por barra vertical na busca por termo. A coleta com `SHIRT_MATCH=1` e `--codes` procura camisetas específicas. Revise os contratos, os erros e os limites de cada fonte. As coletas de suporte ficam em `.catalog-cache/`, fora da publicação. Verifique a data dos arquivos, pois se preservam registros anteriores de fontes sem resposta.
- Execute `node lib/curate.mjs` para ver o efeito antes de gravar e `node lib/curate.mjs --write` para consolidar. Confira também os vínculos de SKU e a mesma variante da oferta. Em seguida, teste e reconstrua o site. Esses comandos não são necessários para abrir o catálogo já entregue.
- As consultas públicas `POST /api/search` usam cache de dois minutos. A busca por código suporta ISBN-10 válido, ISBN-13 e GTIN. Sem código, a equivalência requer identificação forte de marca, modelo e código de fabricante com título normalizado idêntico. Variantes conflitantes podem separar anúncios mesmo com o mesmo GTIN. As fichas adicionais sem GTIN permanecem isoladas por SKU.
- `POST /api/item` aceita de um a quatro IDs do próprio catálogo, nunca um endereço arbitrário da loja. Havendo CEP, aceita uma só ficha. A simulação de frete é solicitada pelo visitante, sem guardar o CEP no histórico. Uma falha de frete mantém o custo desconhecido. O prazo é o informado pela loja. A nota é mostrada apenas quando a fonte traz média válida de até cinco estrelas.
- Nas fichas compatíveis, preço e estoque são conferidos quando a pessoa visita a página e reconsultados durante a visita, com cache de 15 minutos. A seleção em destaque consulta até quatro fichas. A rotina anterior de 15 ofertas fixas permanece. Os 17.688 itens não são reconsultados simultaneamente. O preço de lista vem da loja. O preço anterior provém de leitura registrada. O gráfico aparece a partir da segunda leitura. Na hospedagem, alertas extras são avaliados em grupos rotativos de até três na consulta da conta e ao criar a meta. No servidor local uma leitura do produto pode disparar o alerta. Sem monitoramento em segundo plano garantido para todo o catálogo.
- O histórico local usa PostgreSQL incorporado. O ambiente público usa D1 e login opcional da hospedagem. O teste de visitante e os testes locais de autenticação passaram. Uma sessão pessoal autenticada no site público não foi usada.

## APIs restritas e monetização

1. **Fontes públicas VTEX.** Os adaptadores utilizados dispensaram chaves nas rotas públicas que responderam. As consultas são limitadas, usam tempo máximo e tratam indisponibilidade. Não configure cookies pessoais. A ausência de autorização ou um bloqueio impede a consulta ao provedor. O logotipo oficial e imagens adicionais requerem permissão.
2. **Mercado Livre.** O adaptador existente em Pages Functions precisa das variáveis `MELI_APP_ID`, `MELI_CLIENT_SECRET`, `MELI_REDIRECT_URI` e `MELI_SETUP_KEY`, do namespace KV `MELI_TOKENS` e da autorização OAuth. Confira o fluxo administrativo no README. O Worker desta publicação não disponibiliza o painel OAuth nem recebe esse namespace. Para ativar a integração, configure o ambiente compatível e confirme o escopo da busca. O modo de demonstração com token inventado não existe.
3. **Feed Awin.** Verifique os [programas liberados](https://help.awin.com/developers/docs/product-feed-publisher-guide-intro) para comparação. O importador usa a [API de feeds JSONL](https://help.awin.com/apidocs/retail-publisher-productapidocumentation-1). No ambiente privado de importação, defina `AWIN_PUBLISHER`, `AWIN_TOKEN`, `AWIN_APPROVED` com IDs aprovados separados por vírgula e `AWIN_LOCALE` conforme o feed. O arquivo `.env.example` só descreve os nomes. Defina as variáveis no processo ou use `node --env-file=.env lib/awin.mjs` com arquivo privado. Execute uma única importação, usando esse comando ou `npm run partners:sync` se as variáveis já estiverem carregadas. Evite execuções simultâneas. O importador respeita intervalos de chamadas, exige produto novo em estoque, GTIN, moeda BRL e destino permitido. Ele interrompe o download em erro, preserva o arquivo anterior em falhas e limita o conjunto a 2.000 entradas. O projeto começa com `functions/_shared/approved.json` vazio. Revise os links fornecidos e as permissões antes de incluir o feed no build. Os dados são descartados da busca após 24 horas ou antes se a promoção vencer. Uma configuração de feed não cria automaticamente um link rastreável ou um contrato de afiliado.
4. **Cliques e conversões.** Os resultados de parceiros podem indicar afiliação e patrocínio. O identificador do anunciante deve corresponder a uma entrada habilitada. O endpoint `POST /api/comercial` fica inativo sem feed. Os cliques são contados por anunciante e dia, sem identificar o visitante na tabela. Defina `PARTNER_SECRET` com pelo menos 32 caracteres aleatórios no servidor e em um integrador privado autorizado. Na hospedagem, use a configuração de segredos. Nunca coloque esse valor em arquivos de cliente. O integrador deve validar o relatório original do parceiro, converter registros confirmados para o formato interno e assinar os bytes exatos do JSON com HMAC-SHA256. O cabeçalho `x-partner-signature` contém o resultado hexadecimal em minúsculas. Os campos são `action` igual a `conversion`, `at` em milissegundos Unix, `advertiser` com ID do programa, `transaction` opaca e `commission` em centavos. Aceita-se diferença de até cinco minutos. A transação não é contada novamente se repetida no mesmo programa. A ação assinada `report` com `at` retorna totais. As comissões não entram na classificação. Não há conversões nem anúncios fictícios.
5. **Demais redes.** A pesquisa encontrou canais potenciais, sem vincular a conta do titular. As integrações nativas de Amazon, Shopee, Magalu, AliExpress, plataformas de delivery e demais programas restritos ainda requerem aprovação, credenciais e desenvolvimento específico. Acesso a um painel de vendedor não equivale a uma busca geral para consumidores.

## Versão entregue e próximos passos

O endereço público é https://comparae-precos-br.remarkableghost8.chatgpt.site. Na verificação de 13/12/2026 a consulta pública do [ASICS 41](https://comparae-precos-br.remarkableghost8.chatgpt.site/produto/gtin-04571633236037/) e da [camiseta New Balance G](https://comparae-precos-br.remarkableghost8.chatgpt.site/produto/gtin-07909946192578/) retornou três ofertas por ficha. Os seis destinos comerciais responderam HTTP 200. O teste de CEP de São Paulo obteve dois fretes para outro SKU. A busca ao vivo teve indisponibilidade parcial da Ri Happy em duas consultas. Essas verificações são amostras.

Para futuras versões públicas, teste o catálogo, configure `SITE_URL` com a origem acima, rode `npm run build`, `node lib/stage-site.mjs` e `node build.mjs` em `site-public` para o último comando. Use o fluxo de atualização do Sites com o mesmo projeto e as migrações versionadas. Confirme as permissões comerciais de cada loja, publique os dados do responsável e o contato de privacidade e valide uma conta hospedada real antes de habilitar monetização ou campanhas.

## Arquivos principais desta entrega

- Foram criados `js/selection.js`, `components/merchants.ts`, `components/market.tsx`, `components/market.css`, `components/alternatives.tsx` e `components/alternatives.css` para as vitrines e os similares.
- Foram criados `lib/partners.mjs`, `lib/discover.mjs`, `lib/curate.mjs`, `lib/awin.mjs`, `functions/_shared/item.js`, `functions/_shared/partners.js`, `functions/_shared/approved.json`, `migrations/002_commercial.sql`, `site-public/drizzle/0002_commercial.sql`, `tests/market.test.mjs` e `tests/selection.test.mjs`.
- Foram alterados `storefront.tsx`, `components/catalog.ts`, `components/catalog-extra.json`, `components/products.tsx`, `components/use-prices.ts`, `components/price-list.tsx`, `components/store-listings.tsx`, `components/live-offers.tsx`, `components/history.tsx`, `components/account.tsx`, `components/tools.tsx` e `js/stores.js`.
- Também mudaram `functions/_shared/vtex.js`, `functions/_shared/identity.js`, `functions/_shared/providers.js`, `functions/_shared/catalog-links.js`, `functions/api/search.js`, `serve.mjs`, `lib/database.mjs`, `lib/platform.mjs`, `lib/expand.mjs`, `lib/stage-site.mjs`, `site-public/worker.js`, `build.mjs`, `package.json`, `.env.example`, `.gitignore`, `_headers`, `privacidade.html`, `README.md` e `ROADMAP.md`. O build atualizou bundles, páginas geradas em `dist` e a seleção de arquivos de implantação.
