# Contributing to Barakah

Thank you for your interest in contributing to Barakah! We welcome contributions from the community. This document provides guidelines and instructions for contributing.

## Getting Started

### Prerequisites

- Node.js (v16 or higher)
- npm or yarn
- Git

### Setting Up Your Development Environment

1. Fork the repository
2. Clone your fork:
   ```bash
   git clone https://github.com/your-username/barakah.git
   cd barakah
   ```
3. Add upstream remote:
   ```bash
   git remote add upstream https://github.com/sany2k8/barakah.git
   ```
4. Install dependencies:
   ```bash
   npm install
   ```
5. Create a new branch for your feature:
   ```bash
   git checkout -b feat/your-feature-name
   ```

## Development Workflow

### Making Changes

1. Make your changes following the code style guidelines
2. Test your changes thoroughly
3. Commit your changes with clear, descriptive messages:
   ```bash
   git commit -m "feat: add new feature description"
   ```

### Code Style

- Follow TypeScript best practices
- Use meaningful variable and function names
- Add comments for complex logic
- Format code using Prettier (automatic on commit)
- Ensure no linting errors: `npm run lint`

### Testing

- Write tests for new features
- Ensure all tests pass: `npm test`
- Maintain or improve code coverage

## Submitting Changes

### Pull Request Process

1. Push your branch to your fork
2. Create a Pull Request against the main repository
3. Fill out the PR template completely
4. Link any related issues
5. Wait for code review and CI checks to pass
6. Address any requested changes
7. Your PR will be merged once approved

### PR Guidelines

- Keep PRs focused on a single feature or fix
- Write clear, descriptive titles and descriptions
- Reference related issues using `#issue-number`
- Include before/after screenshots for UI changes
- Update documentation as needed

## Reporting Bugs

### Before Reporting

- Check existing issues to avoid duplicates
- Ensure you're using the latest version
- Try to reproduce the issue consistently

### Bug Report Template

When reporting a bug, please include:

- **Title**: Clear, descriptive title
- **Description**: Detailed description of the issue
- **Steps to Reproduce**: Clear steps to reproduce
- **Expected Behavior**: What should happen
- **Actual Behavior**: What actually happens
- **Environment**: OS, browser, Node version, etc.
- **Attachments**: Screenshots, logs, or error messages

## Requesting Features

When requesting a feature:

- Use a clear, descriptive title
- Provide a detailed description of the feature
- Explain the use case and benefits
- Include any relevant examples or mockups

## Commit Message Guidelines

We follow conventional commits:

- `feat:` A new feature
- `fix:` A bug fix
- `docs:` Documentation changes
- `style:` Code style changes (formatting, etc.)
- `refactor:` Code refactoring
- `perf:` Performance improvements
- `test:` Test additions or changes
- `chore:` Build process, dependencies, etc.

Example: `feat: add daily reminder notifications`

## Code of Conduct

This project adheres to the [Contributor Covenant Code of Conduct](CODE_OF_CONDUCT.md). By participating, you are expected to uphold this code.

## Questions?

Feel free to reach out to the maintainers at sany2k8@gmail.com or create a discussion in the repository.

Thank you for contributing to Barakah!