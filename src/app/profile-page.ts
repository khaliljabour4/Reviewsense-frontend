import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ApiService } from './api.service';
import { AuthService } from './auth.service';
import { UserSummary } from './models';

@Component({
  selector: 'app-profile-page',
  imports: [ReactiveFormsModule],
  templateUrl: './profile-page.html',
  styleUrl: './profile-page.css',
})
export class ProfilePageComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly summary = signal<UserSummary | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal('');
  protected readonly profileMessage = signal('');
  protected readonly passwordMessage = signal('');
  protected readonly savingProfile = signal(false);
  protected readonly savingPassword = signal(false);
  protected readonly profileForm = new FormGroup({
    firstName: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.maxLength(80)] }),
    lastName: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.maxLength(80)] }),
    companyName: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.maxLength(160)] }),
  });
  protected readonly passwordForm = new FormGroup({
    currentPassword: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    newPassword: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.minLength(12), Validators.maxLength(72)] }),
    confirmPassword: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
  }, { validators: (form) => form.get('confirmPassword')?.value &&
    form.get('newPassword')?.value !== form.get('confirmPassword')?.value
    ? { passwordMismatch: true } : null });

  ngOnInit(): void {
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.error.set('');
    this.summary.set(null);
    this.api
      .getCurrentUserSummary()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (summary) => {
          this.summary.set(summary);
          this.profileForm.setValue({
            firstName: summary.firstName ?? '',
            lastName: summary.lastName ?? '',
            companyName: summary.companyName ?? '',
          });
          this.loading.set(false);
        },
        error: (error: unknown) => {
          this.loading.set(false);
          this.error.set(requestError(error));
        },
      });
  }

  protected displayName(summary: UserSummary): string {
    return [summary.firstName, summary.lastName].filter(Boolean).join(' ') || summary.email;
  }

  protected providerLabel(provider: string): string {
    return provider.toUpperCase() === 'MINIO' ? 'MINIO' : 'Local';
  }

  protected saveProfile(): void {
    this.profileMessage.set('');
    if (this.profileForm.invalid) {
      this.profileForm.markAllAsTouched();
      return;
    }
    this.savingProfile.set(true);
    this.api.updateProfile({
      firstName: this.profileForm.controls.firstName.value.trim(),
      lastName: this.profileForm.controls.lastName.value.trim(),
      companyName: this.profileForm.controls.companyName.value.trim(),
    }).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (user) => {
        this.auth.updateUser(user);
        this.summary.update((summary) => summary ? { ...summary, ...user } : summary);
        this.profileMessage.set('Profile updated.');
        this.savingProfile.set(false);
      },
      error: (error: unknown) => {
        this.profileMessage.set(requestError(error));
        this.savingProfile.set(false);
      },
    });
  }

  protected changePassword(): void {
    this.passwordMessage.set('');
    if (this.passwordForm.invalid) {
      this.passwordForm.markAllAsTouched();
      return;
    }
    this.savingPassword.set(true);
    this.api.changePassword({
      currentPassword: this.passwordForm.controls.currentPassword.value,
      newPassword: this.passwordForm.controls.newPassword.value,
    }).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.passwordForm.reset();
        this.passwordMessage.set('Password changed.');
        this.savingPassword.set(false);
      },
      error: (error: unknown) => {
        this.passwordMessage.set(requestError(error));
        this.savingPassword.set(false);
      },
    });
  }
}

function requestError(error: unknown): string {
  if (error instanceof HttpErrorResponse) {
    if (error.status === 0) return 'Could not reach ReviewSense. Check that the backend is running.';
    const body = error.error as { message?: string; detail?: string };
    return body?.message ?? body?.detail ?? 'Your profile could not be loaded.';
  }
  return 'Your profile could not be loaded.';
}
