// public/js/main.js
// Lightweight client-side validation to complement server-side validation.
// NOTE: Server-side validation is the source of truth for security;
// this only improves UX with immediate feedback.

document.addEventListener('DOMContentLoaded', () => {
  const passwordInput = document.getElementById('password');
  const confirmInput = document.getElementById('confirmPassword');
  const strengthHint = document.getElementById('passwordHint');

  const strongRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[\W_]).{8,64}$/;

  if (passwordInput && strengthHint) {
    passwordInput.addEventListener('input', () => {
      if (strongRegex.test(passwordInput.value)) {
        strengthHint.textContent = 'Strong password ✓';
        strengthHint.className = 'form-text text-success';
      } else {
        strengthHint.textContent =
          'Min 8 characters, with uppercase, lowercase, number & special character.';
        strengthHint.className = 'form-text text-muted';
      }
    });
  }

  if (confirmInput && passwordInput) {
    confirmInput.addEventListener('input', () => {
      if (confirmInput.value && confirmInput.value !== passwordInput.value) {
        confirmInput.setCustomValidity('Passwords do not match');
      } else {
        confirmInput.setCustomValidity('');
      }
    });
  }

  // Auto-dismiss alerts after 6 seconds
  document.querySelectorAll('.alert').forEach((alertEl) => {
    setTimeout(() => {
      const bsAlert = bootstrap.Alert.getOrCreateInstance(alertEl);
      bsAlert.close();
    }, 6000);
  });
});
