# API (navegador)

Funções expostas em `window.EstoqueAPI`. Rodam no navegador, sem servidor. Cores: `p` (preta), `c` (cinza), `a` (azul). Os passa-paletes seguem o padrão `CRD-PP1`.

| Função | O que faz |
|--------|-----------|
| `resumo()` | Total, reserva, caixas em uso e passadas ativas |
| `iniciarPassada(pp)` | Retira 9 cinzas da reserva e ativa a passada |
| `encerrarPassada(pp)` | Devolve as caixas em uso à reserva |
| `trocarCaixas(pp, de, para, qtd)` | Troca caixas em uso, usando a reserva |
| `estimativa()` | Abastecimento, trocas e falta por nível |
| `exportarJSON()` | Texto JSON com todos os dados |
| `importarJSON(texto)` | Restaura os dados |

As funções de ação retornam `{ ok: boolean, msg: string }`.

```js
EstoqueAPI.iniciarPassada('CRD-PP1');
EstoqueAPI.trocarCaixas('CRD-PP1', 'c', 'p', 3);
EstoqueAPI.estimativa().falta;
```

## Formato dos dados

```json
{
  "n": 7,
  "p": [{ "id": "P001", "p": 40, "c": 60, "a": 10, "l": "RESERVA" }],
  "pp": { "CRD-PP1": { "on": 1, "s": { "p": 0, "c": 9, "a": 0 } } },
  "par": { "c": 12, "d": 2, "t": 1, "x": 3 }
}
```

`p` = paletes (`l` é o local), `pp` = passadas, `par` = parâmetros da estimativa.
