/**
 * AppRoutes.jsx — Configuração de rotas do UNISpace (P1.3)
 *
 * Define as rotas públicas e protegidas da aplicação.
 * Usa AppShell como layout compartilhado em rotas autenticadas (via Outlet).
 */
import { Routes, Route, Navigate, Outlet } from 'react-router-dom';

import { RutaProtegida } from './RutaProtegida';
import { LoginPage } from '../pages/LoginPage';
import { RegisterPage } from '../pages/RegisterPage';
import { AgendaPage } from '../pages/AgendaPage';
import { InicioPage } from '../pages/InicioPage';
import { MinhasReservas } from '../pages/MinhasReservas';
import { HistorialPage } from '../pages/HistorialPage';
import { AdminEspacosPage } from '../pages/AdminEspacosPage';
import { AdminAprovacoesPage } from '../pages/AdminAprovacoesPage';
import { ReportesPage } from '../pages/ReportesPage';
import { PerfilUsuarioAvanzado } from '../pages/PerfilUsuarioAvanzado';
import { ConfiguracaoNotificacoes } from '../pages/ConfiguracaoNotificacoes';
import { HelpGuiaSistema } from '../pages/HelpGuiaSistema';
import { AppShell } from '../components/layout/AppShell';

/**
 * Layout protegido: exige autenticação e renderiza o AppShell.
 * O conteúdo da rota é injetado via <Outlet />.
 */
function LayoutProtegido() {
  return (
    <RutaProtegida>
      <AppShell>
        <Outlet />
      </AppShell>
    </RutaProtegida>
  );
}

export function AppRoutes() {
  return (
    <Routes>
      {/* Rota raiz → redireciona para o início */}
      <Route path="/" element={<Navigate to="/inicio" replace />} />

      {/* Rotas públicas */}
      <Route path="/login" element={<LoginPage />} />
      <Route path="/registrar" element={<RegisterPage />} />

      {/* Rotas protegidas com layout compartilhado */}
      <Route element={<LayoutProtegido />}>
        <Route path="/inicio" element={<InicioPage />} />
        <Route path="/agenda" element={<AgendaPage />} />
        <Route path="/minhas-reservas" element={<MinhasReservas />} />
        <Route path="/historico" element={<HistorialPage />} />
        <Route path="/admin/espacos" element={<AdminEspacosPage />} />
        <Route path="/admin/aprovacoes" element={<AdminAprovacoesPage />} />
        <Route path="/admin/relatorios" element={<ReportesPage />} />
        <Route path="/perfil/avancado" element={<PerfilUsuarioAvanzado />} />
        <Route path="/notificacoes" element={<ConfiguracaoNotificacoes />} />
        <Route path="/help/guia" element={<HelpGuiaSistema />} />
        <Route path="*" element={<Navigate to="/inicio" replace />} />
      </Route>
    </Routes>
  );
}
