import React, { useState, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import AuthContext from '../../context/AuthContext';
import './RegisterForm.module.css';

const API_BASE_URL = 'http://localhost:3000';

const RegisterForm: React.FC = () => {
  const { login, loading: authLoading } = useContext(AuthContext)!;
  const navigate = useNavigate();

  const [username, setUsername] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [localLoading, setLocalLoading] = useState<boolean>(false);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    setError(null);
    setLocalLoading(true);

    try {
      const response = await fetch(`${API_BASE_URL}/api/users/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ username, email, password }),
      });

      const data = await response.json();

      if (response.ok) {
        console.log('Registro exitoso para:', data.user.username);
        const simulatedToken = 'fake-jwt-token-after-register';
        login(data.user, simulatedToken);
        navigate('/home');
      } else {
        setError(data.message || 'Error al registrar el usuario.');
      }
    } catch (error) {
      console.error('Error al conectar con el backend:', error);
      setError('No se pudo conectar con el servidor. Inténtalo de nuevo más tarde.');
    } finally {
      setLocalLoading(false);
    }
  };

  const isLoading = localLoading || authLoading;

  return (
    <div className="login-form-container">
      <h2 className="login-form-title">Registro de Usuario</h2>
      <form className='login-form-form' onSubmit={handleSubmit}>
        <div className="login-form-form-group">
          <label htmlFor="username">Usuario:</label>
          <input
            type="text"
            id="username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
          />
        </div>
        <div className="login-form-form-group">
          <label htmlFor="email">Email:</label>
          <input
            type="email"
            id="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>
        <div className="login-form-form-group">
          <label htmlFor="password">Contraseña:</label>
          <input
            type="password"
            id="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>
        {error && (
          <p className="login-form-error-message">
            {error}
          </p>
        )}
        <button
          type="submit"
          className="login-form-login-button"
          disabled={isLoading}
        >
          {isLoading ? 'Registrando...' : 'Registrar'}
        </button>
      </form>

      <div className="login-form-register-link-container">
        <p>¿Ya tienes una cuenta?</p>
        <button
          className="login-form-register-button"
          onClick={() => navigate('/')}
        >
          Iniciar Sesión
        </button>
      </div>
    </div>
  );
};

export default RegisterForm;