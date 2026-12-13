# Comparaê

O Comparaê pesquisa preços e permite comparar produtos e lanches. O usuário conclui a compra na loja ou no aplicativo escolhido.

## Site público

[Comparaê](https://comparae-precos-br.remarkableghost8.chatgpt.site) · [Catálogo](https://comparae-precos-br.remarkableghost8.chatgpt.site/produtos/) · [Planos](https://comparae-precos-br.remarkableghost8.chatgpt.site/planos/)

A vitrine de 13/12/2026 tem 9.008 fichas de varejo, com 11.915 ofertas ou referências em 34 lojas. São 2.537 fichas com pelo menos duas lojas e 350 com três ou mais. A cobertura de Delivery é separada e depende da cidade. [Cobertura, pesquisa de lojas e instruções de integração](LOJAS.md). A lista de interesse no Pro é reversível e não gera cobrança.

O acesso público usa um Worker com banco D1 próprio e login opcional da hospedagem. No ambiente local, o servidor usa PostgreSQL incorporado (PGlite), com dados na pasta .comparae/pg no perfil local ou no diretório escolhido em COMPARAE_DATA. Os dados pessoais desses ambientes ficam separados. No site, as metas de preço são avaliadas quando a conta é consultada. O histórico é construído a partir de leituras reais de ofertas configuradas.

### Atualizar o catálogo

Os arquivos components/expanded.json e components/sections.json são as últimas coletas. Para uma nova coleta, execute node lib/expand.mjs e node lib/sections.mjs, respeitando limites das fontes. Confira as falhas e compare os volumes antes de substituir o resultado anterior. A preparação de base com node lib/prepare-catalog.mjs recria components/catalog-extra.json e substitui o catálogo expandido. Para atualizar o catálogo já existente, use o fluxo incremental de LOJAS.md. Depois rode npm test e npm run build. A busca por código usa o GTIN validado. Itens sem GTIN aceitos por SKU continuam separados por loja.

Para preparar uma nova versão pública, defina SITE_URL com a origem acima no build. Execute node lib/stage-site.mjs na raiz, depois node build.mjs dentro de site-public. A pasta site-public é o checkout de publicação do Sites. Preserve .openai/hosting.json e as migrações. O empacotamento seleciona apenas os arquivos públicos e os módulos necessários para consulta. A publicação é uma etapa separada do build.

## Executar no computador

Com Node.js 22, abra o terminal em `UC15-main/comparae` e execute

```sh
npm ci
npm run build
npm start
```

Abra [o comparador](http://127.0.0.1:8789). A página pode ser aberta pelo arquivo `index.html` com os recursos já gerados. Nesse caso, as pesquisas usam o catálogo local e links de lojas. A consulta a ofertas atuais requer o servidor.

O comando `npm run dev` compila e inicia o servidor. Sempre use um terminal com Node.js 22.12 ou mais recente. Rode `npm test` para validar as regras sem acessar a rede. O comando separado `npm run test:live` faz chamadas reais às lojas e pode falhar por indisponibilidade externa. Consulte o [roteiro e a auditoria](ROADMAP.md).

## Navegação e manutenção

- A entrada React em `storefront.tsx` controla a navegação, o CEP, os favoritos e a seleção de até quatro produtos. A versão servida oferece endereços como `/produto/iphone-16/`, `/categoria/casa/`, `/comparar/` e `/produtos/`. Os links antigos com `#` continuam funcionando. Busca e favoritos ficam fora do mapa público.
- Cada uma das 14 categorias usa foto de produto em js/showcases.js. Galerias em perspectiva permitem navegar entre os produtos de varejo por arrasto, botões ou teclado. A home não repete a galeria Casa após os cards.
- O catálogo em `components/products.json` reúne fotos, fontes e preços em reais. Registre a data da consulta e use o campo opcional `condition` para destacar condições de pagamento ou de venda nos cards. Uma lista vazia de ofertas indica um produto sem cotação salva. O comando de build também gera `catalogo.html` para acesso sem JavaScript.
- A vitrine, os cards, os favoritos e a comparação recebem o mesmo catálogo de `components/use-prices.ts`. A diferença é calculada em centavos entre o maior e o menor preço, antes de frete e taxas. O filtro de dois ou mais preços inclui empates. Os resultados de busca livre aparecem separados e são agrupados por código de barras.
- O título em `components/home.tsx` usa o [TextPressure](components/ui/text-pressure.jsx) do React Bits em “Pague menos.”. A fonte [Roboto Flex](https://fontsource.org/fonts/roboto-flex) é local e usa os eixos de peso, largura e inclinação. `roboto-flex-home.woff2` contém apenas os caracteres desse título. Se o texto mudar, gere um novo subconjunto da fonte original ou use a versão completa no CSS e no build. A [licença OFL](assets/roboto-flex-LICENSE.txt) acompanha a fonte. A animação respeita a preferência por movimento reduzido.
- A galeria usa `components/ui/closing-tiles-sphere.tsx`. A tipografia DM Sans e as imagens ficam no próprio projeto. A arte do perfil e do compartilhamento é ilustrativa e foi gerada com a ferramenta integrada de imagens. Veja o [prompt da arte](VITRINE.md).
- O servidor local e a função do Cloudflare usam `functions/api/search.js`. A busca automática é feita ao abrir uma ficha ou confirmar um termo. As lojas são consultadas em paralelo e os resultados são agrupados apenas por código de barras válido. Em caso de falha, as referências datadas e os links externos continuam disponíveis.
- No Delivery, a cidade e o estado vêm da lista de municípios, do CEP informado ou da comparação do GPS com as malhas do IBGE no navegador. A seleção dura a sessão da aba. Cada unidade usa um código IBGE em components/products.json. Testes da seleção e das coordenadas em tests/region.test.mjs.
- As sugestões e as correções de digitação são locais. Até cinco buscas ficam no armazenamento da aba. É possível apagá-las com o campo vazio. O perfil legado só vale para o navegador. Na conta autenticada, o histórico inclui até dez buscas e pode ser apagado pelo usuário. O CEP e as coordenadas não são persistidos.

## Preços nos cards

Com o servidor em execução, a página consulta `GET /api/prices` ao abrir e a cada 15 minutos enquanto estiver visível. O servidor reutiliza o resultado por até 15 minutos por instância. As consultas feitas pelo servidor não enviam o CEP nem os dados do visitante. O horário exibido usa o fuso de Brasília.

- `url` abre o produto ou a unidade da loja. O build valida domínios em `functions/_shared/catalog-links.js`. O campo opcional `sourceUrl` identifica a fonte de uma cotação indireta na ficha.
- Para catálogos VTEX, informe o `skuId` no link e os campos `seller` e `ean` do item. A consulta confere o caminho do produto, a variação, o código cadastrado, o vendedor e o estoque.
- O site mantém os campos de identificação das referências anteriores. A atualização automática usa apenas a API de catálogo. Valores de lista informados por lojas não são histórico de preços.
- Sem identificador de consulta, o card usa o valor e a data do catálogo base ou do arquivo adicional. O mesmo vale quando a loja bloqueia a leitura ou não responde. A indicação “Ref.” identifica esses preços. A confirmação de falta de estoque retira o preço da comparação. A versão sem servidor mostra apenas referências.
- Em 13/12/2026, o ciclo periódico da base fixa cobre sete ofertas. A verificação sob demanda das demais fichas compatíveis é separada. As referências de cardápio têm datas próprias.

## Pesquisa e comparação

Use um nome ou um EAN/GTIN no campo de busca. Em fichas com um código válido e único, alterne entre o código e o nome. A rota `POST /api/search` espera JSON como `{"q":"CeraVe","category":"pharmacy"}`. O campo `cep` opcional deve ter oito dígitos. Os filtros de marca, loja, categoria e preços usam o conjunto recebido, limitado a 120 ofertas por busca. O preço é expresso em reais. Um total desconhecido fica depois de totais calculados na ordenação por frete.

Os adaptadores são registrados em `functions/_shared/providers.js`. Cada um informa nome, categorias opcionais e uma função assíncrona `search({ query, cep, signal })`. Somente provedores marcados com `personalized` recebem CEP. Esses provedores ficam fora do cache compartilhado. Dados de um novo provedor devem ser validados antes de entrar em `compareOffers`. Inclua um ID único por origem, SKU e vendedor, título, loja, URL HTTPS validada e preço em BRL. Para uma nova loja VTEX, confira a permissão da loja, o host do catálogo, o host das imagens em `_headers` e os testes de identidade.

A busca mantém em memória até 120 respostas públicas por instância por dois minutos. O limite é de 36 consultas simultâneas por instância. A espera por provedor é de 6,4 segundos. Respostas 429 da VTEX suspendem consultas novas à loja por pelo menos um minuto. Falhas temporárias não geram valores de exemplo. O horário da consulta de cada loja é preservado.

## Publicação e proteção

O build gera os arquivos públicos em `dist/` com base em uma lista explícita. As funções ficam separadas em `functions/`. A política em `_headers` também é aplicada pelo servidor local. O limite de busca de 30 chamadas por minuto vale por IP e por instância. A proteção global depende da configuração da hospedagem.

O arquivo `.env.example` lista variáveis públicas de build. Exporte as variáveis no terminal ou configure-as no ambiente de build. O script não lê o arquivo automaticamente. Credenciais de APIs ficam somente nas configurações privadas de Functions. O servidor Node local não injeta credenciais. Para testar OAuth use o fluxo de Wrangler abaixo.

Continuam pendentes o contato de privacidade e a identificação do responsável. Revise as autorizações de uso de dados e imagens com cada fornecedor. O servidor local lê os arquivos gerados em `dist/`. Repita o build depois de editar o projeto e reinicie o servidor se alterar os cabeçalhos ou as funções.

### Domínio, busca e estatísticas

O build usa `lib/publish.mjs` para criar uma página HTML por categoria e produto, com título, descrição, imagem de compartilhamento e endereço canônico. Ele gera também `robots.txt`, `sitemap.xml` e `llms.txt`. Para adicionar uma categoria, mantenha os nomes de `js/pages.js` em sincronia com `components/catalog.ts`.

Defina as variáveis de ambiente do build na hospedagem e gere novamente a pasta `dist/`.

| Variável | Uso |
| --- | --- |
| `SITE_URL` | Origem HTTPS do domínio oficial, sem caminho. Na ausência dela o build tenta `CF_PAGES_URL` e, por último, o servidor local. Confira os endereços de `sitemap.xml` antes de publicar. |
| `GOOGLE_SITE_VERIFICATION` | Valor de `content` da metatag para [verificar a propriedade](https://support.google.com/webmasters/answer/9008080?hl=pt-BR) por prefixo de URL. Após a publicação, confirme no Search Console e envie `sitemap.xml`. |
| `GA4_ID` | Identificador público de medição iniciado por `G-`. O Analytics só carrega na origem HTTPS configurada e depois da autorização no rodapé. Para evitar visualizações duplicadas, desative a medição automática baseada no histórico no fluxo do GA4. |

O projeto não envia dados ao Analytics sem essa configuração. A compra e a vinculação de domínio dependem do titular. O [Perfil da Empresa no Google](https://support.google.com/business/answer/13763036?hl=pt-BR) exclui negócios exclusivamente on-line. Só avalie esse cadastro se houver atendimento presencial elegível.

## Ativar anúncios ao vivo

As funções ficam em `functions/` e rodam no Cloudflare Pages. Para ativá-las:

1. Crie um projeto Cloudflare Pages ligado ao repositório e configure a pasta `comparae` como raiz, com o comando `npm run build` e diretório de saída `dist`. A publicação pelo botão de upload do painel não suporta Pages Functions; use integração Git ou Wrangler. Veja o [guia de Pages Functions](https://developers.cloudflare.com/pages/functions/get-started/).
2. Crie uma aplicação com acesso de leitura no [Mercado Livre Developers](https://developers.mercadolivre.com.br/pt_br) e cadastre a URL de retorno exata `https://SEU-DOMINIO/api/mercadolivre/callback`.
3. Crie um namespace KV e vincule-o ao Pages Function com o nome `MELI_TOKENS`.
4. Configure no projeto `MELI_APP_ID`, `MELI_REDIRECT_URI`, e os segredos `MELI_CLIENT_SECRET` e `MELI_SETUP_KEY` (use uma chave longa e aleatória). Nunca coloque esses segredos em HTML ou JavaScript público. A configuração de KV é descrita no guia de [bindings do Cloudflare Pages](https://developers.cloudflare.com/pages/functions/bindings/).
5. Abra `https://SEU-DOMINIO/admin-connect.html`, informe a chave de configuração e autorize a aplicação com uma conta do Mercado Livre. Use o mesmo navegador e o mesmo domínio na abertura e no retorno. Um cookie temporário vincula a autorização ao navegador por até dez minutos. O servidor mantém os tokens no KV.

Para desenvolvimento local, instale Node.js e Wrangler, copie `.dev.vars.example` para `.dev.vars`, preencha valores de teste, crie um namespace KV local e cadastre `http://localhost:8788/api/mercadolivre/callback` como URL de retorno da aplicação. Inicie com `npx wrangler pages dev dist --kv=MELI_TOKENS --port=8788`. O arquivo `.dev.vars` está ignorada pelo Git.

Sem a hospedagem, o namespace KV e a autorização da aplicação, o Comparaê continua mostrando os links das lojas, mas não consegue carregar preços do Mercado Livre dentro da página. Em produção, use HTTPS para geolocalização.

## Imagens de produtos

- [iPhone 16](https://www.apple.com/br/iphone-16/)
- [PS5 Edição Digital](https://www.playstation.com/pt-br/ps5/buy-now/)
- [Galaxy Tab A9+](https://www.samsung.com/br/business/tablets/galaxy-tab-a/galaxy-tab-a9-wifi-sm-x210nzaazto/)
- [Lenovo ThinkBook 14](https://www.lenovo.com/br/pt/p/laptops/thinkbook/xxtbxtmi410/21nq000nbr)
- [Samsung Galaxy A56](https://shop.samsung.com.br/galaxy-a56/p?skuId=8825)
- [Xbox Series S](https://www.xbox.com/pt-BR/consoles/xbox-series-s)
- [JBL Tune 520BT](https://www.jbl.com.br/TUNE520BT.html)
- [Smart TV LG NanoCell 50 pol.](https://www.lg.com/br/tvs-e-soundbars/nanocell/50nu850bpsa/)
- [Air fryer Philips Walita 3000](https://www.leroymerlin.com.br/fritadeira-sem-oleo-air-fryer-philips-walita-ri9252-4,1-litros-digital-1400w-preto-110v_1571370831)
- [Camiseta básica Hering](https://www.hering.com.br/camiseta-basica-feminina-slim-world-0241n1007s/p)
- [Malbec 100 ml](https://www.boticario.com.br/malbec-desodorante-colonia-100ml-v2/)
- [Jogo de cama queen Karsten](https://www.karsten.com.br/jogo-de-cama-queen-100-algodao-noah-brancoazul-porcelana-3045856/p?idsku=246151)
- [GranPlus Menu para gatos](https://granplus.com.br/pt/gatos/menu-gato-adulto-carne-arroz)
- [Organizadores Plasútil enCaixa](https://www.plasutil.com.br/produtos/produto/015740-kit-organizadores-encaixa-4-pecas)
- [Loção facial CeraVe 52 ml](https://www.cerave.com.br/todos-os-produtos/locao-facial-hidratante)
- [Fraldas Pampers Confort Sec](https://www.pampers.com.br/produto/pampers-confort-sec-fraldas)
- [Tênis adidas Duramo SL](https://www.adidas.com.br/tenis-duramo-sl/IE9693.html)
- [Big Mac](https://www.mcdonalds.com.br/cardapio/sanduiches-de-carne-bovina/big-mac)
- [McChicken](https://www.mcdonalds.com.br/cardapio/sanduiches-de-frango/mcchicken)
- [Quarterão com Queijo](https://www.mcdonalds.com.br/cardapio/sanduiches-de-carne-bovina/quarterao-com-queijo)
- [Duplo Cheddar McMelt](https://www.mcdonalds.com.br/cardapio/sanduiches-de-carne-bovina/duplo-cheddar-mcmelt)
- [McCrispy Chicken Deluxe](https://www.mcdonalds.com.br/cardapio/sanduiches-de-frango/mccrispy-chicken-deluxe)
- [Chicken McNuggets 10 unidades](https://www.mcdonalds.com.br/cardapio/acompanhamentos/chicken-mcnuggets-10-unidades)
- [McFritas Grande](https://www.mcdonalds.com.br/cardapio/acompanhamentos/mcfritas-grande)


As fotos ilustrativas de câmera, cadeira, relógio e galeria vêm do acervo do Unsplash já incluído em `assets/closing/`. As referências de preços e as demais fontes das fotos estão nos registros do catálogo.
