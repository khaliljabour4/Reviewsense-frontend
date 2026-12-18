import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from './auth.service';

@Component({
  selector: 'app-auth-page',
  imports: [ReactiveFormsModule, RouterLink],
  styleUrl: './auth-page.css',
  templateUrl: './auth-page.html',
})
export class AuthPageComponent {
  protected readonly mode: 'login' | 'register' =
    inject(ActivatedRoute).snapshot.data['mode'] === 'register' ? 'register' : 'login';
  protected readonly isRegister = this.mode === 'register';
  protected readonly loading = signal(false);
  protected readonly errorMessage = signal('');
  protected readonly successMessage = signal('');
  protected readonly form = new FormGroup({
    fullName: new FormControl('', {
      nonNullable: true,
      validators: this.isRegister ? [Validators.required, Validators.maxLength(160)] : [],
    }),
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email],
    }),
    password: new FormControl('', {
      nonNullable: true,
      validators: [
        Validators.required,
        ...(this.isRegister ? [Validators.minLength(12), Validators.maxLength(72)] : []),
      ],
    }),
  });

  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected submit(): void {
    this.errorMessage.set('');
    this.successMessage.set('');
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.loading.set(true);
    const { fullName, email, password } = this.form.getRawValue();
    if (this.isRegister) {
      this.auth
        .register({ fullName: fullName.trim(), email: email.trim(), password })
        .subscribe({
          next: () => this.onRegisterSuccess(),
          error: (error: unknown) => this.onRequestError(error),
        });
      return;
    }

    this.auth.login(email.trim(), password).subscribe({
      next: () => {
        this.loading.set(false);
        void this.router.navigateByUrl('/dashboard');
      },
      error: (error: unknown) => this.onRequestError(error),
    });
  }

  private onRegisterSuccess(): void {
    this.loading.set(false);
    this.successMessage.set('Your account is ready. You can now sign in.');
  }

  private onRequestError(error: unknown): void {
    this.loading.set(false);
    this.errorMessage.set(apiErrorMessage(error));
  }
}

function apiErrorMessage(error: unknown): string {
  if (!(error instanceof HttpErrorResponse)) {
    return 'Something went wrong. Please try again.';
  }
  if (error.status === 0) {
    return 'Could not reach ReviewSense. Make sure the backend is running.';
  }
  if (typeof error.error === 'string') {
    return error.error;
  }
  if (typeof error.error === 'object' && error.error !== null) {
    const body = error.error as Record<string, unknown>;
    for (const key of ['message', 'detail', 'title']) {
      if (typeof body[key] === 'string') {
        return body[key];
      }
    }
  }
  return 'The request could not be completed. Check your details and try again.';
}
