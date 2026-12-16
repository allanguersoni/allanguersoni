# Como editar

Tudo sai de `config.json`. Não edite o `README.md` nem a pasta `dist/` na mão: eles são gerados.

- **Foto**: `photo.url` baixa seu avatar do GitHub a cada build. Para usar outra foto, apague `url` e troque `assets/photo.png` (quadrada, rosto bem iluminado fica mais reconhecível). `crop` recorta (x, y e tamanho em fração da imagem) e `background` define o quanto de escuro vira quadrado vazio.
- **Nome**: `name` é uma lista de linhas (A–Z, espaço, ponto e hífen).
- **Sobre**: cada item de `about` vira um commit. `type` pode ser feat, wip, learn, init ou fix.
- **Stack**: `icon` é o nome do ícone no simple-icons (ex.: `siPython`) ou `text:SIGLA:COR`.
- **Projetos / Links**: links com `url` vazia não aparecem.

Rodar localmente: `npm ci && npm run build` (sem token usa `data/snapshot.json`; com `GITHUB_TOKEN` busca seus números reais).

No GitHub, o workflow `.github/workflows/update.yml` roda todo dia e sempre que você muda `config.json`.

## Quer um igual no seu perfil?

1. Neste repositório, toque em **Use this template → Create a new repository**. O nome tem que ser exatamente o seu usuário do GitHub (ex.: `joaosilva/joaosilva`), e o repositório precisa ser **público**.
2. No seu repositório novo, edite o `config.json`: `username`, `name`, `tagline`, `location`, `photo.url` (`https://github.com/SEU-USUARIO.png?size=460`), `about`, `stack`, `projects` e `links`. Apague a linha `crop` para usar a foto inteira, ou ajuste o recorte.
3. Salve (commit). O workflow roda sozinho e gera os cards com a sua foto e os seus números. Se não rodar, vá em **Actions → Atualizar README → Run workflow**.
4. Se o workflow falhar ao dar push: **Settings → Actions → General → Workflow permissions → Read and write**.

Até a primeira rodada, o repositório mostra os cards do Allan. Depois disso, tudo é seu e atualiza todo dia.
