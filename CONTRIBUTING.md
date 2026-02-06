# Contributing to Termix Skill

Thank you for your interest in contributing to Termix Skill! This document provides guidelines and instructions for contributing.

## Code of Conduct

Please be respectful and constructive in all interactions. We welcome contributors of all backgrounds and experience levels.

## How to Contribute

### Reporting Issues

- Use GitHub Issues to report bugs or suggest features
- Provide clear descriptions and reproduction steps
- Include relevant logs and screenshots if applicable

### Submitting Pull Requests

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Make your changes
4. Run tests (`npm test`)
5. Commit your changes (`git commit -m 'Add amazing feature'`)
6. Push to the branch (`git push origin feature/amazing-feature`)
7. Open a Pull Request

### Development Setup

```bash
# Clone the repository
git clone https://github.com/termix/termix-skill.git
cd termix-skill

# Install dependencies
npm install

# Copy environment file
cp .env.example .env

# Run in development mode
npm run dev
```

### Code Style

- Use TypeScript for all new code
- Follow existing code patterns
- Add JSDoc comments for public APIs
- Keep functions small and focused

### Adding New Skills

1. Create a new directory under `skills/`
2. Add `SKILL.md` with proper frontmatter
3. Include clear instructions and examples
4. Update `marketplace.json` if needed

### Adding New MCP Tools

1. Create tool files under `src/evm/modules/`
2. Follow the existing module structure:
   - `tools.ts` - Tool definitions
   - `prompts.ts` - AI guidance prompts
   - `index.ts` - Module registration
3. Register in `src/evm/index.ts`
4. Add tests for new functionality

### Testing

```bash
# Run all tests
npm test

# Run specific test file
npm test -- src/evm/modules/wallet/tools.test.ts
```

### Security Guidelines

- Never log or expose private keys
- Validate all user inputs
- Use safe defaults for slippage and fees
- Include appropriate warnings in tools

## Questions?

Open an issue or reach out to the maintainers.

## License

By contributing, you agree that your contributions will be licensed under the Apache 2.0 License.
