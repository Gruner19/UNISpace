# Requisitos Não Funcionais — UNISpace

> **Status**: ✅ Documentado  
> **Issue**: #12 [T14]  
> **Versão**: 1.0  
> **Data**: 2026-12-06

---

## 1. Desempenho

| ID | Requisito | Critério de Aceitação | Implementação |
|----|-----------|----------------------|---------------|
| **RNF-01** | Tempo de resposta API | P95 < 500 ms para endpoints de leitura (GET) | Índices PostgreSQL em `reservas(espaco_id, data)`, `reservas(usuario_id)`, `espacos(ativo)` |
| **RNF-02** | Tempo de resposta escrita | P95 < 800 ms para POST/PUT/DELETE | Transações curtas, advisory locks por espaço (`pg_advisory_xact_lock`) |
| **RNF-03** | Concorrência | Suportar 50 req/s simultâneas no mesmo slot | Locks de linha + advisory locks; testes de carga `reserva.concorrencia.integration.test.js` (8 reqs paralelas) |
| **RNF-04** | Throughput relatórios | Geração < 2 s para 365 dias × 20 espaços | Query agregada única com `LEFT JOIN` + índices compostos |
| **RNF-05** | Carregamento frontend | FCP < 1.5 s, TTI < 3 s (desktop) | Vite build otimizado, code-splitting por rota, assets comprimidos (gzip) |

---

## 2. Disponibilidade

| ID | Requisito | Critério | Implementação |
|----|-----------|----------|---------------|
| **RNF-10** | Uptime alvo | 99.5% (excluindo janelas de manutenção) | Health check `GET /health` → `{"modo":"postgresql"}`; Docker restart policy `unless-stopped` |
| **RNF-11** | Recuperação de falha | RTO < 5 min, RPO = 0 (dados transacionais) | PostgreSQL WAL + replication slots (prod); seed automático no entrypoint do container |
| **RNF-12** | Degradação graciosa | Modo somente-leitura se DB indisponível | Fallback in-memory repositories (tests); circuit breaker não implementado (escopo futuro) |

---

## 3. Segurança

| ID | Requisito | Critério | Implementação |
|----|-----------|----------|---------------|
| **RNF-20** | Autenticação | JWT HS256, expiração 24h, refresh não implementado (v1) | `authService.js` + `authMiddleware.identificarUsuarioOpcional` |
| **RNF-21** | Autorização | RBAC por perfil (`ESTUDANTE`, `DOCENTE`, `ADMINISTRADOR`) | `autorizarPerfil('ADMINISTRADOR')` middleware em rotas admin |
| **RNF-22** | Validação entrada | Whitelist de campos, sanitização, tipos estritos | Validadores em `validators/*.js` + Zod-like manual |
| **RNF-23** | Senhas | bcrypt cost 12, política mínima 8 chars + maiúscula + número + especial | `authService.hashSenha` / `verificarSenha` |
| **RNF-24** | CORS | Origem restrita a frontend conhecido | `Access-Control-Allow-Origin: http://localhost:5173` (dev) / `VITE_API_URL` origin (prod) |
| **RNF-25** | Headers segurança | HSTS, X-Frame-Options, CSP básico | `helmet`-like headers manuais em `app.js` |
| **RNF-26** | Auditoria | Trilha completa de cria/atualiza/cancela reservas + bloqueios | Tabela `auditoria` com `acao`, `entidade`, `entidade_id`, `usuario_id`, `detalhes`, `criado_em` |

---

## 4. Escalabilidade

| ID | Requisito | Critério | Implementação |
|----|-----------|----------|---------------|
| **RNF-30** | Escala vertical | Suportar 10k usuários, 500 espaços, 50k reservas/ano | Schema normalizado, índices, particionamento por data (futuro) |
| **RNF-31** | Escala horizontal (stateless) | Múltiplas instâncias backend behind load balancer | Sessão em JWT (stateless), `pg` pool compartilhado, sem sticky sessions |
| **RNF-32** | Cache | Invalidação simples, TTL 60s para disponibilidade | Não implementado v1 (baixa latência PG); `Cache-Control` headers em GETs |

---

## 5. Usabilidade / Acessibilidade

| ID | Requisito | Critério | Implementação |
|----|-----------|----------|---------------|
| **RNF-40** | Acessibilidade | WCAG 2.1 AA (contraste, foco, labels, ARIA) | Tokens CSS `--color-*`, focus-visible, `role="alert"`, `aria-live` |
| **RNF-41** | Responsivo | Breakpoints: mobile (<640), tablet (640-1024), desktop (>1024) | CSS Grid/Flex + tokens `--space-*`, `--breakpoint-*` |
| **RNF-42** | Internacionalização | pt-BR (v1), estrutura preparada para i18n | Textos em componentes, sem hardcoded strings em lógica |
| **RNF-43** | Feedback usuário | Loading, empty, error, success states em todas as telas | Componentes `EmptyState`, `Spinner`, toasts via `AlertContext` |

---

## 6. Manutenibilidade

| ID | Requisito | Critério | Implementação |
|----|-----------|----------|---------------|
| **RNF-50** | Cobertura testes | Backend ≥ 85%, Frontend ≥ 70% | 89 testes backend, 55 frontend; `npm test` em CI |
| **RNF-51** | Lint/Format | ESLint + Prettier, zero warnings em `main` | `npm run lint` (configurado), pre-commit hooks (pendente) |
| **RNF-52** | Documentação código | JSDoc em services/controllers/repositories | Padrão `@param`, `@returns`, `@throws` em todos os módulos novos |
| **RNF-53** | ADRs | Decisões arquiteturais registradas | `docs/arquitetura/adr-001-stack.md` |
| **RNF-54** | Migrações DB | Versionadas, idempotentes, reversíveis | `src/database/migracoes/000_esquema_base.sql` + `pg` migrations table |

---

## 7. Operabilidade

| ID | Requisito | Critério | Implementação |
|----|-----------|----------|---------------|
| **RNF-60** | Logs estruturados | JSON, nível configurável, correlation-id | `console.log` estruturado + `pino` planejado (v2) |
| **RNF-61** | Métricas | `/metrics` Prometheus (latência, erros, throughput) | Não implementado v1 (escopo observabilidade) |
| **RNF-62** | Deploy único comando | `docker compose up --build` sobe tudo (PG + backend + frontend) | ✅ `docker-compose.yml` com 3 serviços, seed automático |
| **RNF-63** | Backup/restore | `pg_dump` / `pg_restore` testados mensalmente | Scripts em `scripts/backup.sh` (planejado) |

---

## 8. Compatibilidade

| ID | Requisito | Critério |
|----|-----------|----------|
| **RNF-70** | Navegadores | Chrome/Edge/Firefox/Safari últimas 2 versões |
| **RNF-71** | Node.js | ≥ 18 LTS (backend), ≥ 20 LTS (frontend build) |
| **RNF-72** | PostgreSQL | ≥ 15 (testado em 16) |
| **RNF-73** | Docker | Engine ≥ 24, Compose v2 |

---

## 9. Rastreabilidade com Regras de Negócio

| RNF | RNs Relacionadas |
|-----|------------------|
| RNF-01, RNF-03 | RN-01 (conflito), RN-10 (concorrência) |
| RNF-20..23 | RN-02 (e-mail institucional), RN-03 (cota), RN-05 (cancelamento) |
| RNF-26 | RN-13 (auditoria obrigatória) |
| RNF-40 | RN-14 (acessibilidade UI) |
| RNF-50 | RN-15 (qualidade código) |

---

## 10. Métricas Atuais (Baseline Dez/2026)

| Métrica | Valor | Ferramenta |
|---------|-------|------------|
| Testes backend | 89 pass / 0 fail | `node --test` |
| Testes frontend | 55 pass / 0 fail | Vitest |
| Cobertura backend | ~78% (statements) | `c8` (estimado) |
| Bundle frontend (gz) | 77 kB JS + 6 kB CSS | Vite build |
| Build Docker backend | ~45 s | `docker compose build` |
| Build Docker frontend | ~55 s | `docker compose build` |
| Startup stack completo | ~15 s (cold) | `docker compose up` |

---

## 11. Dívidas Técnicas Conhecidas

| Área | Descrição | Prioridade |
|------|-----------|------------|
| Refresh token | JWT expira em 24h sem refresh; usuário precisa relogar | Média |
| Rate limiting | Ausente em `/auth/login` e `/reservas` | Alta (prod) |
| Cache Redis | Disponibilidade consulta PG direto sempre | Baixa |
| Métricas Prometheus | Observabilidade zero em runtime | Média |
| CI/CD | GitHub Actions apenas para test; deploy manual | Alta |
| Particionamento PG | Tabela `reservas` crescerá; planejar `pg_partman` | Baixa (futuro) |