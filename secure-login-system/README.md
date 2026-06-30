# 🔐 Secure Login System

A production-ready, full-stack authentication system built with **Node.js, Express, MySQL, and Bootstrap 5**. Implements industry-standard security practices: bcrypt password hashing, CSRF protection, rate limiting, account lockout, audit logging, and optional Google Authenticator (TOTP) two-factor authentication.

---

## ✨ Features

- User registration with full validation & email verification
- Login via email **or** username, with "Remember Me"
- Bcrypt password hashing (never stored in plain text)
- Forgot/reset password flow with time-limited (15 min) tokens
- Protected dashboard (session-gated) showing user info & recent activity
- Account lockout after repeated failed login attempts
- Optional Two-Factor Authentication (TOTP) via Google Authenticator
- Audit logging of login attempts, lockouts, logouts
- CSRF protection, Helmet security headers, XSS sanitization, SQL-injection-safe queries
- Rate limiting on login, registration, and password-reset endpoints
- MVC folder structure, fully commented, async/await throughout

---

## 🧱 Tech Stack

| Layer          | Technology                          |
|----------------|--------------------------------------|
| Frontend       | HTML, CSS, Bootstrap 5, EJS, vanilla JS |
| Backend        | Node.js + Express.js                 |
| Database       | MySQL (via `mysql2`)                 |
| Sessions       | `express-session` + `express-mysql-session` |
| Hashing        | bcrypt                               |
| Validation     | express-validator                    |
| Security       | helmet, csurf, cors, xss-clean, express-rate-limit |
| 2FA            | speakeasy + qrcode                   |
| Email          | nodemailer (console fallback in dev) |

---

## 📁 Folder Structure

```
secure-login-system/
├── config/          # DB, session, mailer configuration
├── controllers/      # Route handler logic
├── middleware/        # Auth guard, validators, security, rate limiting
├── models/            # MySQL data access (prepared statements)
├── routes/             # Express routers
├── services/            # Business logic (auth, 2FA)
├── utils/                # Helpers (tokens, password policy, async wrapper)
├── public/                # Static assets (css, js, images)
├── views/                  # EJS templates
├── database/                # SQL schema
├── app.js                    # App entry point
├── package.json
└── .env.example
```

---

## 🚀 Installation Guide

### 1. Prerequisites
- Node.js 18+
- MySQL 8+ (or MariaDB 10.5+)

### 2. Clone & install dependencies
```bash
cd secure-login-system
npm install
```

### 3. Set up the database
```bash
mysql -u root -p < database/schema.sql
```
This creates the `secure_login_db` database with the `users`, `password_reset_tokens`, `audit_logs`, and `sessions` tables.

### 4. Configure environment variables
```bash
cp .env.example .env
```
Edit `.env` and fill in your MySQL credentials and a strong `SESSION_SECRET` (e.g. `openssl rand -hex 32`). SMTP settings are optional in development — if omitted, emails are printed to the console instead of sent.

### 5. Run the app
```bash
npm run dev    # with nodemon (auto-restart)
# or
npm start
```
Visit **http://localhost:3000**

---

## 🔑 Environment Variables

| Variable                          | Description                                   |
|-----------------------------------|------------------------------------------------|
| `PORT`                            | App port (default 3000)                       |
| `APP_URL`                         | Base URL used in emails/links                 |
| `DB_HOST/PORT/USER/PASSWORD/NAME` | MySQL connection details                      |
| `SESSION_SECRET`                  | Secret used to sign session cookies           |
| `SESSION_MAX_AGE_MS`              | Session timeout (ms)                          |
| `BCRYPT_SALT_ROUNDS`              | bcrypt cost factor (default 12)               |
| `MAX_FAILED_LOGIN_ATTEMPTS`       | Attempts before lockout (default 5)           |
| `ACCOUNT_LOCK_TIME_MS`            | Lockout duration (default 15 min)             |
| `PASSWORD_RESET_TOKEN_EXPIRY_MS`  | Reset token lifetime (default 15 min)         |
| `SMTP_*`, `EMAIL_FROM`            | Email delivery configuration                  |

---

## 🔐 How Authentication Works

1. **Register** → password is hashed with `bcrypt.hash()` (cost factor from `.env`) before being stored; a verification token is emailed.
2. **Login** → `bcrypt.compare()` checks the submitted password against the stored hash. Failures increment `failed_attempts`; after `MAX_FAILED_LOGIN_ATTEMPTS`, the account is locked for `ACCOUNT_LOCK_TIME_MS`. Generic error messages prevent user enumeration.
3. **Session** → on success, the session is regenerated (prevents session fixation) and `userId` is stored server-side; the session itself lives in MySQL via `express-mysql-session`.
4. **2FA (optional)** → if enabled, login pauses at a pending state (`pending2faUserId` in session) until a valid TOTP code is verified via `speakeasy`.
5. **Forgot Password** → a cryptographically random token (`crypto.randomBytes`) is stored with a 15-minute expiry; resetting hashes and replaces the password and invalidates the token.
6. **Logout** → `req.session.destroy()` fully removes the session from the store and clears the cookie.

---

## 🛡️ Security Measures Implemented

- **Password hashing**: bcrypt with configurable salt rounds
- **SQL Injection prevention**: all queries use parameterized placeholders (`mysql2` prepared statements)
- **XSS protection**: `xss-clean` input sanitization + Helmet CSP + EJS auto-escaping
- **CSRF protection**: `csurf` token required on every state-changing form
- **Helmet**: secure HTTP headers (CSP, X-Frame-Options, HSTS, etc.)
- **Rate limiting**: per-IP limits on login, registration, and forgot-password endpoints
- **Secure cookies**: `httpOnly`, `sameSite: lax`, `secure` in production
- **Session timeout**: sliding expiration (`rolling: true`) + configurable max age
- **Account lockout**: temporary lock after repeated failed logins
- **Audit logging**: every login attempt, lockout, and logout is recorded with IP + user agent
- **Input validation**: `express-validator` rules on every form, both client- and server-side

---

## 🌐 API / Route Reference

| Method | Route                  | Description                          | Auth required |
|--------|-------------------------|----------------------------------------|----------------|
| GET    | `/`                     | Home page                            | No             |
| GET/POST | `/register`            | Registration form & handler          | No             |
| GET/POST | `/login`                | Login form & handler                 | No             |
| POST   | `/logout`                | Destroy session                      | Yes            |
| GET    | `/verify-email/:token`   | Verify email address                 | No             |
| GET/POST | `/forgot-password`      | Request password reset               | No             |
| GET/POST | `/reset-password/:token`| Reset password with token            | No             |
| GET/POST | `/2fa/verify`            | Verify OTP during login              | Pending login  |
| GET    | `/dashboard`             | User dashboard                       | Yes            |
| GET/POST | `/2fa/setup`             | Enable 2FA (show QR / confirm)       | Yes            |
| POST   | `/2fa/disable`           | Disable 2FA                          | Yes            |

---

## 🧪 Testing Instructions

1. **Register** a new account at `/register` — check your terminal for the verification email (dev mode logs it to console).
2. Visit the verification link printed in the console, then **log in** at `/login`.
3. Try logging in with a wrong password **5 times** — confirm the account locks for 15 minutes.
4. Test **forgot password**: request a reset, copy the link from the console output, and set a new password.
5. From the dashboard, click **Enable 2FA**, scan the QR code with Google Authenticator, and confirm with a 6-digit code.
6. Log out and log back in — you should be prompted for the 2FA code.
7. Inspect the `audit_logs` table to confirm login attempts are being recorded.

---

## 📦 Deliverables Checklist

- ✅ Complete MVC source code
- ✅ SQL schema (`database/schema.sql`)
- ✅ `package.json` with all dependencies
- ✅ `.env.example`
- ✅ All frontend pages (Home, Register, Login, Dashboard, Forgot/Reset Password, 2FA, 404, Error)
- ✅ Backend API & middleware
- ✅ Session handling, CSRF, rate limiting, audit logging
- ✅ Optional 2FA implementation

---

## ⚠️ Notes for Production Deployment

- Set `NODE_ENV=production` so secure cookies are enforced over HTTPS.
- Use a real SMTP provider (SendGrid, SES, etc.) for verification/reset emails.
- Run behind a reverse proxy (Nginx) with TLS termination.
- Rotate `SESSION_SECRET` and store secrets in a secure vault, not in source control.
