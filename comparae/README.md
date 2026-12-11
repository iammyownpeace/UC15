# Comparaê

O Comparaê consulta catálogos de varejistas por produto e agrupa ofertas com o mesmo código de barras. Preço, loja, vendedor e diferença antes do frete aparecem na página. O Mercado Livre pode complementar os resultados e cotar frete quando a conta estiver conectada.

## Recursos

- Pesquisa em marketplaces e lojas populares, com opções adicionais conforme a categoria: tecnologia, moda, beleza, casa, pets, mercado, alimentação, farmácia, livros, bebê, esportes e automóveis.
- Consulta automática de até três lojas em cada card e comparação por código de barras na busca: preço atual de venda, promoção quando a resposta fornece preço original, vendedor/loja e link para o anúncio.
- Com CEP informado, a integração consulta o frete do anúncio e ordena as ofertas pelo menor total entregue. A cotação é estimada pela API do Mercado Livre, para uma unidade; valores sem cotação ficam identificados como indisponíveis e não são tratados como frete grátis.
- CEP enviado ao ViaCEP para obter a localidade; a localização do aparelho é opcional e depende da permissão do navegador. A página mantém as informações apenas na memória durante a visita.
- Para restaurantes, uma localização autorizada centraliza o Google Maps. A localidade e as coordenadas só entram em links de pesquisa relevantes, enviados quando o usuário os abre.
- Efeito Liquid cursor reveal com ampliação, distorção e reflexos; cards de produto com inclinação 3D, brilho de passagem e um card flutuante de destaque no hero. Mouse, toque e preferência por movimento reduzido são tratados.
- Páginas de privacidade, termos e trocas/reembolsos; aviso de privacidade; navegação por teclado; texto alternativo e créditos das imagens; sem avaliações ou preços inventados, analytics ou pixels.

## Checklist do segundo reel

As páginas de privacidade, termos e trocas/reembolsos, o aviso de cookies, a minimização de dados, a navegação por teclado, o texto alternativo e os créditos das imagens foram preparados. O site não usa avaliações, promessas de preço garantido, pixels ou scripts de rastreamento. Os créditos apontam as fontes, mas não substituem a autorização de uso das imagens quando ela for necessária.

Faltam os dados reais do controlador e um e-mail público para solicitações de titulares. Sem esse contato, não dá para ativar um formulário LGPD que realmente encaminhe o pedido. O material do site também precisa de revisão jurídica final pelo responsável antes de publicação; os textos não substituem essa revisão.

## Consultar preços no computador

Com Node.js 22, execute `npm start` nesta pasta e abra `http://127.0.0.1:8789`. O servidor local consulta os catálogos sem chaves. Na hospedagem Cloudflare Pages, a mesma consulta é atendida por `functions/api/search.js`. O teste do Mercado Livre com credenciais usa Wrangler, conforme descrito abaixo.

## Prévia local sem API

Para visualizar a parte estática, execute `python -m http.server 8000` nesta pasta e abra `http://localhost:8000`. Essa prévia não executa funções e, portanto, não executa consultas de preços.

## Galeria de encerramento

A página inicial monta uma seção React antes do rodapé. O botão leva à busca e cada foto abre uma ampliação. As fotos de categorias do Unsplash e as fontes da galeria estão em `assets/closing/`.

Para editar a seção, use Node.js 22 e execute nesta pasta:

```sh
npm ci
npm run build
```

O build verifica o TypeScript e gera `assets/closing-tiles.js` e `assets/closing-tiles.css` para a página estática. O texto e o destino do botão ficam em `closing-scene.tsx`, e o exemplo original de uso está em `components/demo.tsx`.

O alias `@/components/ui` aponta para `components/ui/`, onde o CLI do shadcn instala os componentes. A configuração equivalente a `npx shadcn@latest init` já está em `components.json`. A entrada do Tailwind fica em `css/components.css` e os estilos gerais do site em `css/style.css`. [Configuração do shadcn](https://ui.shadcn.com/docs/components-json)

## Ativar anúncios ao vivo

As funções ficam em `functions/` e rodam no Cloudflare Pages. Para ativá-las:

1. Crie um projeto Cloudflare Pages ligado ao repositório e configure a pasta `comparae` como raiz, com diretório de saída `.`. A publicação pelo botão de upload do painel não suporta Pages Functions; use integração Git ou Wrangler. Veja o [guia de Pages Functions](https://developers.cloudflare.com/pages/functions/get-started/).
2. Crie uma aplicação com acesso de leitura no [Mercado Livre Developers](https://developers.mercadolivre.com.br/pt_br) e cadastre a URL de retorno exata `https://SEU-DOMINIO/api/mercadolivre/callback`.
3. Crie um namespace KV e vincule-o ao Pages Function com o nome `MELI_TOKENS`.
4. Configure no projeto `MELI_APP_ID`, `MELI_REDIRECT_URI`, e os segredos `MELI_CLIENT_SECRET` e `MELI_SETUP_KEY` (use uma chave longa e aleatória). Nunca coloque esses segredos em HTML ou JavaScript público. A configuração de KV é descrita no guia de [bindings do Cloudflare Pages](https://developers.cloudflare.com/pages/functions/bindings/).
5. Abra `https://SEU-DOMINIO/admin-connect.html`, informe a chave de configuração e autorize a aplicação com uma conta do Mercado Livre. O token e o token de renovação ficam no KV; a função renova a autorização no servidor.

Para desenvolvimento local, instale Node.js e Wrangler, copie `.dev.vars.example` para `.dev.vars`, preencha valores de teste, crie um namespace KV local e cadastre `http://localhost:8788/api/mercadolivre/callback` como URL de retorno da aplicação. Inicie com `npx wrangler pages dev . --kv=MELI_TOKENS --port=8788`. A pasta `.dev.vars` está ignorada pelo Git.

Sem a hospedagem, o namespace KV e a autorização da aplicação, o Comparaê continua mostrando os links das lojas, mas não consegue carregar preços do Mercado Livre dentro da página. Em produção, use HTTPS para geolocalização.

## Limites das buscas

O Mercado Livre devolve anúncios relacionados ao termo; a função consulta o preço de venda atual de cada anúncio e, quando há CEP, tenta calcular o frete pela API oficial. A API de envio descreve a cotação como aproximada e referente a uma unidade. Uma oferta sem cotação fica atrás das ofertas cotadas e não recebe total calculado. O preço e o frete finais ainda podem mudar no checkout. Confira o anúncio antes da compra.

Uma comparação entre todos os marketplaces exigiria uma integração autorizada por serviço. A Amazon exige conta no Programa de Associados e acesso aprovado à API para exibir preço; o iFood exige cadastro de empresa, app funcional e homologação. Veja os requisitos oficiais da [Amazon](https://associados.amazon.com.br/help/node/topic/GVJ2BJP35457CLML) e do [iFood Developer](https://developer.ifood.com.br/pt-BR/). O CEP é consultado pelo ViaCEP; GPS exige autorização e só centraliza o link do Google Maps.

As lojas gerais seguem referências recentes de volume e tráfego, incluindo o [ranking de marketplaces da Exame](https://exame.com/negocios/os-maiores-marketplaces-do-brasil-somam-r-4218-bilhoes-veja-o-ranking/) e os dados de audiência por categoria da [Similarweb](https://www.similarweb.com/blog/pt/insights/11-11-beleza-e-moda-impulsionam-audiencia-enquanto-marketplaces-disputam-lideranca/). A oferta de delivery varia por cidade; uma referência sobre a presença nacional do iFood e novos concorrentes foi publicada pela [Folha](https://www1.folha.uol.com.br/colunas/painelsa/2026/08/alimentacao-fora-do-lar-movimenta-r-2879-bi-no-brasil-em-2025-com-forte-presenca-de-meis.shtml).

Os lanches, incluindo o Combo Big Mac, ficam na mesma grade. Os cards mostram a indisponibilidade de preço e frete de delivery até conectar uma API autorizada de restaurante; os links de serviço seguem disponíveis para busca. O site não apresenta estimativas como preço real.

O primeiro reel informa que contém dez efeitos, mas a legenda pública não enumera os demais. Só foi possível identificar no material disponível o Liquid cursor reveal. O segundo reel lista verificações de privacidade, LGPD, acessibilidade, conteúdo e transparência; a identidade e o contato do controlador ainda precisam ser preenchidos pelo titular do site.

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

## Antes de publicar

- Informe razão social/nome comercial, CNPJ quando houver, endereço e contato público do responsável pelo site. Configure também o canal para solicitações de privacidade.
- Substitua as URLs canônicas relativas por URLs absolutas do domínio de produção e revise as informações de hospedagem.
- Uma busca automática de preços e fretes em cada loja depende de acesso oficial às APIs de cada serviço e de credenciais válidas; hoje o catálogo dentro dos cards vem do Mercado Livre. Mantenha segredos fora do código do navegador.
- Os links por categoria podem ser ajustados conforme disponibilidade regional e dados atualizados de audiência. Nem todo serviço opera em todas as cidades.
