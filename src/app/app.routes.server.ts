import { RenderMode, ServerRoute } from '@angular/ssr';

export const serverRoutes: ServerRoute[] = [
  { path: 'dashboard', renderMode: RenderMode.Client },
  { path: 'reviews', renderMode: RenderMode.Client },
  { path: 'workspaces', renderMode: RenderMode.Client },
  { path: 'workspaces/:workspaceId', renderMode: RenderMode.Client },
  {
    path: '**',
    renderMode: RenderMode.Prerender
  }
];
