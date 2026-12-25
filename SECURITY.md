# Security Policy

## Reporting a Vulnerability

If you discover a security vulnerability in **Smart Notes**, please do **not** open a public issue.

Instead, report it privately via GitHub Security Advisories:
1. Go to the **Security** tab of this repository.
2. Select **Advisories** -> **Report a vulnerability**.

Or contact the maintainer at `contact@voidness.dev` with:
- A clear description of the vulnerability and its potential impact.
- Steps to reproduce or a minimal proof of concept.
- Any suggested remediation (optional).

## Security Controls

This repository enforces automated defense-in-depth checks on every Pull Request and on a weekly schedule:

- **Secret Scanning:** GitHub Secret Scanning + Push Protection, Gitleaks (full git history), and TruffleHog (verified secrets).
- **SAST:** GitHub CodeQL (`javascript-typescript`, `security-extended`) and Semgrep (TypeScript, Next.js, OWASP Top 10, secrets).
- **Dependency & Supply Chain:** `pnpm audit --audit-level=high`, Trivy filesystem scan, GitHub Dependency Review, and weekly Dependabot updates.
- **Application Controls:**
  - Server-side Zod input validation and strict `sanitize-html` allowlisting.
  - Authentication, authorization, and blocked-account enforcement inside Server Actions.
  - Security headers (CSP, HSTS, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`).
  - Zero `dangerouslySetInnerHTML` rendering of untrusted or AI-generated content.
