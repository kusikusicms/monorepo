# Security Policy

## Supported versions

Only the latest `13.x` release (aligned with Laravel 13) receives security fixes.

| Version | Supported |
| ------- | --------- |
| 13.x    | Yes       |
| < 13    | No        |

## Reporting a vulnerability

**Please do not open a public issue for security vulnerabilities.**

Report them privately through GitHub: go to the [Security tab](https://github.com/kusikusicms/monorepo/security/advisories/new) of the [kusikusicms/monorepo](https://github.com/kusikusicms/monorepo) repository and choose **Report a vulnerability**. The split repositories (`kusikusicms/models`, `routes`, `media`, `admin`, `starter`) are read-only; always report in the monorepo.

Please include:

- the affected package and version,
- steps to reproduce or a proof of concept,
- the impact you expect.

You can expect an acknowledgement within a few days. Once a fix is ready we will release a patched version and publish a security advisory crediting the reporter, unless you prefer to stay anonymous.

## Automated checks

- **Pull requests**: dependency review blocks changes that add a dependency with a known vulnerability (`moderate` or higher).
- **`main`**: `composer audit` and `npm audit` check every lock file on each push and daily.
- **Releases**: the same audit must pass before publishing. A maintainer can override it only by choosing to, for an advisory that has no fix yet.
- Dependabot, CodeQL for the workflow files and OpenSSF Scorecard also run.
