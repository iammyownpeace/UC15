# Comparaê • roteiro e auditoria

## 12 de dezembro de 2026 · diagnóstico antes da Fase 1

O diretório de trabalho é `UC15-main/comparae`. Não houve publicação, alteração em contas, contratação nem inclusão de credenciais. A validação usa a versão local do servidor.

| Área | Evidência e diagnóstico |
| --- | --- |
| Aplicação | React e React DOM 18.3.1, TypeScript 5.8.3 em modo estrito, Tailwind 3.4.19, esbuild 0.25.12, Three.js 0.180.0 e lucide-react 0.468.0. A entrada `storefront.tsx` compõe navegação, catálogo, busca, localização e comparação. A página `index.html` carrega os recursos compilados. O modo arquivo usa rotas com hash. |
| Ambiente | O Node 22.24.0 da sessão está fora do PATH. O servidor `serve.mjs` escuta na interface de loopback e entrega arquivos de `dist` e duas APIs. O projeto também contém Pages Functions e OAuth com KV. Há exemplos de variáveis, sem configuração de domínio, medição ou credenciais do Mercado Livre. O perfil de navegador não autentica usuários. |
| Dependências | `npm audit` retornou zero vulnerabilidades conhecidas na consulta. `npm ls --depth=0` indicou motion, motion-dom, motion-utils e framer-motion extrínsecos ao manifesto. O build passa com aviso de atualização do caniuse-lite. Não existia script de teste. |
| Ativos e duplicação | 133 arquivos em assets, sem hashes SHA-256 repetidos. 50 originais e recursos fora do pacote público, com 8.033.842 bytes. Preservar fontes. `components/demo.tsx` é exemplo fora da entrada. Cópias geradas em `dist` são intencionais. |
| Integridade | 33 produtos, 60 cotações e 12 categorias. `lib/publish.mjs` gera HTML, sitemap e metadados. 52 URLs do mapa e 94 destinos internos distintos com resposta válida. Entre 44 destinos comerciais distintos, HEAD obteve 20 respostas 200, 3 respostas 403, 10 respostas 405 e 11 respostas 429. Estes 24 últimos seguem inconclusivos. Não contornar limites. |
| APIs | O POST já consultava catálogos VTEX. CeraVe retornou 48 anúncios em 12 grupos com mais de uma origem. A busca por iPhone 16 128 GB destacou um 16e. Le Biscuit respondeu 403. O GET de atualização tentou 30 ofertas, metade com leituras de HTML sem autorização documentada. A API de busca não tinha cache, limite de tamanho de resposta ou modularidade por provedor. |
| Segurança | O build tem lista de arquivos, CSP e cabeçalhos. A busca tem verificação de origem, corpo de 2 KiB e limite local por instância. O administrador do Mercado Livre usa segredo de configuração e estado em cookie e KV. Não há painel autenticado, banco nem rate limit distribuído. Antes de produção revisar permissões de dados, privacidade, conteúdo de terceiros e proteções da borda. Este levantamento não certifica conformidade. |
| UX e navegador | No Edge Chromium, as vitrines existentes usam WebGL sob demanda com imagem alternativa. Houve corte do acento em Bebê e objetos laterais em telas estreitas. Lighthouse móvel local da página inicial antes da fase marcou desempenho 92, acessibilidade 100, boas práticas 100, SEO 100, LCP 2,6 s e CLS 0. As notas variam com o ambiente. Firefox, Safari e aparelhos físicos ainda precisam de validação. |

## Fase 1 • Fundação funcional

- [x] Auditar estrutura, dependências, funcionamento, segurança e dados.
- [x] Separar provedores e limitar atualizações automáticas a fontes documentadas.
- [x] Melhorar identificação, ordenação, busca por código e comparação entre lojas.
- [x] Adicionar testes, controle de carga e recuperação de falhas.
- [x] Validar API, navegação, acessibilidade e utilização no celular após a mudança.

## Entrega da Fase 1 • 12 de dezembro de 2026

### Mudanças e decisões

- `components/room.tsx`, `components/room.css`, `components/room-model.js`, `components/geometry.js`, `components/props.js`, `components/*displays.js`, `js/showcases.js`, `assets/vitrines/` e `assets/casa.js` implementam um destaque 3D ilustrativo por categoria. As imagens dos produtos nos cards continuam distintas dos modelos. As 12 vitrines reutilizam um renderizador sob demanda por vez. `components/products.json` separa roupa, relógio e tênis. As URLs antigas de Moda abrem os três produtos via busca.
- `build.mjs`, `js/pages.js`, `storefront.tsx`, `components/catalog.ts`, `components/products.tsx`, `components/home.tsx` e `css/style.css` integram as categorias, suas rotas e a navegação por toque e teclado. A geração de páginas verifica se cada destaque pertence à categoria. O build atualiza os arquivos públicos, `assets/comparae.*`, `sitemap.xml`, `llms.txt` e `dist`.
- `functions/api/search.js`, `functions/_shared/providers.js`, `vtex.js`, `identity.js` e `meli-search.js` isolam os provedores. Validam identificador, estoque e preço, limitam concorrência, descartam respostas inválidas e preservam as lojas disponíveis em caso de falha parcial. A consulta por termo prioriza correspondências, com acesso separado aos relacionados. Um GTIN válido é necessário para agrupar origens. Conflitos de marca, variante, medidas, cor ou estado geram grupos separados. O dado da loja ainda pode estar incorreto.
- `functions/api/prices.js` verifica somente ofertas vinculadas à API por loja, SKU, vendedor e identificador registrado. O código interno 406813 da câmera não é usado como GTIN para agrupar lojas. As leituras automáticas de HTML saíram por falta de autorização documentada. Os preços preservados exibem a data de referência. O preço de lista do anunciante não comprova preço anterior.
- `components/live-offers.tsx`, `components/store-listings.tsx`, `components/store-listings.css`, `js/search-terms.js` e `js/stores.js` exibem resultados, filtros de preço, marca, categoria informada pela loja, origem e comparação entre lojas. Horários de Brasília por oferta. CEP e totais somente se a integração suportar. Até cinco termos recentes por aba e sugestão de digitação sem alterar o termo enviado. `privacidade.html`, `cadastro.html`, `js/cadastro.js` e `_headers` registram a política de limpeza e os hosts de imagens.
- `serve.mjs`, `package.json`, `package-lock.json`, `.env.example`, `.gitignore`, `README.md`, `tests/search.test.mjs` e `tests/live.mjs` documentam o ambiente, os métodos HTTP e os testes. Credenciais privadas usam `.dev.vars.example` como modelo. A inicialização local não depende do Live Server.

### Testes após a implementação

`npm run build` concluiu o TypeScript, os pacotes e 52 páginas. `npm test` passou em 14 de 14 testes sem rede. `npm run test:live` confirmou as quatro consultas a seguir. São contagens observadas na execução, sujeitas a estoque, localização, disponibilidade e limites externos.

| Consulta | HTTP | Ofertas | Lojas com oferta | Grupos com mais de uma loja |
| --- | ---: | ---: | ---: | ---: |
| CeraVe | 200 | 60 | 5 | 16 |
| 7908615015484 | 200 | 5 | 4 | 1 |
| iPhone 16 128 GB | 200 | 8 | 2 | 2 |
| Pampers Confort Sec | 200 | 61 | 6 | 17 |

- A contagem inclui resultados relacionados. A busca de iPhone priorizou o 16 de 128 GB. Os dois grupos entre lojas desse termo eram de outras versões. Não tratá-los como ofertas idênticas à versão pedida. A Ri Happy falhou em duas consultas. As demais lojas continuaram disponíveis.
- A atualização por SKU retornou 15 respostas para 15 ofertas cadastradas. O catálogo inclui ainda 45 cotações de referência. A segunda busca de CeraVe no teste local usou o cache e preservou a hora da primeira leitura.
- No Edge, as fichas de CeraVe e Pampers alternaram entre código e nome. A ficha de Pampers G com 38 unidades reuniu quatro ofertas em quatro lojas. O teste cobre também a separação do tamanho M. Testados correção, limpeza do histórico, filtros, estado vazio e a falta de frete. A busca não apresentou rolagem horizontal em 320, 375, 768, 1024, 1366 e 2560 pixels.
- Verificados no navegador os 12 vínculos de preço e URL entre vitrine e card, a sequência das 12 cenas na página inicial, o giro por arraste e teclado, a restauração da posição, a prévia sem WebGL e a rota local por arquivo. O ícone ausente do redirecionamento de Moda foi corrigido. A repetição do fluxo não registrou o erro.
- No Firefox 162 e WebKit 27.2 via Playwright, a busca por código retornou cinco ofertas de quatro lojas. O filtro por Pague Menos isolou uma oferta. A vitrine 3D de Eletrônicos carregou e abriu a de Acessórios. Não houve rolagem horizontal nessa página em 320, 768 ou 1366 pixels. Os navegadores de teste foram executados no diretório temporário, sem alteração no sistema ou nas dependências do aplicativo. O WebKit automatizado não equivale a validar o Safari em aparelho físico.
- O servidor respondeu a 94 destinos internos distintos e devolveu 400 para entrada inválida, 403 para origem externa e 405 para método incorreto. A suíte cobre limite por janela, isolamento de CEP, falha parcial, recuperação, timeout, pausa após HTTP 429 e consistência do catálogo. O teste Lighthouse móvel local final da página inicial marcou desempenho 96, acessibilidade 100, boas práticas 100, SEO 100, LCP 2,6 s e CLS 0. Estes testes não substituem auditoria independente ou medições em produção.

### Viabilidade e acessos

| Origem | Situação local e ação necessária |
| --- | --- |
| [VTEX Search API](https://developers.vtex.com/docs/api-reference/search-api) | Integração preexistente modularizada. Adicionada a Drogaria Venancio. O registro tem dez origens configuradas por categoria. O retorno público da API não comprova licença para redistribuição comercial. Confirmar termos e limites com cada loja antes de publicar. Le Biscuit foi retirado da consulta automática após resposta 403. |
| [Mercado Livre](https://developers.mercadolivre.com.br/pt_br/categorizacao-de-produtos/itens-e-buscas) | Adaptador condicional. Requer autorização do aplicativo, escopos para os recursos consultados, segredos e KV. A conexão e o frete real não foram validados. |
| [Amazon Brasil](https://associados.amazon.com.br/help/operating/policies) | Referências datadas e busca externa. Avaliar a licença do programa e as condições para APIs ou feeds antes de automatizar. |
| [Magalu](https://developers.magalu.com/docs/apis/products/overview/index.html) e [Casas Bahia](https://developers.grupocasasbahia.com.br/marketplace/docs/entenda-a-api) | A documentação consultada cobre administração de portfólio por lojistas. Não há credencial nem autorização para uma busca geral de consumidores no projeto. |
| [KaBuM!](https://www.kabum.com.br/hotsite/afiliados/), [Shopee](https://help.shopee.com.br/portal/10/article/128461-Passo-a-Passo-para-Gerar-Seus-Links-de-Afiliado), [Pichau](https://afiliados.pichau.com.br/application) e [TerabyteShop](https://landing.terabyteshop.com.br/parceiros/) | Existem canais de parceria. Verificar elegibilidade e acesso a dados de ofertas. Um link de afiliado não habilita busca de preços. Sem monetização ativa. |
| [AliExpress](https://developer.alibaba.com/docs/api.htm?apiId=45803) | Há documentação de consulta de produtos para afiliados. Validar acesso, território, moeda e autorização de exibição antes de habilitar. |

A busca local funciona sem configuração privada. Para Mercado Livre, faltam `MELI_APP_ID`, `MELI_CLIENT_SECRET`, `MELI_REDIRECT_URI`, `MELI_SETUP_KEY`, o vínculo `MELI_TOKENS` e autorização OAuth. O domínio de produção, Analytics e verificação de busca continuam sem configuração. Avaliações, descontos históricos, entrega e prazos só devem ser habilitados com dados verificáveis. Nenhum serviço pago foi ativado.

## Entrega de 13 de dezembro de 2026

- A versão pública em https://comparae-precos-br.remarkableghost8.chatgpt.site contém 14.111 produtos, 16.214 ofertas e referências, 1.387 produtos em múltiplas lojas e 14 categorias. Livros e Brinquedos ganharam vitrines 3D. Os códigos GTIN válidos agrupam ofertas da mesma variante. Os SKUs de moda sem GTIN ficam separados por loja.
- Grátis e lista de interesse opcional do Pro, temas, histórico, alertas de meta e favoritos. O servidor local usa PGlite com RLS e painel restrito. A versão pública usa identificação opcional via ChatGPT e D1. O banco local e a configuração administrativa permanecem fora da publicação.
- Ferramentas disponíveis para orçamento, composição do carrinho, domínios das lojas, montagem de PC e busca por código. A leitura por foto requer suporte do navegador. A verificação de hardware usa apenas indicações nos títulos. A cotação de frete considera uma taxa manual por loja.
- A versão empacotada foi testada no Edge em 11 rotas. A página inicial pública, o catálogo, o script de produtos e uma ficha importada responderam sem login. A validação dos links cobre formato e domínios. A disponibilidade individual e o estoque dependem das lojas.
- O histórico é alimentado pelas leituras disponíveis de dez produtos monitorados. No site público, os alertas são avaliados ao consultar a conta. Sem cobrança, envio de e-mail, credenciais externas de IA, Mercado Livre, domínio próprio ou rastreamento configurados.

### Conferência da publicação

Passaram 22 testes, incluindo a recusa de redirecionamentos externos no Worker. Após ajustar a consulta para o modo manual, duas buscas no endereço público retornaram 60 ofertas de CeraVe e 30 de PlayStation. As 15 cotações monitoradas responderam e o histórico de PS5 retornou uma leitura. A página de planos, o catálogo e a sessão de visitante responderam sem autenticação. Os números são da verificação inicial e podem mudar.

## Comparações e seleção de lojas em 13 de dezembro de 2026

Atualização pública concluída após a expansão. A [matriz de lojas e integrações](LOJAS.md) registra a cobertura por categoria e os requisitos para futuras parcerias. A busca, a home e as categorias dão preferência a várias lojas para o mesmo produto. As alternativas são agrupadas separadamente. Em 32 testes automáticos não houve falhas. Na hospedagem foram testados o seletor de tamanho, a mudança dos URLs da oferta, o filtro interno por loja, a navegação em similares, a consulta de três preços por produto em duas fichas, o histórico e o cálculo de frete por CEP. As seis páginas de destino das duas fichas responderam HTTP 200. Não se conferiu individualmente todo o estoque das lojas.

## Pendências

Completar contato e identificação do responsável, revisar licenças com as lojas, ampliar a cobertura das leituras periódicas, validar a conta hospedada em sessão real e testar outros navegadores. Avaliar atualizações programadas, PWA e extensão. O preço e a contratação do Pro permanecem indefinidos.
