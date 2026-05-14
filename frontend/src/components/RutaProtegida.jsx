// =============================================================================
// Componente RutaProtegida - SIGIREC
// =============================================================================
// Redirige a /login si el usuario no está autenticado.

import { Navigate } from 'react-router-dom';
import useAuthStore from '../context/authStore';

export default function RutaProtegida({ children }) {
  const { isAuthenticated } = useAuthStore();

  return isAuthenticated ? <>{children}</> : <Navigate to="/login" replace />;
}
