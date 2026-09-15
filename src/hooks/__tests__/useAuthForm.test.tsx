import React from 'react';
import { act, create } from 'react-test-renderer';
import { login, register } from '../../application/auth';
import { useAuthForm, type AuthFormModel } from '../useAuthForm';

jest.mock('../../application/auth', () => ({
  login: jest.fn(),
  register: jest.fn(),
}));

const mockLogin = login as jest.MockedFunction<typeof login>;
const mockRegister = register as jest.MockedFunction<typeof register>;

function renderForm() {
  let latest!: AuthFormModel;

  function Probe() {
    latest = useAuthForm();
    return null;
  }

  act(() => {
    create(<Probe />);
  });

  return {
    get() {
      return latest;
    },
    run(fn: (form: AuthFormModel) => void) {
      act(() => {
        fn(latest);
      });
    },
    async runAsync(fn: (form: AuthFormModel) => Promise<void>) {
      await act(async () => {
        await fn(latest);
      });
    },
  };
}

describe('useAuthForm', () => {
  beforeEach(() => {
    mockLogin.mockReset();
    mockRegister.mockReset();
  });

  it('no comparte correo ni contraseña entre login y registro', () => {
    const form = renderForm();

    form.run(current => {
      current.setEmail('ana@example.com');
      current.setPassword('ClaveLogin2026!');
    });

    expect(form.get().email).toBe('ana@example.com');
    expect(form.get().password).toBe('ClaveLogin2026!');

    form.run(current => current.selectMode('register'));

    expect(form.get().mode).toBe('register');
    expect(form.get().email).toBe('');
    expect(form.get().password).toBe('');
    expect(form.get().passwordConfirm).toBe('');

    form.run(current => {
      current.setEmail('nueva@example.com');
      current.setPassword('ClaveNueva2026!');
      current.setPasswordConfirm('ClaveNueva2026!');
    });

    form.run(current => current.selectMode('login'));

    expect(form.get().mode).toBe('login');
    expect(form.get().email).toBe('ana@example.com');
    expect(form.get().password).toBe('ClaveLogin2026!');
    expect(form.get().passwordConfirm).toBe('');
  });

  it('oculta la confirmación de contraseña de forma independiente', () => {
    const form = renderForm();

    form.run(current => current.selectMode('register'));
    expect(form.get().showPassword).toBe(false);
    expect(form.get().showPasswordConfirm).toBe(false);

    form.run(current => current.toggleShowPassword());
    expect(form.get().showPassword).toBe(true);
    expect(form.get().showPasswordConfirm).toBe(false);

    form.run(current => current.toggleShowPasswordConfirm());
    expect(form.get().showPassword).toBe(true);
    expect(form.get().showPasswordConfirm).toBe(true);
  });

  it('envía las credenciales del modo activo', async () => {
    mockRegister.mockResolvedValue(undefined);
    const form = renderForm();

    form.run(current => {
      current.setEmail('login@example.com');
      current.setPassword('ClaveLogin2026!');
      current.selectMode('register');
    });

    form.run(current => {
      current.setEmail('registro@example.com');
      current.setPassword('Caminar2026!');
      current.setPasswordConfirm('Caminar2026!');
    });

    await form.runAsync(current => current.submit());

    expect(mockLogin).not.toHaveBeenCalled();
    expect(mockRegister).toHaveBeenCalledWith('registro@example.com', 'Caminar2026!');
  });

  it('limpia el registro si queda pendiente de confirmar el correo', async () => {
    mockRegister.mockResolvedValue(undefined);
    const form = renderForm();

    form.run(current => current.selectMode('register'));
    form.run(current => {
      current.setEmail('ana@example.com');
      current.setPassword('Caminar2026!');
      current.setPasswordConfirm('Caminar2026!');
    });

    await form.runAsync(current => current.submit());

    expect(form.get().email).toBe('');
    expect(form.get().password).toBe('');
    expect(form.get().passwordConfirm).toBe('');
    expect(form.get().showPassword).toBe(false);
    expect(form.get().showPasswordConfirm).toBe(false);
  });

  it('conserva los datos si el registro falla', async () => {
    mockRegister.mockRejectedValue(new Error('Ese correo ya tiene una cuenta'));
    const form = renderForm();

    form.run(current => current.selectMode('register'));
    form.run(current => {
      current.setEmail('ana@example.com');
      current.setPassword('Caminar2026!');
      current.setPasswordConfirm('Caminar2026!');
    });

    await form.runAsync(current => current.submit());

    expect(form.get().email).toBe('ana@example.com');
    expect(form.get().password).toBe('Caminar2026!');
    expect(form.get().passwordConfirm).toBe('Caminar2026!');
    expect(form.get().error).toBe('Ese correo ya tiene una cuenta');
  });
});
