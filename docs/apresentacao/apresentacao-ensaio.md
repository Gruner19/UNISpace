# Apresentação e Ensaio — UNISpace v1.0

> **Status**: ✅ Preparado  
> **Issue**: #18 [T18]  
> **Versão**: 1.0  
> **Data**: 2026-12-06  
> **Duração alvo**: 15 min apresentação + 5 min demo + 5 min perguntas

---

## 1. Roteiro da Apresentação (15 min)

| Tempo | Slide | Conteúdo | Responsável |
|-------|-------|----------|-------------|
| **0:00–1:00** | **Capa** | Título: "UNISpace — Gestão e Reserva de Espaços Universitários"<br>Equipe, Disciplina, Data | Todos |
| **1:00–2:00** | **Problema** | "Salas/labs subutilizados, conflitos de horário, falta de visibilidade de uso"<br>Dados: 40% espaços ociosos em horário nobre (estimativa) | Dev 1 |
| **2:00–3:30** | **Solução** | Plataforma web centralizada: catálogo, disponibilidade tempo real, reservas com regras, relatórios gestão | Dev 1 |
| **3:30–5:00** | **Arquitetura** | Docker Compose 3 serviços (PG + Node + React), seed automático, `docker compose up --build` | Dev 2 |
| **5:00–6:30** | **Regras de Negócio** | 15 RNs: conflito, cota, prioridade, bloqueio, auditoria, concorrência | Dev 2 |
| **6:30–8:00** | **Banco de Dados** | 8 tabelas, enums, índices compostos, migração única, advisory locks | Dev 1 |
| **8:00–9:30** | **API REST** | 21 endpoints, JWT RBAC, padronização `{sucesso, dados, erro}`, CORS | Dev 2 |
| **9:30–11:00** | **Frontend** | React 18, Context Auth, Services isolados, Astryx tokens, responsivo | Dev 1 |
| **11:00–12:30** | **Testes** | 144 testes (89 back + 55 front), concorrência 8 reqs, 100% passing, CI ready | Dev 2 |
| **12:30–13:30** | **Qualidade** | RNFs documentados (73), revisão consistência, relatório final, plano aceitação | Dev 1 |
| **13:30–15:00** | **Demo** | **Ver seção 2** | Dev 1/2 |

---

## 2. Roteiro do Demo (5 min) — **Script Exato**

### Preparação (antes de começar)
```bash
# Terminal 1
docker compose up --build -d
# Aguardar ~15s

# Terminal 2 (logs)
docker logs -f unispace-backend
```

### Passo a Passo

| Ordem | Ação | Comando/Click | Narrativa |
|-------|------|---------------|-----------|
| **1** | Health check | `curl http://localhost:3000/health` | "Stack subiu: PostgreSQL + API + Frontend" |
| **2** | Abrir frontend | Browser → `http://localhost:5173` | "SPA React, carrega em <1s" |
| **3** | Login Admin | Email: `admin@ufop.edu.br` / Senha: `AdminSeguro123!` | "RBAC: admin vê menu administrativo" |
| **4** | Dashboard Admin | Mostrar `/inicio` | "Resumo: cota, prioridade, ações rápidas" |
| **5** | Catálogo espaços | Navegar `/agenda` | "4 espaços seedados: Lab, Sala, Auditório, Quadra" |
| **6** | Disponibilidade | Clicar "Consultar disponibilidade" → data/horário | "Público, sem auth, tempo real" |
| **7** | Criar reserva (estudante) | Logout → Login `demo@aluno.ufop.edu.br` / `SenhaSegura123!` → Reservar Lab 10:00-12:00 | "Validações: capacidade, duração, cota, conflito" |
| **8** | Conflito | Tentar reservar mesmo slot → erro 409 | "RN-01/RN-10: lock advisory PG, apenas 1 confirma" |
| **9** | Cota | Criar 2ª reserva → OK; 3ª → erro 422 | "RN-03: máx 2 ativas/semana" |
| **10** | Cancelamento ≥2h | DELETE reserva futura → cota devolvida | "RN-05: devolve cota se ≥2h" |
| **11** | Cancelamento <2h | PUT cancelar reserva próxima → cota mantida | "RN-05: conta cota se <2h" |
| **12** | Admin: Bloqueio | Login admin → `/admin/espacos` → "Manutenção" Lab amanhã 8-12h | "RN-06/07: cancela reservas em cascata (CANCELADA_BLOQUEIO)" |
| **13** | Prioridade | `/agenda` → prioridade semana | "RN-...: cálculo por curso, horário nobre" |
| **14** | Reserva especial | Estudante reserva Auditório horário nobre → `PENDENTE_APROVACAO` | "Fila aprovação, não conta cota até aprovar" |
| **15** | Aprovação | Admin → `/admin/aprovacoes` → Aprovar | "RN-...: vira CONFIRMADA, conta cota, notifica" |
| **16** | Relatório | Admin → `/admin/relatorios` → "Último mês" → Gerar | "T10: cards, gráfico barras, tabela, filtros tipo/espaço" |
| **17** | Histórico | Estudante → `/historico` → filtros | "T7.3: passadas, canceladas, rejeitadas" |
| **18** | Encerrar | `docker compose down` | "Tudo para, volumes persistem" |

---

## 3. Slides Sugeridos (Markdown → Reveal.js / PowerPoint)

```markdown
# UNISpace
## Gestão e Reserva de Espaços Universitários
**Engenharia de Software II — UFOP 2026/2**
Equipe: [Nomes]

---

# Problema
- Espaços ociosos em horário nobre (~40%)
- Conflitos de horário manuais (planilhas/email)
- Sem visibilidade de uso para gestão
- Regras de cota/prioridade não automatizadas

---

# Solução
**Plataforma Web Centralizada**
- Catálogo público de espaços
- Disponibilidade tempo real
- Reservas com regras de negócio automatizadas
- Bloqueios manutenção com cascata
- Prioridade semanal por curso
- Fila de aprovação para reservas especiais
- **Relatórios de uso para gestão**
- Auditoria completa (LGPD/transparência)

---

# Arquitetura — Single Command Deploy
```mermaid
graph TB
    subgraph Docker Compose
        PG[(PostgreSQL 16)]
        BE[Backend Node 20/Express]
        FE[Frontend React 18/Vite]
    end
    PG --> BE
    BE --> FE
    FE -.->|HTTP/WS| User
```

```bash
docker compose up --build
# 15s cold start → tudo rodando
```

---

# Regras de Negócio (15 RNs)
| RN | Regra | Testada |
|----|-------|---------|
| 01 | Conflito horário | ✅ Concorrência |
| 02 | E-mail institucional | ✅ Unit |
| 03 | Cota 2 ativas/semana | ✅ Integração |
| 04 | Horário nobre por tipo | ✅ Unit |
| 05 | Cancel <2h conta cota | ✅ Integração |
| 06 | Bloqueio cancela ativas | ✅ Integração |
| 07 | Ampliar bloqueio cascata | ✅ Integração |
| 08 | Duração min/max/bloco | ✅ Unit |
| 09 | Participantes ≤ capacidade | ✅ Unit |
| 10 | Concorrência lock PG | ✅ 8 paralelas |
| 11 | Admin cancela terceiro | ✅ Integração |
| 12 | Só espaços ativos | ✅ Repo |
| 13 | Auditoria obrigatória | ✅ Rollback test |
| 14 | Acessibilidade WCAG AA | 🔄 Parcial |
| 15 | Qualidade lint/test/doc | ✅ 144 testes |

---

# Banco de Dados
- **8 tabelas** normalizadas (3FN)
- **Enums** tipados: status, perfil, tipo, ação
- **Índices compostos**: `(espaco_id, data)`, `(usuario_id, data)`
- **Advisory locks** para concorrência fina
- **Migração única** versionada (`000_esquema_base.sql`)
- **Seed automático** no container entrypoint

---

# API REST — 21 Endpoints
```
POST   /auth/login           → JWT 24h
POST   /auth/registrar       → Novo usuário
GET    /espacos              → Catálogo público
GET    /espacos/disponibilidade → Consulta livre
POST   /reservas             → Criar (validações)
GET    /reservas             → Minhas (ativo/histórico)
DELETE /reservas/:id         → Cancelar (dono)
PUT    /reservas/:id/cancelar → Cancelar <2h
GET    /prioridades/atual    → Prioridade semana
POST   /prioridades/calcular → Calcular
GET    /reservas/pendentes   → Fila aprovação (admin)
POST   /reservas/:id/aprovar → Aprovar (admin)
POST   /reservas/:id/rejeitar → Rejeitar (admin)
POST   /bloqueios            → Criar bloqueio (admin)
PUT    /bloqueios/:id        → Editar bloqueio (admin)
DELETE /bloqueios/:id        → Remover bloqueio (admin)
GET    /cota/saldo           → Cota semana atual
GET    /relatorios/uso       → Relatório admin (T10)
GET    /avisos/afectados     → Notificações
```
**Padrão**: `{sucesso, dados?, erro:{codigo,mensagem}}`

---

# Frontend — React 18 + Vite
- **Context API** Auth (JWT localStorage/sessionStorage)
- **Services isolados**: auth, reservation, availability, bloqueio, aprovacao, relatorio
- **Componentes UI** próprios (Button, Select, Input, Badge, PageHeader, EmptyState)
- **Design System**: Astryx tokens (`--color-*`, `--spacing-*`, `--radius-*`)
- **Responsivo**: mobile/tablet/desktop
- **Build Docker**: `VITE_API_URL` + `VITE_USE_REAL_AUTH` injetados

---

# Testes — 144 Passando
| Camada | Framework | Testes | Cobertura |
|--------|-----------|--------|-----------|
| Backend | `node --test` | 89 | RN 100% |
| Frontend | Vitest + RTL | 55 | Componentes críticos |

**Destaques**:
- Concorrência: 8 reqs paralelas mesmo slot → 1 confirma, 0 deadlock
- Transação atômica: falha auditoria → ROLLBACK, status preservado
- Integração completa: login → reserva → cancelamento → relatório

---

# Qualidade e Documentação
- **RNFs**: 73 requisitos não funcionais (desempenho, segurança, escalabilidade, usabilidade, operabilidade)
- **Revisão Consistência**: Matriz Requisitos↔Código↔API↔Docs (100% RNs cobertas)
- **Plano Aceitação**: 28 cenários P0/P1/P2
- **Relatório Final**: Métricas, dívidas, lições aprendidas
- **ADR**: Decisão stack documentada

---

# Demo Ao Vivo
**5 minutos — Fluxo completo**
1. Health check + login admin/estudante
2. Reserva + conflito + cota + cancelamento
3. Admin: bloqueio manutenção (cascata)
4. Reserva especial → aprovação
5. Relatório uso (gráfico + tabela)
6. Histórico estudante

---

# Próximos Passos (v1.1)
- Refresh token + rate limiting
- Prometheus/Grafana observabilidade
- GitHub Actions CI/CD
- Notificações tempo real (SSE/WS)
- Particionamento PG + E2E Playwright

---

# Obrigado!
**Repositório**: github.com/Gruner19/UNISpace
**Deploy**: `docker compose up --build`
**Contato**: [email/equipe]
```

---

## 4. Ensaio — Checklist

### Preparação Técnica (dia anterior)
- [ ] `docker compose up --build` testado em máquina limpa
- [ ] Credenciais seed funcionando (admin + demo)
- [ ] Navegador Chrome/Edge aberto em modo incógnito
- [ ] Terminal pronto com `docker logs -f unispace-backend`
- [ ] `curl` testado para health check
- [ ] Slides exportados para PDF (backup sem internet)
- [ ] Cronômetro configurado (15+5+5 min)

### Durante o Ensaio (simular apresentação completa)
- [ ] Cronometrar cada seção
- [ ] Verificar transições slide → demo → slide
- [ ] Testar narração em voz alta
- [ ] Identificar pontos de travamento (comandos longos, waits)
- [ ] Preparar "plan B" se demo falhar (screenshots/gifs prontos)

### Pós-Ensaio
- [ ] Ajustar tempos (cortar se >25 min total)
- [ ] Corrigir comandos que falharam
- [ ] Preparar respostas para perguntas prováveis (ver seção 5)

---

## 5. Perguntas Prováveis e Respostas

| Pergunta | Resposta Chave |
|----------|----------------|
| **Por que não usaram TypeScript?** | Escopo disciplina: JS nativo + JSDoc; TS planejado v1.1 |
| **Como garantem concorrência sem deadlock?** | `pg_advisory_xact_lock` por espaço (hash do UUID), transação curta, lock liberado ao commit/rollback |
| **E se o PostgreSQL cair?** | Health check falha → Docker restart policy `unless-stopped`; seed roda novamente; RTO < 5min |
| **Como fazem deploy em produção?** | Mesmo `docker compose` + variáveis `.env` (secrets), reverse proxy Nginx/Traefik, TLS Let's Encrypt |
| **Por que não usam Prisma/TypeORM?** | Controle total de SQL, performance, migrações simples, zero dependências ORM |
| **Como lidam com LGPD?** | Auditoria completa (quem/quando/o quê), dados mínimos (nome, email institucional), exclusão via admin (planejado) |
| **E escalabilidade horizontal?** | Backend stateless (JWT), PG pool compartilhado, pronto para k8s/ECS; particionamento `reservas` futuro |
| **Testes de carga?** | Basline: 50 req/s P95 < 500ms; `hey` script documentado no plano aceitação |
| **Acessibilidade real?** | Tokens Astryx garantem contraste, focus-visible, ARIA labels; auditoria WCAG 2.1 AA pendente v1.1 |
| **Diferencial vs. Google Calendar/Outlook?** | Regras domínio universitário: cota semanal, prioridade por curso, horário nobre por tipo, bloqueio manutenção cascata, aprovação reservas especiais, relatórios gestão |

---

## 6. Materiais de Apoio

| Material | Link/Local |
|----------|------------|
| Repositório | https://github.com/Gruner19/UNISpace |
| PRs | #94 (PG+Docker), #95 (Relatórios) |
| Docs | `docs/` (arquitetura, requisitos, qa, entrega, apresentacao) |
| Slides PDF | `docs/apresentacao/slides.pdf` (gerar do markdown) |
| Demo GIFs | `docs/apresentacao/demo-*.gif` (gravar se demo falhar) |

---

## 7. Cronograma Final (Semana da Apresentação)

| Dia | Atividade |
|-----|-----------|
| **Seg** | Ensaio completo (2x), ajustar tempos |
| **Ter** | Gravar GIFs demo backup, exportar slides PDF |
| **Qua** | Ensaio final + Q&A simulado |
| **Qui** | Preparar máquina apresentação, testar projeção |
| **Sex** | **APRESENTAÇÃO OFICIAL** |

---

**Bom ensaio e boa apresentação! 🎓**