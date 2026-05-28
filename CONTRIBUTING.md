# Contributing

Run the checks before opening a pull request:

```bash
npm test
npm run validate
```

When changing Bubble actions:

- Keep credential access server-side.
- Update `bubble/plugin-blueprint.json`.
- Update setup docs if action inputs or return fields change.
- Add tests for request payloads and webhook verification behavior.

