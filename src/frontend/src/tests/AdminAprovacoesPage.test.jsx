import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AdminAprovacoesPage } from '../pages/AdminAprovacoesPage';
import { resetarFilaSimulada } from '../services/aprovacaoService';

const mockUseAuth = vi.fn();

vi.mock('../context/AuthContext', () => ({
  useAuth: () => mockUseAuth(),
}));

describe('AdminAprovacoesPage (T9.2 — Issue #46)', () => {
  beforeEach(() => {
    resetarFilaSimulada();
    vi.clearAllMocks();
  });

  it('bloqueia acesso quando usuário não é administrador', () => {
    mockUseAuth.mockReturnValue({
      usuario: { id: 'user-est-1', nome: 'Estudante', perfil: 'ESTUDANTE' },
    });

    render(<AdminAprovacoesPage />);
    expect(screen.getByRole('alert')).toHaveTextContent(/acesso restrito a administradores/i);
  });

  it('renderiza a fila de reservas pendentes para administrador', async () => {
    mockUseAuth.mockReturnValue({
      usuario: { id: 'user-admin-1', nome: 'Admin UNISpace', perfil: 'ADMINISTRADOR' },
    });

    render(<AdminAprovacoesPage />);

    expect(await screen.findByText('Auditório Principal')).toBeInTheDocument();
    expect(screen.getByText('Laboratório de Engenharia de Software')).toBeInTheDocument();
    expect(screen.getByTestId('contador-pendentes')).toHaveTextContent('3');
  });

  it('aprova uma reserva pendente e remove o item da fila imediatamente', async () => {
    const user = userEvent.setup();
    mockUseAuth.mockReturnValue({
      usuario: { id: 'user-admin-1', nome: 'Admin UNISpace', perfil: 'ADMINISTRADOR' },
    });

    render(<AdminAprovacoesPage />);
    await screen.findByTestId('card-pendente-res-especial-01');

    const botoesAprovar = screen.getAllByRole('button', { name: /aprovar reserva/i });
    await user.click(botoesAprovar[0]);

    await waitFor(() => {
      expect(screen.queryByTestId('card-pendente-res-especial-01')).not.toBeInTheDocument();
    });
    expect(screen.getByTestId('contador-pendentes')).toHaveTextContent('2');
    expect(screen.getByTestId('contador-aprovadas')).toHaveTextContent('1');
    expect(screen.getByRole('status')).toHaveTextContent(/aprovada e confirmada/i);
  });

  it('rejeita uma reserva pendente com justificativa e atualiza a fila', async () => {
    const user = userEvent.setup();
    mockUseAuth.mockReturnValue({
      usuario: { id: 'user-admin-1', nome: 'Admin UNISpace', perfil: 'ADMINISTRADOR' },
    });

    render(<AdminAprovacoesPage />);
    await screen.findByTestId('card-pendente-res-especial-01');

    const botoesRejeitar = screen.getAllByRole('button', { name: /rejeitar reserva/i });
    await user.click(botoesRejeitar[0]);

    const inputMotivo = screen.getByLabelText(/motivo da rejeição/i);
    await user.type(inputMotivo, 'Evento da reitoria no mesmo horário');

    await user.click(screen.getByRole('button', { name: /confirmar rejeição/i }));

    await waitFor(() => {
      expect(screen.queryByTestId('card-pendente-res-especial-01')).not.toBeInTheDocument();
    });
    expect(screen.getByTestId('contador-pendentes')).toHaveTextContent('2');
    expect(screen.getByTestId('contador-rejeitadas')).toHaveTextContent('1');
    expect(screen.getByRole('status')).toHaveTextContent(/rejeitada e solicitante notificado/i);
  });
});
