# Portfólio — Dario Martfeld

Meu site pessoal, com duas páginas:

- **Portfólio** (`index.html`): me apresenta e mostra os sites que construo para negócios reais. Feito principalmente para recrutadores e empresas.
- **Sites para negócios** (`servicos.html`): para quem quer um site, com serviços, como funciona, dúvidas e o contato indo direto para o WhatsApp.

Feito só com HTML, CSS e JavaScript puros. Não tem framework, build nem dependências para instalar.

## Estrutura

```
index.html              portfólio (página principal)
servicos.html           página de sites para negócios
style.css               visual das duas páginas (o índice no topo do arquivo lista as seções)
js/
  config.js             seus dados de contato (o único arquivo que precisa editar)
  site.js               interface: links, e-mail, tema, relógio, menu, rolagem, efeitos do mouse
  animacao-base.js      peças comuns às animações: paletas, durações e ferramentas dos canvas
  buraco-negro.js       animação do topo do portfólio
  site-particulas.js    animação do topo da página de serviços
  transicao.js          troca de página "entrando no buraco negro"
favicon.ico             ícone da aba do navegador (16, 32 e 48 px): versão simplificada do meu desenho
apple-touch-icon.png    ícone da tela inicial do celular (180 px): o desenho original
og.jpg                  imagem do link compartilhado do portfólio (WhatsApp, LinkedIn…), 1200×630
og-servicos.png         a mesma coisa para a página de serviços
```

Cada página carrega só os scripts que usa, nesta ordem (cada um usa peças dos anteriores): `config.js`, `site.js`, `animacao-base.js`, a animação da página e `transicao.js`.

### Seções do portfólio (`index.html`)

| Âncora      | Conteúdo                                                        |
|-------------|-----------------------------------------------------------------|
| `#topo`     | Hero com a animação em canvas e o título                        |
| `#projetos` | Sites para negócios reais + link para a página de serviços      |
| `#sobre`    | Quem sou, base técnica e como este site foi feito               |
| `#contato`  | E-mail, LinkedIn e GitHub                                       |

### Seções de sites para negócios (`servicos.html`)

| Âncora          | Conteúdo                                   |
|-----------------|--------------------------------------------|
| `#servicos`     | Os três serviços oferecidos                |
| `#projetos`     | Os mesmos projetos do portfólio            |
| `#como-funciona`| As três etapas do trabalho                 |
| `#duvidas`      | Perguntas frequentes (`<details>`)         |
| `#quem-faz`     | Quem faz os sites, com link para o portfólio |
| `#contato`      | Chamada final para o WhatsApp              |

### Quando um projeto for ao ar

Os projetos aparecem nas **duas** páginas. Em cada uma, troque a `<div class="card soon">` do projeto por `<a class="card" href="LINK-DO-SITE" target="_blank" rel="noopener noreferrer">` (e o `</div>` final por `</a>`) e o selo "Em desenvolvimento" / "Em breve" por "Ver site ↗". O comentário acima da seção `#projetos` tem o mesmo passo a passo.

## Como rodar

Abra o `index.html` no navegador. Ou, para ter um servidor local (recomendado, por causa das fontes e do `localStorage`):

```bash
# com Python
python -m http.server 8000

# ou com Node
npx serve .
```

Depois acesse `http://localhost:8000`. No VS Code, a extensão **Live Server** também funciona.

## Configuração

Os dados de contato ficam no objeto `CONFIG`, em [js/config.js](js/config.js):

```js
const CONFIG = {
  WHATSAPP_NUMERO: "55719...",      // DDI + DDD + número, só dígitos
  WHATSAPP_MENSAGEM: "Olá, Dario! ...",
  EMAIL_CONTATO: "...",
  INSTAGRAM_URL: "...",
  GITHUB_URL: "...",
  LINKEDIN_URL: "..."
};
```

No HTML, qualquer elemento com `data-link="..."` recebe o link certo automaticamente:

| `data-link`      | Destino                                  |
|------------------|------------------------------------------|
| `wa`             | WhatsApp com a mensagem pronta           |
| `email`          | `mailto:` do e-mail de contato           |
| `ig`             | Instagram                                |
| `gh`             | GitHub                                   |
| `li`             | LinkedIn                                 |

Links externos (`http...`) passam a abrir em nova aba, com `rel="noopener noreferrer"`. Os links de e-mail também copiam o endereço ao serem clicados.

## Funcionalidades

- **Tema claro/escuro**: botão no cabeçalho. A escolha fica salva no `localStorage` (chave `tema`) e é aplicada antes da página aparecer, sem piscar.
- **Animação do hero** (só no portfólio): buraco negro feito de partículas em Canvas 2D, com lente gravitacional. Reage ao mouse e espalha as partículas no clique ou toque. Os parâmetros (raio, disco, quantidade de anéis, proporção de partículas azuis) ficam no início do `js/buraco-negro.js`.
- **Site de partículas** (só na página de serviços): um site no computador e no celular desenhado com os mesmos pontos do buraco negro. Os pontos saem do centro e montam o desenho, reagem ao mouse e espalham no clique. O desenho fica nas funções `desenharComputador` e `desenharCelular` do `js/site-particulas.js`.
- **Transição entre as páginas** (`js/transicao.js`): links com o atributo `data-mergulho` fazem a tela ser sugada para dentro do buraco negro antes de abrir a outra página, e a página nova se abre em círculo a partir do centro. Ctrl+clique continua abrindo em outra aba, e quem prefere menos movimento troca de página direto.
- **Seletor Portfólio / Negócios** no cabeçalho (telas a partir de 901px): troca de página com a transição do buraco negro. No celular, o caminho entre as páginas fica no menu, nas faixas "Quer um site assim?" e "Quem faz" e no rodapé.
- **Botões**: seta numa caixinha própria, brilho que atravessa no hover e um leve efeito "magnético" que segue o cursor (só com mouse e sem movimento reduzido).
- **Menu em tela cheia**: abre pelo botão `MENU`, fecha com `Esc` ou ao escolher uma seção. Pelo teclado, o foco entra no menu ao abrir e volta para o botão ao fechar.
- **Relógio** com o horário de Salvador (BRT).
- **Barra de progresso** de leitura e uma luz suave que segue o cursor.
- **Animações de entrada**: elementos com a classe `.reveal` aparecem ao rolar (`IntersectionObserver`).
- **Acessibilidade**: respeita `prefers-reduced-motion`, usa `aria-*` no menu e nos elementos decorativos e ajusta o texto de ajuda em telas de toque.

## Personalizando o visual

As cores e fontes são variáveis CSS na seção 1 do [style.css](style.css):

- `:root` define o tema escuro (padrão) e `[data-theme="light"]` define o claro.
- `--ac` é a cor de destaque (azul), `--bg` o fundo, `--tx` e `--tx2` os textos.
- Fontes: **Inter** (texto) e **JetBrains Mono** (rótulos), carregadas do Google Fonts.
- Pontos de quebra responsivos (seção 15): `901px` (seletor de página no cabeçalho), `820px` e `520px`.

## Publicação

Por ser um site estático, dá para publicar de graça no GitHub Pages, Netlify, Vercel ou Cloudflare Pages: é só enviar os arquivos.

Antes de publicar:

- [ ] Conferir número do WhatsApp, e-mail, Instagram e LinkedIn no `CONFIG`.
- [ ] Quando um projeto for ao ar, trocar o card dele nas duas páginas (ver "Quando um projeto for ao ar").
