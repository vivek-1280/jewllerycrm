export interface User {
  _id: string;
  name: string;
  email: string;
  shopName?: string;
  subscription: {
    plan: 'free' | 'basic' | 'pro';
    status: 'active' | 'inactive' | 'cancelled' | 'past_due';
    currentPeriodEnd?: Date;
    cancelAtPeriodEnd: boolean;
  };
  profile: {
    phone?: string;
    address?: string;
    city?: string;
    country?: string;
    timezone: string;
  };
  settings: {
    currency: string;
    language: string;
    notifications: {
      email: boolean;
      marketing: boolean;
    };
  };
  isEmailVerified: boolean;
  lastLoginAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface AuthContextType {
  user: User | null;
  login: (email: string, password: string) => Promise<boolean>;
  register: (email: string, password: string, name: string, shopName?: string) => Promise<boolean>;
  updateProfile: (updates: Partial<User>) => Promise<boolean>;
  logout: () => void;
  loading: boolean;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterCredentials {
  name: string;
  email: string;
  password: string;
  shopName?: string;
}

export interface SubscriptionPlan {
  name: string;
  price: number;
  stripePriceId?: string;
  features: string[];
  limits: {
    customers: number;
    products: number;
    transactions: number;
  };
}