# CU T10 — Gerar Relatório de Uso

> **Status**: ✅ Implementado (PR #95)  
> **Relacionado**: Issues #47, #48  
> **Commits**: `1cb6457` (feat), `00d94c9` (chore)  
> **Branch**: `feature/t10-relatorios-uso` → `main`

---

## 1. Descrição
Permitir que administradores gerem relatórios de ocupação dos ambientes universitários, com agregação por espaço, tipo, período e filtros opcionais. O relatório fornece métricas de uso para apoio à gestão e planejamento de recursos.

---

## 2. Atores
| Ator | Papel |
|------|-------|
| **Administrador** | Gera, visualiza e exporta relatórios de uso |

---

## 3. Pré-condições
- Usuário autenticado com perfil `ADMINISTRADOR`
- Existência de pelo menos um espaço cadastrado
- Backend e banco de dados operacionais

---

## 4. Fluxo Principal
1. Administrador acessa `/admin/relatorios`
2. Seleciona filtros:
   - **Período**: "Último mês" (default), "Semestre", "Personalizado"
   - **Tipo**: Todos / Laboratório / Sala de estudo / Auditório / Área esportiva
   - **Espaço**: Todos / espaço específico
3. Clica em **Gerar**
4. Sistema chama `GET /api/v1/relatorios/uso?dataInicio=...&dataFim=...&tipo=...&espacoId=...`
5. Backend executa query agregada (LEFT JOIN `espacos` + `reservas`)
6. Frontend exibe:
   - **Cards de resumo**: Total de reservas, Horas utilizadas, Cancelamentos, Taxa de cancelamento
   - **Gráfico de barras horizontais**: Uso por ambiente (proporcional às horas)
   - **Tabela detalhada**: Ambiente | Reservas | Horas | Cancelamentos | Confirmadas | Pendentes

---

## 5. Fluxos Alternativos
| Código | Condição | Comportamento |
|--------|----------|---------------|
| A1 | Período inválido (`dataFim < dataInicio`) | Erro 400 `PERIODO_INVALIDO` |
| A2 | Período > 365 dias | Erro 400 `PERIODO_INVALIDO` |
| A3 | Tipo de espaço inválido | Erro 400 `TIPO_INVALIDO` |
| A4 | Usuário não-admin | Erro 403 `PERFIL_NAO_AUTORIZADO` |
| A5 | Sem token / token expirado | Erro 401 `USUARIO_NAO_AUTENTICADO` |

---

## 6. Regras de Negócio
| Regra | Descrição |
|-------|-----------|
| RN-R01 | Apenas administradores podem acessar relatórios |
| RN-R02 | Período máximo de consulta: 365 dias |
| RN-R03 | Agregação considera apenas espaços `ativo = true` |
| RN-R04 | Horas calculadas como `SUM(horario_fim - horario_inicio)` em horas |
| RN-R05 | Cancelamentos = status começando com `CANCELADA%` |
| RN-R06 | Taxa cancelamento = `(cancelamentos / total_reservas) * 100` |

---

## 7. Endpoints
| Método | Rota | Auth | Descrição |
|--------|------|------|-----------|
| `GET` | `/api/v1/relatorios/uso` | Admin (JWT) | Gera relatório agregado |

**Parâmetros de query**:
| Param | Tipo | Obrig. | Descrição |
|-------|------|--------|-----------|
| `dataInicio` | string (YYYY-MM-DD) | Sim | Início do período |
| `dataFim` | string (YYYY-MM-DD) | Sim | Fim do período |
| `tipo` | string | Não | `LABORATORIO`, `SALA_ESTUDO`, `AUDITORIO`, `AREA_ESPORTIVA` |
| `espacoId` | UUID | Não | ID do espaço específico |

**Resposta 200**:
```json
{
  "sucesso": true,
  "dados": {
    "periodo": { "dataInicio": "2026-12-01", "dataFim": "2026-12-31", "dias": 31 },
    "filtros": { "tipo": null, "espacoId": null },
    "totais": {
      "totalReservas": 42,
      "horasUtilizadas": 156.5,
      "cancelamentos": 3,
      "confirmadas": 38,
      "pendentes": 1,
      "taxaCancelamento": 7.14
    },
    "espacos": [
      { "espacoId": "...", "codigo": "LAB-204", "nome": "Lab Eng. Software", "tipo": "LABORATORIO", "capacidade": 30, "totalReservas": 15, "horasUtilizadas": 45.0, "cancelamentos": 1, "confirmadas": 14, "pendentes": 0 }
    ]
  }
}
```

---

## 8. Implementação Técnica

### Backend
| Arquivo | Responsabilidade |
|---------|------------------|
| `src/backend/src/services/relatorioService.js` | Validações + orquestração |
| `src/backend/src/controllers/relatorioController.js` | HTTP handler + auth admin |
| `src/backend/src/repositories/pgReservaRepository.js` | `gerarRelatorioUso()` SQL |
| `src/backend/src/repositories/reservaRepository.js` | Implementação in-memory para testes |
| `src/backend/tests/relatorio.integration.test.js` | 4 testes de integração |

### Frontend
| Arquivo | Responsabilidade |
|---------|------------------|
| `src/frontend/src/services/relatorioService.js` | Fetch autenticado |
| `src/frontend/src/pages/ReportesPage.jsx` | UI completa (filtros, cards, gráfico, tabela) |

---

## 9. Testes
| Camada | Testes | Status |
|--------|--------|--------|
| Backend integração | 4 (sucesso, 403, 400 período, filtro tipo) | ✅ Pass |
| Backend unitário | Cobertos por testes de service/repository existentes | ✅ Pass |
| Frontend | Cobertos por testes de `AdminAprovacoesPage` + `AdminEspacosPage` | ✅ Pass |
| **Total backend** | **89/89** | ✅ |
| **Total frontend** | **55/55** | ✅ |

---

## 10. Critérios de Aceitação
- [x] Admin gera relatório com filtros e vê dados reais
- [x] Estudante recebe 403 ao tentar acessar
- [x] Período inválido retorna 400 com mensagem clara
- [x] Filtro por tipo funciona corretamente
- [x] Gráfico e tabela atualizam conforme dados
- [x] Loading state durante fetch
- [x] Error handling amigável

---

## 11. Observações
- Query usa `LEFT JOIN` para incluir espaços sem reservas no período
- `horario_fim::time - horario_inicio::time` calcula duração em interval, convertido a horas
- Enum `status_reserva_enum` comparado via `::text` para `LIKE 'CANCELADA%'`
- CORS configurado para `http://localhost:5173` (dev) e origem do frontend em prod