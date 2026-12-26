import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { EMPTY, interval, startWith, switchMap, takeWhile, catchError } from 'rxjs';
import { ApiService } from './api.service';
import { Dataset, REVIEW_FIELDS, Workspace } from './models';

@Component({
  selector: 'app-workspace-detail-page',
  imports: [FormsModule, RouterLink],
  templateUrl: './workspace-detail-page.html',
  styleUrl: './workspace-detail-page.css',
})
export class WorkspaceDetailPageComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly workspace = signal<Workspace | null>(null);
  protected readonly datasets = signal<Dataset[]>([]);
  protected readonly selectedDataset = signal<Dataset | null>(null);
  protected readonly fields = REVIEW_FIELDS;
  protected readonly loading = signal(true);
  protected readonly uploading = signal(false);
  protected readonly savingMapping = signal(false);
  protected readonly processing = signal(false);
  protected readonly error = signal('');
  protected readonly uploadError = signal('');
  protected readonly file = signal<File | null>(null);
  protected readonly datasetName = signal('');
  protected readonly mapping = signal<Record<string, string>>({});
  private workspaceId = '';
  private readonly pollingIds = new Set<string>();

  ngOnInit(): void {
    this.route.paramMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      const id = params.get('workspaceId');
      if (id) {
        this.workspaceId = id;
        this.workspace.set(null);
        this.datasets.set([]);
        this.selectedDataset.set(null);
        this.loadWorkspace();
      }
    });
  }

  protected chooseFile(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.file.set(input.files?.[0] ?? null);
    this.uploadError.set('');
  }

  protected upload(): void {
    const file = this.file();
    if (!file) {
      this.uploadError.set('Choose a CSV file first.');
      return;
    }
    if (!file.name.toLowerCase().endsWith('.csv')) {
      this.uploadError.set('Only CSV files are supported.');
      return;
    }
    this.uploading.set(true);
    this.uploadError.set('');
    this.api
      .uploadDataset(this.workspaceId, file, this.datasetName())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (dataset) => {
          this.uploading.set(false);
          this.file.set(null);
          this.datasetName.set('');
          this.upsertDataset(dataset);
          this.selectDataset(dataset);
        },
        error: (error: unknown) => {
          this.uploading.set(false);
          this.uploadError.set(requestError(error));
        },
      });
  }

  protected selectDataset(dataset: Dataset): void {
    this.selectedDataset.set(dataset);
    this.mapping.set({ ...dataset.mapping });
    if (isProcessing(dataset.status)) this.pollDataset(dataset.id);
  }

  protected updateMapping(header: string, value: string): void {
    const next = { ...this.mapping() };
    if (value) next[header] = value;
    else delete next[header];
    this.mapping.set(next);
  }

  protected saveMapping(): void {
    const dataset = this.selectedDataset();
    if (!dataset) return;
    if (!Object.values(this.mapping()).includes('reviewText')) {
      this.error.set('Map one column to Review text before continuing.');
      return;
    }
    this.savingMapping.set(true);
    this.error.set('');
    this.api
      .saveDatasetMapping(dataset.id, this.mapping())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (updated) => {
          this.savingMapping.set(false);
          this.setSelected(updated);
        },
        error: (error: unknown) => {
          this.savingMapping.set(false);
          this.error.set(requestError(error));
        },
      });
  }

  protected startProcessing(): void {
    const dataset = this.selectedDataset();
    if (!dataset) return;
    this.processing.set(true);
    this.error.set('');
    this.api
      .processDataset(dataset.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (updated) => {
          this.processing.set(false);
          this.setSelected(updated);
          this.pollDataset(updated.id);
        },
        error: (error: unknown) => {
          this.processing.set(false);
          this.error.set(requestError(error));
        },
      });
  }

  protected hasReviewTextMapping(): boolean {
    return Object.values(this.mapping()).includes('reviewText');
  }

  protected fieldAlreadyUsed(value: string, header: string): boolean {
    return Object.entries(this.mapping()).some(([source, target]) => source !== header && target === value);
  }

  private loadWorkspace(): void {
    this.loading.set(true);
    this.error.set('');
    this.api
      .getWorkspace(this.workspaceId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (workspace) => {
          this.workspace.set(workspace);
          this.loadDatasets();
        },
        error: (error: unknown) => {
          this.loading.set(false);
          this.error.set(requestError(error));
        },
      });
  }

  private loadDatasets(): void {
    this.api
      .listDatasets(this.workspaceId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (datasets) => {
          this.datasets.set(datasets);
          this.loading.set(false);
          const current = this.selectedDataset();
          if (current) {
            const refreshed = datasets.find((item) => item.id === current.id);
            if (refreshed) this.setSelected(refreshed);
          }
        },
        error: (error: unknown) => {
          this.loading.set(false);
          this.error.set(requestError(error));
        },
      });
  }

  private pollDataset(id: string): void {
    if (this.pollingIds.has(id)) return;
    this.pollingIds.add(id);
    interval(2500)
      .pipe(
        startWith(0),
        switchMap(() => this.api.getDataset(id)),
        catchError((error: unknown) => {
          this.pollingIds.delete(id);
          this.error.set(requestError(error));
          return EMPTY;
        }),
        takeWhile((dataset) => {
          this.upsertDataset(dataset);
          if (this.selectedDataset()?.id === dataset.id) this.setSelected(dataset);
          if (dataset.status === 'FAILED') this.error.set(dataset.error ?? 'Dataset processing failed.');
          return isProcessing(dataset.status);
        }, true),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((dataset) => {
        this.upsertDataset(dataset);
        if (this.selectedDataset()?.id === dataset.id) this.setSelected(dataset);
        if (!isProcessing(dataset.status)) this.pollingIds.delete(id);
      });
  }

  private setSelected(dataset: Dataset): void {
    this.selectedDataset.set(dataset);
    this.mapping.set({ ...dataset.mapping });
    this.upsertDataset(dataset);
  }

  private upsertDataset(dataset: Dataset): void {
    this.datasets.update((items) => {
      const index = items.findIndex((item) => item.id === dataset.id);
      if (index < 0) return [dataset, ...items];
      return items.map((item) => (item.id === dataset.id ? dataset : item));
    });
  }
}

function isProcessing(status: Dataset['status']): boolean {
  return status === 'QUEUED' || status === 'PROCESSING';
}

function requestError(error: unknown): string {
  if (error instanceof HttpErrorResponse) {
    if (error.status === 0) return 'Could not reach ReviewSense. Check that the backend is running.';
    const body = error.error as { message?: string; detail?: string };
    return body?.message ?? body?.detail ?? 'The request could not be completed.';
  }
  return 'The request could not be completed.';
}
