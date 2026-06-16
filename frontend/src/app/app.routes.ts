import { Routes } from '@angular/router';
import { userRoutes } from './user/user.routes';

export const routes: Routes = [
  ...userRoutes,
  {
    path: '',
    pathMatch: 'full',
    redirectTo: 'auth/login',
  },
  {
    path: '**',
    redirectTo: 'auth/login',
  },
];
