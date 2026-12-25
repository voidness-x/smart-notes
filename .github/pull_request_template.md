## Summary
<!-- Briefly describe what changed and why. -->

## Type of Change
- [ ] Feature
- [ ] Bug fix
- [ ] Security fix
- [ ] Refactor / cleanup
- [ ] CI/CD or infrastructure
- [ ] Documentation

## Security & Quality Checklist
- [ ] No secrets, tokens, or real URLs/credentials committed
- [ ] Inputs validated with Zod and HTML sanitized server-side
- [ ] Auth / role / blocked-user checks enforced in Server Actions
- [ ] `pnpm typecheck`, `pnpm lint`, `pnpm test`, and `pnpm build` pass locally
- [ ] `pnpm audit --audit-level=high` reports no High/Critical issues
- [ ] Database migrations are backwards-compatible and idempotent (if applicable)
- [ ] Custom subdomain (`smartnotes.voidness.dev`) & preview URLs handled via env config
