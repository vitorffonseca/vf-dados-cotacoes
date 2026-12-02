# VF Investimentos

Página pessoal de controle de investimentos do Vitor. Substitui uma planilha Excel. Roda de graça no GitHub Pages, com login Google e banco no Firebase.

## REGRA NÚMERO 1: ESTE REPOSITÓRIO É PÚBLICO

Tudo que for enviado para o GitHub fica visível para qualquer pessoa. Por isso:

- **Só vai para o GitHub o código da interface e do robô.** Nada de dados do Vitor.
- **Nunca** faça commit de nada da pasta `privado/`, nem de planilhas, extratos, PDFs, backups ou arquivos de ajuste. O `.gitignore` já barra, mas confira a lista de arquivos antes de cada commit.
- **Nunca** escreva dentro do código, dos comentários, dos `docs/` ou das mensagens de commit: valores da carteira, saldos, quantidades, patrimônio, aportes, número de conta, CPF ou e-mail do Vitor.
- O código pode conter: códigos de ativos (tickers), nomes de corretoras e de produtos, CNPJ de fundos, regras de leitura de arquivos.
- Chaves e tokens nunca entram em arquivo. Ficam nos Secrets do GitHub (`BRAPI_TOKEN`) ou nas propriedades do script da planilha Google (`GH_TOKEN`). Se o Vitor colar uma chave na conversa, avise para ele trocar a chave.
- Os dados do Vitor entram na página só pelo botão **Importar arquivo**, depois do login. É assim que deve continuar.
- Antes de cada `git push`, rode `git status` e `git diff --cached --stat` e confirme que só há arquivos de interface.

Se tiver dúvida se algo é sensível, trate como sensível e pergunte.

## Como o Vitor quer trabalhar

- Respostas curtas e focadas, em português coloquial. Não use travessão nas frases.
- **Não suponha.** Se não souber como algo funciona ou qual regra ele usa, pergunte antes. Se precisar assumir algo, diga claramente que é suposição.
- Informação sobre empresas, fundos e mercado só com fonte. Nada de afirmação genérica.
- Mudança de tela maior: mostre primeiro como vai ficar e espere o ok antes de alterar o código.
- Diga com clareza o que foi testado e o que não foi.
- Ele não é programador. Explique sem jargão.

## Estrutura da pasta

| Caminho | O que é | Vai para o GitHub |
|---|---|---|
| `index.html` | Casca da página: cabeçalho, abas e carga dos scripts | sim |
| `estilo.css` | Todo o visual | sim |
| `app.js` | A aplicação inteira (cálculos e telas) | sim |
| `boot.js` | Login, leitura do banco, cotações, barra do topo, importação de arquivos | sim |
| `robo.mjs` | Robô de cotações, roda no GitHub Actions | sim |
| `.github/workflows/atualizar.yml` | Roteiro do robô | sim |
| `dados/` | Onde o robô grava `cotacoes.json`. **Não editar à mão** | sim (só o robô) |
| `docs/` | Arquitetura, regras, pendências e histórico | sim |
| `ferramentas/` | Teste automático e o gatilho da planilha Google | sim |
| `privado/` | Dados do Vitor para testes locais | **NÃO** |

Leia nesta ordem quando abrir o projeto: `docs/ARQUITETURA.md`, `docs/REGRAS.md`, `docs/PENDENCIAS.md`. O `docs/HISTORICO.md` conta o que já foi feito e os erros que já apareceram.

## Rotina de cada alteração

1. `git pull --rebase` antes de começar e antes de enviar. O robô grava em `dados/` de hora em hora (perto do minuto 23), então o repositório muda sozinho.
2. Faça a mudança em `app.js`, `boot.js`, `estilo.css` ou `index.html`.
3. Atualize a versão em `boot.js`: a linha `const VER='dd/mm hh:mm'`. Ela aparece na barra do topo da página e é como o Vitor confere se a versão nova entrou.
4. Rode `node --check app.js` e `node --check boot.js`.
5. Rode `node ferramentas/teste.js`. Precisa de `privado/carga.json` ou de um backup em `privado/`.
6. Confira `git status`: nada de `privado/` nem de dados.
7. Commit e push. O GitHub Pages publica em 1 a 2 minutos. Peça ao Vitor para recarregar com Ctrl+F5 e conferir a versão na barra.
8. Atualize `docs/PENDENCIAS.md` e, se for o caso, `docs/HISTORICO.md` e `docs/REGRAS.md`.

Você não vê a página renderizada. O teste automático só diz se as abas montam sem erro. Cores, larguras, cliques e gráficos quem confere é o Vitor. Peça a conferência e diga o que olhar.

## Cuidados com o código

- `app.js` tem linhas muito longas e nomes curtos. Antes de mexer num trecho, leia a função inteira. Prefira mudanças pequenas e localizadas.
- A página refaz os meses fechados a partir dos arquivos guardados no banco toda vez que abre. Uma mudança de regra de cálculo vale para trás também. Avise o Vitor quando uma mudança alterar números de meses já fechados.
- Não mude o formato dos dados gravados no Firebase sem combinar. Há dados reais lá.
- O robô tem limite de consultas externas. Veja `docs/ARQUITETURA.md` antes de acrescentar qualquer consulta.
- Quando uma correção precisar alterar dados do Vitor no banco, gere um arquivo de ajuste em `privado/` para ele importar pela página. Nunca coloque esse arquivo no GitHub.
