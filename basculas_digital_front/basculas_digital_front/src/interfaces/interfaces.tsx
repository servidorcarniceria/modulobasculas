
export interface User {
  id: number; 
  username: string;
  email: string;
  role: 'administrador' | 'empleado' | 'cliente';
}

export interface AuthContextType {
  user: User | null;
  login: (userData: User, userToken: string) => void;
  logout: () => void;
  loading: boolean;
  isAdmin: boolean;
  isEmployee: boolean;
  isCustomer: boolean;
  token?: string | null;
}

export interface Product {
  id: number;
  name: string;
  description: string;
  priceRetail: number;
  priceSupplier: number;
  priceEmployee: number;
  imageUrl: string;
  availableForDelivery: boolean;
  stock: number;
  category: string;
  brand: string;
}