import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ApiService } from './api.service';
import { Workspace } from './models';

@Component({
  selector: 'app-workspaces-page',
  imports: [FormsModule, RouterLink],
  templateUrl: './workspaces-page.html',
  styleUrl: './workspaces-page.css',
})
export class WorkspacesPageComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly workspaces = signal<Workspace[]>([]);
  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  protected readonly showForm = signal(false);
  protected readonly editingId = signal<string | null>(null);
  protected readonly error = signal('');
  protected readonly formError = signal('');
  protected name = '';
  protected description = '';

  ngOnInit(): void {
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.error.set('');
    this.api
      .listWorkspaces()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (items) => {
          this.workspaces.set(items);
          this.loading.set(false);
        },
        error: (error: unknown) => {
          this.loading.set(false);
          this.error.set(requestError(error));
        },
      });
  }

  protected openCreate(): void {
    this.editingId.set(null);
    this.name = '';
    this.description = '';
    this.formError.set('');
    this.showForm.set(true);
  }

  protected openEdit(workspace: Workspace): void {
    this.editingId.set(workspace.id);
    this.name = workspace.name;
    this.description = workspace.description ?? '';
    this.formError.set('');
    this.showForm.set(true);
  }

  protected closeForm(): void {
    this.showForm.set(false);
  }

  protected save(): void {
    const name = this.name.trim();
    if (!name) {
      this.formError.set('Workspace name is required.');
      return;
    }

    this.saving.set(true);
    this.formError.set('');
    const request = { name, description: this.description.trim() };
    const id = this.editingId();
    const operation = id ? this.api.updateWorkspace(id, request) : this.api.createWorkspace(request);
    operation.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.saving.set(false);
        this.showForm.set(false);
        this.load();
      },
      error: (error: unknown) => {
        this.saving.set(false);
        this.formError.set(requestError(error));
      },
    });
  }

  protected remove(workspace: Workspace): void {
    if (!window.confirm(`Delete “${workspace.name}”? This cannot be undone.`)) return;
    this.error.set('');
    this.api
      .deleteWorkspace(workspace.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => this.workspaces.update((items) => items.filter((item) => item.id !== workspace.id)),
        error: (error: unknown) => this.error.set(requestError(error)),
      });
  }
}

function requestError(error: unknown): string {
  if (error instanceof HttpErrorResponse) {
    if (error.status === 0) return 'Could not reach ReviewSense. Check that the backend is running.';
    const body = error.error as { message?: string; detail?: string };
    return body?.message ?? body?.detail ?? 'The request could not be completed.';
  }
  return 'The request could not be completed.';
}
