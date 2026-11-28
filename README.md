# Estoque Touch

Sistema web para controlar as caixas touch (cinza, preta e azul) do estoque: reserva, mezaninos, passa-paletes, passadas ativas e estimativa de abastecimento por nível.

Front-end em HTML, CSS e JS simples, sem dependências. Sem servidor, os dados ficam no `localStorage` do navegador.

## Estrutura física

| Mezanino | Andares | Corredores |
|----------|---------|------------|
| CR | 2 | CRD, CRE (1º) · CRF, CRG (2º) |
| PA | 3 | PAB, PAC (1º) · PAD, PAE (2º) · PAF, PAG (3º) |
| PB | 3 | PBB, PBC (1º) · PBD, PBE (2º) · PBF, PBG (3º) |

Cada andar tem 2 corredores e cada corredor tem 2 passa-paletes (ex.: `CRD-PP1`, `CRD-PP2`). São 28 passa-paletes no total.

## Estrutura do projeto

```
index.html          página
css/style.css       visual
js/dados.js         constantes, estado e tabelas
js/regras.js        reserva, plano de abastecimento, API local e modo servidor
js/telas.js         telas e render
js/eventos.js       eventos e inicialização
server/             servidor Node + SQLite e testes
docs/               processos e API
.github/            publicação no Pages e modelos de issue
```

## Funcionalidades

- Contagem de caixas por cor (ordem de prioridade: cinza, preta, azul), por palete, passa-palete, andar, mezanino e reserva.
- Passada: precisa de 9 cinzas retiradas da reserva para começar. Essas caixas ficam "em uso" e não contam no estoque do nível.
- Troca de caixas durante a passada (as novas saem da reserva, as antigas voltam).
- Estimativa de abastecimento e de trocas por nível, com alerta de falta na reserva.
- Exportar e importar dados em JSON.

## Como usar

1. Abra `index.html` no navegador, ou publique com GitHub Pages (workflow incluso).
2. Cadastre os paletes na aba **Reserva**.
3. Inicie as passadas na aba **Mezaninos**.
4. Ajuste os parâmetros e consulte a aba **Abastecimento**.

## Publicar no GitHub Pages

1. Crie o repositório e envie estes arquivos para a branch `main`.
2. Em **Settings → Pages**, escolha **Source: GitHub Actions**.
3. O workflow `.github/workflows/pages.yml` publica a cada push.

## Documentação

- [Processos](docs/processos.md)
- [API](docs/api.md)
- [Mudanças](CHANGELOG.md)

## Limitações e próximos passos

- Os dados não são compartilhados entre aparelhos. Para uso em equipe, falta um banco na nuvem (Firebase, Supabase) ou integração com o ERP/WMS.
- Logo: a marca no cabeçalho é uma versão em texto. Troque pelo arquivo oficial da empresa.
- Ideias: exportar CSV, histórico de movimentações, alerta de estoque baixo, login.

## Servidor e banco de dados (opcional)

Com `npm start`, o sistema roda com API REST e banco SQLite, e todos os usuários veem o mesmo estoque. Detalhes, endpoints e segurança em [docs/backend.md](docs/backend.md).
