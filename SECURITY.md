# Security Policy

## Reporting a Vulnerability

`bullmodel-mcp` runs locally as a read-only `stdio` Model Context Protocol server with zero runtime dependencies, zero telemetry, and zero stored credentials. It only reads public model pricing metadata from `https://www.bullmodel.com/assets/price-compare.json` (with an automatic offline fallback to `src/snapshot.json`).

If you discover a security issue or vulnerability in `bullmodel-mcp`, please report it privately using one of the following channels:

- **Email**: `system@bullmodel.com` (please include `[Security] bullmodel-mcp` in the subject line)
- **GitHub Security Advisories**: Open a private advisory on `https://github.com/BullModel/bullmodel-mcp/security/advisories/new`

Please do not disclose unpatched vulnerabilities in public issues. We aim to acknowledge reports within 48 hours and release a fix promptly once verified.
