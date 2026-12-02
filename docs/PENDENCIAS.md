# Pendências

Mantenha este arquivo em dia ao fim de cada sessão. Não escreva valores da carteira aqui.

## Primeira tarefa: treinamento de leitura dos releases (3T26)

Objetivo: o Vitor manda os releases de resultado em PDF, você extrai as linhas de cada empresa e gera o arquivo de ajuste para ele importar.

Como fazer:

1. Peça os releases do 3T26 de quatro empresas bem diferentes: SMFT3 (usa EBITDA ajustado), PRIO3 (divulga em dólar), MDNE3 (incorporadora, usa FCO) e BPAC11 (banco, ROE informado). Os PDFs ficam em `privado/`.
2. Extraia sem olhar os números que ele já lançou: EBITDA, lucro, dívida líquida, fluxo de caixa e patrimônio líquido do trimestre, mais o número de ações. Em milhões, na moeda do release.
3. Compare com o 3T26 que já está em `privado/fundamentos.json`. Mostre uma tabela: linha, seu número, número dele, diferença.
4. Onde não bater, pergunte de onde ele tira o número (qual tabela do release, ajustado ou contábil, com ou sem arrendamento na dívida). Anote a regra de cada empresa em `docs/REGRAS.md`, numa seção "Como ler o release de cada empresa".
5. Só depois de bater nas quatro, faça as outras.
6. Entrega: arquivo em `privado/` no formato `{"patch":{"fund":{"TICKER":{...empresa completa...}}}}`. A importação substitui a empresa inteira, então o objeto precisa ter todos os trimestres, não só o novo.

Não invente número. Se o release não trouxer uma linha, diga isso e pergunte.

## Fundamentos

- Incluir o OPCT3 (comprado em nov/26, sem bloco). Precisa dos resultados de pelo menos 4 trimestres. Ver se a área de RI tem a série em Excel.
- GMAT3, PETR4, VLID3 e VIVA3 estão com trimestre defasado.
- P/L histórico mês a mês e gráfico, para ver se a ação está cara contra a própria história. Usa os trimestres guardados e o preço de fechamento de cada mês.
- O Vitor ainda não confirmou quatro diferenças entre a página e a planilha Excel dele: sinal do DL/EBITDA da MRVE3, ROE do BPAC11 apontando para trimestre antigo, FCL yield da PRIO3 sem conversão de moeda, e VIVA3 com trimestre sem valores. A página usa a conta que considero correta. Confirmar com ele.

## Fechamento

- Novembro de 2026 foi fechado sem o extrato da Nomad, com o saldo estimado. Quando o extrato chegar: baixar backup, Reabrir novembro, carregar o PDF, fechar de novo e conferir se os textos continuam certos. A função Reabrir nunca foi usada num fechamento real.
- Lançamento manual de aporte e retirada na aba Extrato, para conta sem extrato no mês (hoje só entra pelo extrato da corretora).

## Fundos

- Conferir se Organon, WHG e Real Investor 70 batem com o extrato do BTG quando a CVM publicar as cotas do fim do mês.
- Dar data de referência às cotas desses três, lendo a quantidade do extrato do BTG a cada fechamento. Hoje só o Real Investor 100 tem.

## Fluxos por classe (comparação com a planilha antiga)

- Renda fixa x Caixa em 2024: mar, abr, jun, jul, set, out, nov e dez. A soma bate, a divisão entre as duas classes não.
- Meses com saldo em dólar que não fecham: set/25, abr/26, mai/26, set/26 e out/26. Em set/25 há operações na Nomad que não estavam na planilha.
- Depois de validado com o Vitor, levar para a interface.

## Ideias anotadas, sem data

- Coluna na aba Posições com a variação de cada ativo desde o último fechamento.
- Venda de Tesouro antes do vencimento ainda não baixa o valor aplicado do título.
- Título que vence no mês sem aparecer em nenhum arquivo (Daycoval): a tela de Fechamento perguntar o valor recebido.
- VP dos FIIs automático. Hoje é digitado na planilha Google.
- Histórico da TIR.
- Depois de 28/12/2026 a cota grátis da brapi volta a liberar. Conferir se o LFTB11 voltou a atualizar.
