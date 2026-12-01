# Servidor e banco de dados

O `server/server.js` serve o `index.html` e uma API REST com banco SQLite (`node:sqlite`, embutido no Node 22.13 ou mais novo). Não precisa de `npm install`.

```
npm start      # http://localhost:3000
npm test       # sobe o servidor num banco temporário e testa os fluxos
```

Quando o `index.html` é aberto pelo servidor, o sistema usa a API e todos os usuários veem o mesmo estoque. Aberto como arquivo ou no GitHub Pages, ele continua funcionando no modo local (dados no navegador).

## Configuração

Veja `.env.example`. Variáveis: `PORT`, `DB_FILE`, `GESTOR_SENHA`, `OPERADOR_SENHA`, `API_KEY`. Sem `GESTOR_SENHA` e `OPERADOR_SENHA`, o primeiro start cria os usuários de demonstração (`gestor/gestor123`, `operador1/op123`, `operador2/op123`). Troque as senhas antes de usar de verdade.

## Segurança

- Senhas com hash scrypt. Login devolve token assinado (HMAC) que vale por 12 horas.
- Bloqueio de 10 minutos após 8 tentativas de login erradas do mesmo IP.
- Perfis: `g` (gestão) e `o` (operador). Gestão cria pedidos, parâmetros e usuários.
- `API_KEY` dá acesso de gestão para integrações. Guarde em segredo.
- Use HTTPS (proxy reverso ou o HTTPS da hospedagem). Faça backup do arquivo `.db`.
- GitHub Pages só hospeda arquivos estáticos. O servidor precisa de uma hospedagem Node (Render, Railway, Fly.io, VPS) ou do Dockerfile incluso.

## Endpoints

Autenticação: `Authorization: Bearer <token>` ou `X-API-Key`. Respostas de erro: `{ "erro": "texto" }`. Cores: `c` cinza, `p` preta, `a` azul.

| Método e rota | Perfil | O que faz |
|---|---|---|
| `GET /api/saude` | público | Verifica se o servidor está no ar |
| `POST /api/login` | público | `{usuario, senha}` devolve `{token, user}` |
| `GET /api/me` | todos | Usuário logado |
| `GET /api/estado` | todos | Foto completa: paletes, passadas, pedidos e parâmetros |
| `GET /api/estoque` | todos | Totais por cor, tamanho, reserva, passa-paletes, em uso e emergência |
| `GET /api/paletes?local=` | todos | Lista paletes |
| `POST /api/paletes` | todos | `{id?, local, P:{c,p,a}, G:{c,p,a}}`: um palete pode ter caixas pequenas (P) e grandes (G) |
| `PATCH /api/paletes/:id` | todos | `{P, G, local}`: campos omitidos não mudam |
| `DELETE /api/paletes/:id` | todos | Exclui |
| `POST /api/passadas/:pp/iniciar` | todos | `{cor}`: usa 9 caixas do próprio passa-palete |
| `POST /api/passadas/:pp/trocar` | todos | `{cor}`: troca por 9 novas |
| `POST /api/passadas/:pp/encerrar` | todos | Devolve as caixas em uso à reserva |
| `GET /api/pedidos?status=pend` | todos | Lista pedidos (`pend` ou `ok`) |
| `POST /api/pedidos` | gestão | `{pedidos:[{pp,c,p,a}]}` |
| `DELETE /api/pedidos/:id` | gestão | Cancela pedido pendente |
| `POST /api/pedidos/:id/abastecer` | todos | `{palete}`: o palete recolhido na reserva vai para o passa-palete do pedido. Se não cobrir tudo, o pedido continua pendente e aceita outro palete |
| `GET /api/historico?usuario=` | todos | Movimentações (o operador vê só as dele) |
| `PUT /api/parametros` | gestão | `{d, t}`: demanda por dia e trocas (1 ou 2) |
| `GET/POST/DELETE /api/usuarios` | gestão | Gerencia usuários |
| `POST /api/zerar` | gestão | Apaga paletes, passadas e pedidos |

Exemplo:

```
curl -X POST localhost:3000/api/login -H 'Content-Type: application/json' -d '{"usuario":"gestor","senha":"gestor123"}'
curl localhost:3000/api/estoque -H "Authorization: Bearer $TOKEN"
```

## Tabelas

`usuarios`, `paletes`, `passadas`, `pedidos`, `params` e `movimentos` (histórico de tudo que foi feito, com usuário e hora).
