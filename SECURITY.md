# Security Policy

## Supported Versions

Security fixes are provided for the latest released version of SkyPeek Desktop.

| Version | Supported |
| --- | --- |
| Latest release | Yes |
| Older releases | No |

We recommend using the most recent MSI installer from the GitHub Releases page.

## Reporting a Vulnerability

Please report security vulnerabilities privately using GitHub's **Private vulnerability reporting** feature for this repository.

Do not open a public GitHub issue for a suspected vulnerability.

When reporting, include:

- A clear description of the issue
- The affected SkyPeek Desktop version
- Steps to reproduce the issue
- Any proof of concept or relevant logs
- The potential impact
- Suggested remediation, if available

Do not access, modify, or delete another user's data. Do not test vulnerabilities against production services without explicit permission.

## Response Expectations

We aim to:

- Acknowledge a report within 5 business days
- Assess severity and impact within 10 business days
- Provide an update at least every 10 business days while an issue is under investigation
- Coordinate disclosure and release a fix when available

Timelines may vary depending on severity, reproducibility, and the complexity of the fix.

## Security Scope

Security reports may include:

- Remote code execution or arbitrary code execution
- Authentication or session bypass
- Unsafe navigation or external-link handling
- Notification permission abuse
- Location/geolocation permission abuse
- Unsafe Electron configuration
- Data exposure or unintended data access
- Vulnerabilities in the desktop wrapper or MSI installer
- Dependency vulnerabilities that affect SkyPeek Desktop

The desktop app is a wrapper for the SkyPeek Weather web application. Vulnerabilities in the hosted web service should be reported through the appropriate SkyPeek security channel rather than as a desktop-wrapper issue.

## Security Practices

SkyPeek Desktop uses:

- Context isolation for renderer content
- Node.js integration disabled in application windows
- Restricted navigation to approved hosts
- Trusted-origin checks for notification and geolocation permissions
- A single-instance application lock
- Firebase push notification handling through a context-isolated preload bridge

Location access is limited to trusted SkyPeek origins. It remains subject to the operating system's Location services and app-location settings.

## Disclosure

Please keep vulnerability details confidential until a fix is available and disclosure has been coordinated. We will credit reporters when appropriate, unless they request anonymity.
