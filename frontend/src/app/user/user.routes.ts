import { Routes } from '@angular/router';
import { AuthPage } from './auth-page/auth-page';
import { ProfilePage } from './profile-page/profile-page';

export const userRoutes: Routes = [
  {
    path: 'auth/login',
    component: AuthPage,
  },
  {
    path: 'auth/register',
    component: AuthPage,
  },
  {
    path: 'auth/forgot-password',
    component: AuthPage,
  },
  {
    path: 'profile',
    component: ProfilePage,
  },
];
