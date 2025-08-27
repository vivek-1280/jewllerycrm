import React, { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { LoginForm } from '../components/LoginForm';
import { RegisterForm } from '../components/RegisterForm';

export function AuthPage() {
  const { user } = useAuth();
  const [isLogin, setIsLogin] = useState(true);

  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  const toggleMode = () => {
    setIsLogin(!isLogin);
  };

  if (isLogin) {
    return <LoginForm onToggleMode={toggleMode} />;
  }

  return <RegisterForm onToggleMode={toggleMode} />;
}