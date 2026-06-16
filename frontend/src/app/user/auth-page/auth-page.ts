import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../auth.service';

type AuthMode = 'login' | 'register' | 'forgot' | 'reset';

@Component({
  selector: 'app-auth-page',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './auth-page.html',
  styleUrl: './auth-page.scss',
})
export class AuthPage {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  readonly mode = signal<AuthMode>('login');
  readonly loading = signal(false);
  readonly error = signal('');
  readonly message = signal('');
  readonly resetToken = signal('');

  readonly title = computed(() => {
    switch (this.mode()) {
      case 'register':
        return 'Create account';
      case 'forgot':
        return 'Recover password';
      case 'reset':
        return 'Set new password';
      default:
        return 'Sign in';
    }
  });

  readonly authForm = this.fb.nonNullable.group({
    name: [''],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8)]],
    token: [''],
  });

  constructor() {
    if (this.router.url.includes('/register')) {
      this.mode.set('register');
    }

    if (this.router.url.includes('/forgot-password')) {
      this.mode.set('forgot');
    }
  }

  setMode(mode: AuthMode): void {
    this.mode.set(mode);
    this.error.set('');
    this.message.set('');
    this.resetToken.set('');
  }

  submit(): void {
    this.error.set('');
    this.message.set('');

    if (this.mode() === 'forgot') {
      this.submitForgotPassword();
      return;
    }

    if (this.mode() === 'reset') {
      this.submitResetPassword();
      return;
    }

    if (this.authForm.invalid || (this.mode() === 'register' && !this.authForm.value.name?.trim())) {
      this.error.set('Please fill all required fields correctly.');
      return;
    }

    this.loading.set(true);
    const value = this.authForm.getRawValue();
    const request =
      this.mode() === 'register'
        ? this.authService.register({
            name: value.name,
            email: value.email,
            password: value.password,
          })
        : this.authService.login({
            email: value.email,
            password: value.password,
          });

    request.subscribe({
      next: () => void this.router.navigateByUrl('/profile'),
      error: (err) => this.handleError(err),
      complete: () => this.loading.set(false),
    });
  }

  private submitForgotPassword(): void {
    const email = this.authForm.getRawValue().email;

    if (!email) {
      this.error.set('Email is required.');
      return;
    }

    this.loading.set(true);
    this.authService.forgotPassword(email).subscribe({
      next: (response) => {
        this.resetToken.set(response.resetToken);
        this.authForm.patchValue({ token: response.resetToken });
        this.message.set('Reset token generated. Use it below to set a new password.');
        this.mode.set('reset');
      },
      error: (err) => this.handleError(err),
      complete: () => this.loading.set(false),
    });
  }

  private submitResetPassword(): void {
    const value = this.authForm.getRawValue();

    if (!value.token || !value.password || value.password.length < 8) {
      this.error.set('Reset token and a password with at least 8 characters are required.');
      return;
    }

    this.loading.set(true);
    this.authService.resetPassword({ token: value.token, password: value.password }).subscribe({
      next: () => void this.router.navigateByUrl('/profile'),
      error: (err) => this.handleError(err),
      complete: () => this.loading.set(false),
    });
  }

  private handleError(err: unknown): void {
    const message =
      typeof err === 'object' &&
      err !== null &&
      'error' in err &&
      typeof err.error === 'object' &&
      err.error !== null &&
      'message' in err.error
        ? String(err.error.message)
        : 'Request failed. Please try again.';

    this.error.set(message);
    this.loading.set(false);
  }
}
