import React, { useState, useEffect, useCallback } from 'react';
import styles from './ManageUsers.module.css';
import type { User } from '../../interfaces/interfaces';

const API_BASE_URL = 'http://localhost:3000'; 

const ManageUsers: React.FC = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [showUserForm, setShowUserForm] = useState(false);

  const [userName, setUserName] = useState('');
  const [userEmail, setUserEmail] = useState('');
  const [userRole, setUserRole] = useState<'administrador' | 'empleado' | 'cliente'>('cliente');
  const [userPassword, setUserPassword] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`${API_BASE_URL}/api/users`);
      if (!response.ok) {
        throw new Error('Error al obtener los usuarios');
      }
      const data: User[] = await response.json();
      setUsers(data);
    } catch (err) {
      setError((err as Error).message);
      console.error('Error fetching users:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const handleEditUser = (user: User) => {
    setEditingUser(user);
    setUserName(user.username);
    setUserEmail(user.email);
    setUserRole(user.role);
    setUserPassword('');
    setShowUserForm(true);
  };

  const handleSaveUser = async () => {
    if (!userName || !userEmail || !userRole) {
      alert('Por favor, completa todos los campos.');
      return;
    }

    if (!editingUser && !userPassword) {
      alert('Por favor, ingresa una contraseña para el nuevo usuario.');
      return;
    }
    
    setLoading(true);
    setError(null);

    const userData = {
      username: userName,
      email: userEmail,
      role: userRole,
      password: userPassword,
    };

    try {
      let response;
      if (editingUser) {
        response = await fetch(`${API_BASE_URL}/api/users/${editingUser.id}/role`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ role: userRole }),
        });
      } else {
        response = await fetch(`${API_BASE_URL}/api/users/register`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(userData),
        });
      }

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || `Error al ${editingUser ? 'actualizar' : 'crear'} usuario`);
      }
      
      await fetchUsers();
      
      setEditingUser(null);
      setUserName('');
      setUserEmail('');
      setUserRole('cliente');
      setUserPassword('');
      setShowUserForm(false);
      alert(`Usuario "${userName}" ${editingUser ? 'actualizado' : 'agregado'} con éxito.`);
      
    } catch (err) {
      setError((err as Error).message);
      console.error('Error saving user:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteUser = async (userId: number, userName: string) => {
    if (window.confirm(`¿Estás seguro de que quieres eliminar a "${userName}"?`)) {
      setLoading(true);
      setError(null);
      try {
        const response = await fetch(`${API_BASE_URL}/api/users/${userId}`, {
          method: 'DELETE',
        });
        if (!response.ok) {
          throw new Error('Error al eliminar el usuario');
        }
        await fetchUsers();
        alert(`Usuario "${userName}" eliminado.`);
      } catch (err) {
        setError((err as Error).message);
        console.error('Error deleting user:', err);
      } finally {
        setLoading(false);
      }
    }
  };

  const handleCancelForm = () => {
    setEditingUser(null);
    setUserName('');
    setUserEmail('');
    setUserRole('cliente');
    setUserPassword('');
    setShowUserForm(false);
  };
  
  const availableRoles: Array<'administrador' | 'empleado' | 'cliente'> = ['administrador', 'empleado', 'cliente'];

  if (loading && users.length === 0) {
    return <div className={styles.container}>Cargando usuarios...</div>;
  }
  
  if (error) {
    return <div className={styles.container}>Error: {error}</div>;
  }

  return (
    <div className={styles.container}>
      <h2 className={styles.heading}>Administrador de Usuarios</h2>
      <p className={styles.paragraph}>Gestiona los usuarios de tu aplicación.</p>

      {!showUserForm && (
        <button
          onClick={() => setShowUserForm(true)}
          className={styles.addButton}
          disabled={loading}
        >
          Agregar Nuevo Usuario
        </button>
      )}

      {showUserForm && (
        <div className={styles.userForm}>
          <h3>{editingUser ? 'Editar Usuario' : 'Nuevo Usuario'}</h3>
          <div className={styles.formGroup}>
            <label htmlFor="userName" className={styles.formLabel}>Usuario:</label>
            <input
              type="text"
              id="userName"
              value={userName}
              onChange={(e) => setUserName(e.target.value)}
              className={styles.formInput}
              placeholder="Nombre del usuario"
              required
              disabled={!!editingUser}
            />
          </div>
          <div className={styles.formGroup}>
            <label htmlFor="userEmail" className={styles.formLabel}>Email:</label>
            <input
              type="email"
              id="userEmail"
              value={userEmail}
              onChange={(e) => setUserEmail(e.target.value)}
              className={styles.formInput}
              placeholder="correo@ejemplo.com"
              required
              disabled={!!editingUser}
            />
          </div>
          {!editingUser && (
            <div className={styles.formGroup}>
              <label htmlFor="userPassword" className={styles.formLabel}>Contraseña:</label>
              <input
                type="password"
                id="userPassword"
                value={userPassword}
                onChange={(e) => setUserPassword(e.target.value)}
                className={styles.formInput}
                placeholder="Contraseña"
                required
              />
            </div>
          )}
          <div className={styles.formGroup}>
            <label htmlFor="userRole" className={styles.formLabel}>Rol:</label>
            <select
              id="userRole"
              value={userRole}
              onChange={(e) => setUserRole(e.target.value as 'administrador' | 'empleado' | 'cliente')}
              className={styles.formSelect}
              required
            >
              {availableRoles.map(role => (
                <option key={role} value={role}>
                  {role}
                </option>
              ))}
            </select>
          </div>
          <div className={styles.formActions}>
            <button
              onClick={handleSaveUser}
              className={styles.saveButton}
              disabled={loading}
            >
              {loading ? 'Guardando...' : 'Guardar Usuario'}
            </button>
            <button
              onClick={handleCancelForm}
              className={styles.cancelButton}
              disabled={loading}
            >
              Cancelar
            </button>
          </div>
        </div>
      )}

      {users.length === 0 && !showUserForm && !loading ? (
        <p className={styles.noUsersMessage}>No hay usuarios registrados. Agrega uno nuevo.</p>
      ) : (
        <ul className={styles.userList}>
          {users.map(user => (
            <li
              key={user.id}
              className={styles.userListItem}
            >
              <div className={styles.userInfo}>
                <span className={styles.userName}>{user.username}</span>
                <p className={styles.userEmail}>{user.email}</p>
                <span className={styles.userRole}>
                  {user.role}
                </span>
              </div>
              <div className={styles.userActions}>
                <button
                  onClick={() => handleEditUser(user)}
                  className={styles.editButton}
                  disabled={loading}
                >
                  Editar
                </button>
                <button
                  onClick={() => handleDeleteUser(user.id, user.username)}
                  className={styles.deleteButton}
                  disabled={loading}
                >
                  Eliminar
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default ManageUsers;