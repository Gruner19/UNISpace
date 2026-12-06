import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AdminEspacosPage } from '../pages/AdminEspacosPage';
import { resetarBloqueiosSimulados } from '../services/bloqueioService';

const mockUseAuth = vi.fn();

vi.mock('../context/AuthContext', () => ({
  useAuth: () => mockUseAuth(),
}));

describe('AdminEspacosPage — T8 (#9) Marcar Ambiente em Manutenção', () => {
  beforeEach(() => {
    resetarBloqueiosSimulados();
    vi.clearAllMocks();
    mockUseAuth.mockReturnValue({
      usuario: { id: 'user-admin-1', nome: 'Admin UNISpace', perfil: 'ADMINISTRADOR' },
    });
  });

  it('exibe bloqueios de manutenção ativos e badge no espaço correspondente', async () => {
    render(<AdminEspacosPage />);

    expect(await screen.findByTestId('bloqueio-row-bloq-demo-01')).toBeInTheDocument();
    const rowLab = screen.getByTestId('espaco-row-espaco-lab-01');
    expect(within(rowLab).getByText(/em manutenção/i)).toBeInTheDocument();
  });

  it('cria um novo bloqueio de manutenção a partir do botão do espaço', async () => {
    const user = userEvent.setup();
    render(<AdminEspacosPage />);

    const rowAud = await screen.findByTestId('espaco-row-espaco-aud-01');
    await user.click(within(rowAud).getByRole('button', { name: /manutenção/i }));

    const form = screen.getByTestId('form-manutencao');
    expect(form).toBeInTheDocument();

    const inputMotivo = within(form).getByLabelText(/motivo da manutenção/i);
    await user.type(inputMotivo, 'Troca do projetor principal');
    await user.click(within(form).getByRole('button', { name: /confirmar bloqueio de manutenção/i }));

    await waitFor(() => {
      expect(screen.getByRole('status')).toHaveTextContent(/ambiente marcado em manutenção/i);
    });
    expect(screen.getByText(/troca do projetor principal/i)).toBeInTheDocument();
  });

  it('edita um bloqueio existente e permite liberar o espaço', async () => {
    const user = userEvent.setup();
    render(<AdminEspacosPage />);

    const rowBloq = await screen.findByTestId('bloqueio-row-bloq-demo-01');
    await user.click(within(rowBloq).getByRole('button', { name: /editar bloqueio/i }));

    const inputMotivo = screen.getByLabelText(/motivo da manutenção/i);
    await user.clear(inputMotivo);
    await user.type(inputMotivo, 'Manutenção estendida até as 14h');
    await user.click(screen.getByRole('button', { name: /salvar alterações do bloqueio/i }));

    await waitFor(() => {
      expect(screen.getByText(/manutenção estendida até as 14h/i)).toBeInTheDocument();
    });

    const rowBloqAtualizado = screen.getByTestId('bloqueio-row-bloq-demo-01');
    await user.click(within(rowBloqAtualizado).getByRole('button', { name: /liberar espaço/i }));

    await waitFor(() => {
      expect(screen.queryByTestId('bloqueio-row-bloq-demo-01')).not.toBeInTheDocument();
    });
  });
});
