# Como editar

Tudo sai de `config.json`. Não edite o `README.md` nem a pasta `dist/` na mão: eles são gerados.

- **Foto**: `photo.url` baixa seu avatar do GitHub a cada build. Para usar outra foto, apague `url` e troque `assets/photo.png` (quadrada, rosto bem iluminado fica mais reconhecível). `crop` recorta (x, y e tamanho em fração da imagem) e `background` define o quanto de escuro vira quadrado vazio.
- **Nome**: `name` é uma lista de linhas (A–Z, espaço, ponto e hífen).
- **Sobre**: cada item de `about` vira um commit. `type` pode ser feat, wip, learn, init ou fix.
- **Stack**: `icon` é o nome do ícone no simple-icons (ex.: `siPython`) ou `text:SIGLA:COR`.
- **Projetos / Links**: links com `url` vazia não aparecem.

Rodar localmente: `npm ci && npm run build` (sem token usa `data/snapshot.json`; com `GITHUB_TOKEN` busca seus números reais).

No GitHub, o workflow `.github/workflows/update.yml` roda todo dia e sempre que você muda `config.json`.
