import express from 'express';
import {
  getUsers,
  createNewUser,
  loginUser,
  updateUserRole
} from '../controllers/userController.js';

const router = express.Router();

router.get('/', getUsers);
router.post('/register', createNewUser);
router.post('/login', loginUser);

router.put('/:id/role', updateUserRole);


export default router;