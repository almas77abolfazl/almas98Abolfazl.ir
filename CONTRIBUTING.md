# Contributing

Check [open issues](https://github.com/almas77abolfazl/almas98Abolfazl.ir/issues) before starting a large change. Use [private reporting](SECURITY.md) for security issues.

1. Fork the repository, create a focused branch from main and follow [local setup](docs/development.md).
2. Keep changes scoped to the issue. Each app has its own npm lockfile. Include tests for behavior changes and update relevant [documentation](docs/architecture.md).
3. Run the [checks](docs/development.md#checks) for affected apps. For UI work, check English and Persian, light and dark themes, keyboard navigation and narrow screens.
4. Open a pull request describing the user-visible result, verification steps and any database or deployment impact. Use synthetic data for screenshots and examples.

Keep environment files, private messages, analytics exports, dumps and uploaded media out of commits. Never point development scripts at production.
