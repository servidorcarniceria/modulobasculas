import {
  getAllUsers,
  findUserByUsername,
  createUser,
  comparePassword,
} from '../models/userModel.js';

export const getUsers = async (req, res) => {
  try {
    const users = await getAllUsers();
    res.json(users);
  } catch (error) {
    console.error('Error al obtener usuarios:', error);
    res.status(500).json({ message: 'Error interno del servidor al obtener usuarios.' });
  }
};

export const createNewUser = async (req, res) => {
  const { username, email, password, role } = req.body;

  if (!username || !email || !password) {
    return res.status(400).json({ message: 'Todos los campos (username, email, password) son requeridos.' });
  }

  const validRoles = ['cliente', 'empleado', 'administrador'];
  if (role && !validRoles.includes(role.toLowerCase())) {
    return res.status(400).json({ message: `Rol inválido. Los roles permitidos son: ${validRoles.join(', ')}.` });
  }

  try {
    const newUser = await createUser({ username, email, password, role: role ? role.toLowerCase() : undefined });
    res.status(201).json({ message: 'Usuario creado con éxito', user: newUser });
  } catch (error) {
    console.error('Error al crear usuario:', error);
    if (error.message.includes('nombre de usuario o el email ya están registrados')) {
      return res.status(409).json({ message: error.message });
    }
    res.status(500).json({ message: 'Error interno del servidor al crear usuario.' });
  }
};

export const loginUser = async (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ message: 'Username y contraseña son requeridos.' });
  }

  try {
    const user = await findUserByUsername(username);

    if (!user) {
      return res.status(401).json({ message: 'Credenciales inválidas.' });
    }

    const isMatch = await comparePassword(password, user.passwordHash);

    if (isMatch) {
      const { passwordHash, ...userWithoutHash } = user;
      res.status(200).json({ message: 'Login exitoso', user: userWithoutHash });
    } else {
      res.status(401).json({ message: 'Credenciales inválidas.' });
    }
  } catch (error) {
    console.error('Error durante el login:', error);
    res.status(500).json({ message: 'Error interno del servidor durante el login.' });
  }
};

export const updateUserRole = async (req, res) => {
  const { id } = req.params;
  const { role } = req.body;

  if (!role) {
    return res.status(400).json({ message: 'El campo "role" es requerido para actualizar.' });
  }

  const validRoles = ['cliente', 'empleado', 'administrador'];
  if (!validRoles.includes(role.toLowerCase())) {
    return res.status(400).json({ message: `Rol inválido. Los roles permitidos son: ${validRoles.join(', ')}.` });
  }

  try {
     req.user.role === 'administrador'

    const updatedUser = await updateUser(id, { role: role.toLowerCase() });

    if (updatedUser) {
      res.status(200).json({ message: 'Rol de usuario actualizado con éxito', user: updatedUser });
    } else {
      res.status(404).json({ message: 'Usuario no encontrado para actualizar su rol.' });
    }
  } catch (error) {
    console.error('Error al actualizar rol de usuario:', error);
    res.status(500).json({ message: 'Error interno del servidor al actualizar rol de usuario.' });
  }
};