# Arquitetura

Custo zero de hospedagem. Quatro peças: a página, o banco, o robô e uma planilha Google.

## 1. Página (GitHub Pages)

- Endereço: `https://vitorffonseca.github.io/vf-dados-cotacoes/`
- Arquivos: `index.html` (casca), `estilo.css`, `app.js`, `boot.js`. Sem etapa de build: o que está no repositório é o que roda.
- Bibliotecas por CDN: Chart.js 4.4.1, SheetJS (xlsx) 0.18.5, pdf.js 3.11.174, Firebase compat 10.12.2.
- Abas: Visão geral, Posições, Fundamentos, Histórico, Encerradas, Extrato, Fechamento.

### boot.js

1. Login com Google (Firebase Auth). Sem login, nada aparece.
2. Lê o banco (Firestore) e entrega os dados para `APP(...)`, que está em `app.js`.
3. Lê `dados/cotacoes.json` (gravado pelo robô) pela API do GitHub, para fugir do cache.
4. Lê a planilha Google direto do navegador (objeto `GS`) e põe esses preços por cima dos do robô. Confere de novo a cada 5 minutos e mostra o botão "Há cotações novas".
5. Monta a barra do topo: horário da planilha e do robô, erros, versão da página, Baixar backup, Importar arquivo, Atualizar Tesouro, Sair.

### app.js

Uma função `APP(DADOS)` com tudo dentro. Pontos de entrada úteis:

- `cartD()`: monta a carteira. Parte do ponto inicial (30/09/2026), aplica cada mês fechado com `pFech` e `nextPB`, e depois o mês aberto com o rascunho (arquivos aplicados e lançamentos manuais).
- `pFech(PB, F, man)`: o fechamento de um mês. Recebe o ponto de partida, os arquivos lidos e o que foi digitado. Devolve posições, fluxos por classe, saldos das contas, vencimentos, pendências.
- `parseB3`, `parseXPConta`, `parseXPPos`, `parseBTG`, `parseNomad`: leitores dos arquivos das corretoras.
- `aplicaCot`: aplica preços atuais (modo "Hoje") em ações, FIIs, exterior, fundos e Tesouro.
- `fluxoDe` e `fluxoMx`: matriz de fluxo de dinheiro por conta e classe.
- `fundCalc`, `fundPreco`, `betaDe`, `fundamentos`: múltiplos e aba Fundamentos.
- Telas: `visao`, `posicoes`, `fundamentos`, `historico`, `encerradas`, `extrato`, `fechamento`. O roteador é o objeto `V` e a função `render`.
- `ST`: estado editável pelo usuário (notas, marcações, preços-teto, lançamentos manuais, rascunho do mês, riscos, fundamentos). Salvo com `save()`.

## 2. Banco (Firebase)

- Projeto `vf-controle-de-investimentos`. Auth com provedor Google. Firestore em São Paulo.
- As regras do Firestore só deixam ler e gravar a conta Google do dono, com e-mail verificado. Não mexer nessas regras sem combinar.
- A configuração do Firebase que está no `boot.js` é pública por natureza. Não é segredo.
- Cada documento guarda `{j: texto JSON, t: data}`.

| Documento | Conteúdo |
|---|---|
| `dados/base` | Histórico até set/26 vindo da planilha Excel: posições, histórico mensal, encerradas, séries por ativo, fluxo histórico |
| `dados/pb` | Ponto de partida em 30/09/2026 |
| `dados/mov` | Histórico de movimentações (extrato) |
| `dados/tesouro` | Preços e taxas do Tesouro Direto lidos do arquivo oficial |
| `dados/demo` | Cenário de demonstração |
| `estado/carteira` | O `ST` (tudo que o usuário edita) |
| `fech/AAAA-MM` | Um documento por mês fechado: arquivos lidos, o que foi digitado, preços e dólar do fechamento |

## 3. Importar arquivo

O botão aceita um backup completo (substitui tudo) ou um arquivo de ajuste no formato `{"patch":{...}}`. Chaves aceitas hoje:

| Chave | O que faz |
|---|---|
| `cotas` | Cotas dos fundos. Número, ou `{q, d}` com data de referência |
| `rf`, `rfMeta` | Taxa bruta e imposto, ou cadastro de títulos de renda fixa |
| `tetos`, `riscoObs` | Anotações de preço-teto e observações de risco |
| `fluxoHist`, `fluxoHistMes` | Matriz de fluxo histórica: tudo, ou só alguns meses |
| `pb`, `pbBase`, `pbAcomp9` | Ajustes no ponto de partida |
| `fechNu` | Corrige lançamento do caixa Nubank num mês fechado |
| `hist`, `ast` | Corrige um mês antigo do histórico e o valor mensal de um ativo |
| `movAdd` | Inclui linhas no extrato |
| `fund` | Fundamentos. Substitui a empresa inteira, então mande o objeto completo da empresa |

Arquivo de ajuste tem dado do Vitor: fica em `privado/`, nunca no GitHub.

## 4. Robô (`robo.mjs`, GitHub Actions)

- Disparado por `workflow_dispatch`. O agendamento do próprio GitHub nunca funcionou neste repositório, então quem dispara é a planilha Google (ver item 5).
- Roda em dias úteis, de hora em hora das 11h às 18h e uma vez às 20h (Brasília).
- Grava `dados/cotacoes.json` e faz commit sozinho.

O que ele busca e de onde:

| Dado | Fonte |
|---|---|
| Preços de ações, FIIs, exterior, dólar, IFIX, Ibovespa | Planilha Google (Google Finance), aba Cotações |
| LFTB11 | brapi (único ativo que o Google não traz) |
| PTAX, CDI, IPCA | Banco Central (SGS, com plano B no serviço PTAX) |
| Cotas dos fundos, com histórico diário | CVM, informe diário |
| Fechamento mensal de Ibovespa e IFIX | Planilha Google, aba Hist |
| Beta de cada ação | Planilha Google, aba Beta |
| `fechM` | Foto dos preços do último pregão de cada mês, usada no fechamento. Guarda 6 meses |

Limites que já causaram problema:

- **brapi grátis: 1.000 pedidos em janela móvel de 30 dias.** Por isso só o LFTB11 passa por lá. As listas `EXTERNOS` e `IGNORAR` no topo do `robo.mjs` controlam isso.
- **HG Brasil grátis não entrega cotação de ativo.** Já testado, não usar.
- **Site do Tesouro bloqueia o servidor do GitHub.** A atualização do Tesouro é feita pelo navegador, no botão "Atualizar Tesouro".
- **Site da B3 não permite coleta automática.**
- O arquivo mensal da CVM só existe alguns dias depois da virada do mês. O robô não trata isso como erro nos 7 primeiros dias.
- Falhas do Banco Central só viram erro depois de 2 dias sem conseguir.

Segredos: `BRAPI_TOKEN` nos Secrets do repositório.

## 5. Planilha Google

Legível por link. Só pode ter dados públicos de mercado: ticker, preço, VP, classe, setor, beta. **Nunca quantidades ou valores do Vitor.**

- Aba **Cotações**: Ativo, Preço, VP, Classe, Setor. É a lista de ativos e a fonte de preços e de setor.
- Aba **Hist**: histórico diário do Ibovespa e do IFIX.
- Aba **Beta**: betas de 36 e 12 meses calculados por fórmula (retornos semanais contra o Ibovespa) e número de semanas de histórico. O INBR34 usa a ação da Nasdaq (INTR) convertida em reais.
- **Apps Script** (`ferramentas/gatilho-planilha.gs`): acionador de hora em hora que dispara o workflow do robô. Usa um token do GitHub guardado nas propriedades do script (`GH_TOKEN`), com permissão só de Actions neste repositório.

## 6. Teste local

`node ferramentas/teste.js` carrega o `app.js` com uma tela de mentira e os dados de `privado/`, e monta cada aba. Serve para pegar erro de código. Não mostra aparência.
