# Portfólio — Dario Martfeld

Site pessoal de uma página para divulgar meu trabalho como desenvolvedor e web designer em Salvador: criação de sites leves para pequenos negócios, com o contato indo direto para o WhatsApp.

Feito só com HTML, CSS e JavaScript puros. Não tem framework, build nem dependências para instalar.

## Estrutura

```
index.html   conteúdo e seções da página
style.css    visual, temas claro/escuro e layout responsivo
script.js    links de contato, interações e a animação do hero
```

### Seções da página

| Âncora          | Conteúdo                                                |
|-----------------|---------------------------------------------------------|
| `#topo`         | Hero com a animação em canvas e o título                |
| `#servicos`     | Os três serviços oferecidos                             |
| `#projetos`     | Modelos demonstrativos (veículos, imóveis) e GitHub     |
| `#como-funciona`| As três etapas do trabalho                              |
| `#duvidas`      | Perguntas frequentes (`<details>`)                      |
| `#contato`      | Chamada final para o WhatsApp                           |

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

Os dados de contato ficam no objeto `CONFIG`, no início do [script.js](script.js):

```js
const CONFIG = {
  WHATSAPP_NUMERO: "55719...",      // DDI + DDD + número, só dígitos
  WHATSAPP_MENSAGEM: "Olá, Dario! ...",
  EMAIL_CONTATO: "...",
  INSTAGRAM_URL: "...",
  GITHUB_URL: "...",
  DEMO_VEICULOS_URL: "#",           // trocar quando a demo estiver no ar
  DEMO_IMOVEIS_URL: "#"
};
```

No HTML, qualquer elemento com `data-link="..."` recebe o link certo automaticamente:

| `data-link`      | Destino                                  |
|------------------|------------------------------------------|
| `wa`             | WhatsApp com a mensagem pronta           |
| `email`          | `mailto:` do e-mail de contato           |
| `ig`             | Instagram                                |
| `gh`             | GitHub                                   |
| `demo-veiculos`  | Demo da loja de veículos                 |
| `demo-imoveis`   | Demo do corretor de imóveis              |

Links externos (`http...`) passam a abrir em nova aba, com `rel="noopener noreferrer"`.

## Funcionalidades

- **Tema claro/escuro**: botão no cabeçalho. A escolha fica salva no `localStorage` (chave `tema`) e é aplicada antes da página aparecer, sem piscar.
- **Animação do hero**: buraco negro feito de partículas em Canvas 2D, com lente gravitacional. Reage ao mouse e espalha as partículas no clique ou toque. Os parâmetros (raio, disco, quantidade de anéis, proporção de partículas azuis) ficam no bloco `ESCULTURA CANVAS 2D` do `script.js`.
- **Menu em tela cheia**: abre pelo botão `MENU`, fecha com `Esc` ou ao escolher uma seção.
- **Relógio** com o horário de Salvador (BRT).
- **Barra de progresso** de leitura e uma luz suave que segue o cursor.
- **Animações de entrada**: elementos com a classe `.reveal` aparecem ao rolar (`IntersectionObserver`).
- **Acessibilidade**: respeita `prefers-reduced-motion`, usa `aria-*` no menu e nos elementos decorativos e ajusta o texto de ajuda em telas de toque.

## Personalizando o visual

As cores e fontes são variáveis CSS no topo do [style.css](style.css):

- `:root` define o tema escuro (padrão) e `[data-theme="light"]` define o claro.
- `--ac` é a cor de destaque (azul), `--bg` o fundo, `--tx` e `--tx2` os textos.
- Fontes: **Inter** (texto) e **JetBrains Mono** (rótulos), carregadas do Google Fonts.
- Pontos de quebra responsivos: `820px` e `520px`.

## Publicação

Por ser um site estático, dá para publicar de graça no GitHub Pages, Netlify, Vercel ou Cloudflare Pages: é só enviar os três arquivos.

Antes de publicar:

- [ ] Conferir número do WhatsApp, e-mail e Instagram no `CONFIG`.
- [ ] Trocar `DEMO_VEICULOS_URL` e `DEMO_IMOVEIS_URL` quando as demos existirem.
- [ ] Descomentar e preencher `og:url` e `og:image` no `<head>` do `index.html` (imagem 1200×630), para o link aparecer com prévia no WhatsApp e no Instagram.
