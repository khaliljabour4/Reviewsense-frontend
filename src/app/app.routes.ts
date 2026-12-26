import { Routes } from '@angular/router';
import { authGuard } from './auth.guard';
import { AuthPageComponent } from './auth-page';
import { DashboardComponent } from './dashboard';
import { WorkspacesPageComponent } from './workspaces-page';
import { WorkspaceDetailPageComponent } from './workspace-detail-page';
import { ReviewsPageComponent } from './reviews-page';
import { ProfilePageComponent } from './profile-page';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
  { path: 'login', component: AuthPageComponent, data: { mode: 'login' } },
  { path: 'register', component: AuthPageComponent, data: { mode: 'register' } },
  { path: 'dashboard', component: DashboardComponent, canActivate: [authGuard] },
  { path: 'workspaces', component: WorkspacesPageComponent, canActivate: [authGuard] },
  { path: 'workspaces/:workspaceId', component: WorkspaceDetailPageComponent, canActivate: [authGuard] },
  { path: 'reviews', component: ReviewsPageComponent, canActivate: [authGuard] },
  { path: 'profile', component: ProfilePageComponent, canActivate: [authGuard] },
  { path: '**', redirectTo: 'dashboard' },
];
