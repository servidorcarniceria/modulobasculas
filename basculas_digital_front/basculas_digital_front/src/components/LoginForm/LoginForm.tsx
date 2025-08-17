import React, { useState, useContext } from 'react';
import AuthContext from '../../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import './LoginForm.css';

const API_BASE_URL = 'http://localhost:3000';

const LoginForm: React.FC = () => {
  const { login, loading: authLoading } = useContext(AuthContext)!;
  const navigate = useNavigate();

  const [username, setUsername] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [localLoading, setLocalLoading] = useState<boolean>(false);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    setError(null);
    setLocalLoading(true);

    try {
      const response = await fetch(`${API_BASE_URL}/api/users/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ username, password }),
      });

      const data = await response.json();

      if (response.ok) {
        console.log('Login exitoso para:', data.user.username);
        const simulatedToken = 'fake-jwt-token-12345'; 
        login(data.user, simulatedToken); 
        navigate('/home');
      } else {
        setError(data.message || 'Error al iniciar sesión. Credenciales incorrectas.');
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
      <h2 className="login-form-title">Iniciar Sesión</h2>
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
          {isLoading ? 'Iniciando Sesión...' : 'Iniciar Sesión'}
        </button>
      </form>

      <div className="login-form-register-link-container">
        <p>¿No tienes una cuenta?</p>
        <button
          className="login-form-register-button"
          onClick={() => navigate('/register')}
        >
          Regístrate aquí
        </button>
      </div>

    </div>
  );
};

export default LoginForm;