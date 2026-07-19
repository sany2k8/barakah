# Security Policy

## Supported Versions

Currently, the following versions of Barakah are supported with security updates:

| Version | Supported          |
| ------- | ------------------ |
| Latest  | :white_check_mark: |
| < 1.0   | :x:                |

## Reporting a Vulnerability

The Barakah team takes security very seriously. If you believe you have found a security vulnerability in Barakah, please report it to us responsibly.

### How to Report

**Do not open a public GitHub issue for security vulnerabilities.**

Instead, please email your report to:

📧 **sany2k8@gmail.com**

Please include:

1. **Description**: A clear description of the vulnerability
2. **Location**: Where in the code the vulnerability exists
3. **Severity**: Your assessment of the severity (Critical, High, Medium, Low)
4. **Proof of Concept**: Steps to reproduce or a proof of concept
5. **Impact**: Potential impact of the vulnerability
6. **Suggested Fix**: If you have one (optional)

### What to Expect

When you report a security issue:

1. You will receive an acknowledgment within 24-48 hours
2. We will investigate the issue promptly
3. We will provide you with updates on our progress
4. We will work on a fix and release a security update
5. We will credit you for the discovery (unless you prefer anonymity)

### Security Best Practices

When using Barakah:

1. **Keep Dependencies Updated**: Regularly update npm dependencies
   ```bash
   npm outdated
   npm update
   ```

2. **Use HTTPS**: Always use HTTPS when transmitting sensitive data

3. **Environment Variables**: Never commit sensitive information
   - Use `.env.local` for local configuration
   - Add `.env*.local` to `.gitignore`

4. **Authentication**: 
   - Use strong, unique passwords
   - Enable two-factor authentication on GitHub
   - Never share API keys or tokens

5. **Code Review**: All code changes go through peer review before merging

6. **Dependency Scanning**: We use tools to scan for known vulnerabilities

### Vulnerability Disclosure Timeline

We follow a responsible disclosure timeline:

- **Day 0**: Vulnerability reported
- **Day 1-2**: Initial assessment and acknowledgment
- **Day 3-14**: Investigation and patch development
- **Day 15**: Security update released
- **Day 30**: Public disclosure (after a reasonable embargo period)

### Security Updates

Security updates will be:

- Released as patch versions (e.g., 1.0.1)
- Announced on the GitHub releases page
- Documented in release notes
- Applied promptly to the main branch

## Dependencies

We regularly audit our dependencies for security vulnerabilities:

```bash
npm audit
```

To fix vulnerabilities:

```bash
npm audit fix
```

## Additional Resources

- [OWASP Security Guidelines](https://owasp.org/)
- [Node.js Security Best Practices](https://nodejs.org/en/docs/guides/security/)
- [GitHub Security Features](https://github.com/features/security)

## Contact

For security inquiries:

- **Email**: sany2k8@gmail.com
- **GitHub**: [@sany2k8](https://github.com/sany2k8)

Thank you for helping keep Barakah secure!