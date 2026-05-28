# Bubble Setup

## Plugin Editor

1. Create a new Bubble plugin named `MakePay`.
2. Set the plugin API version to 4.
3. Add the private shared keys from `bubble/plugin-blueprint.json`.
4. Create each action listed in the blueprint.
5. Paste the corresponding source file into the action code editor.
6. For server-side actions, expose the return fields shown in the action source.

## Recommended Workflows

Create payment link:

1. User clicks a pay button.
2. Workflow runs `Create payment link`.
3. Save `uid` to the Bubble order record.
4. Run `Open checkout` with `checkout_url`.

Webhook verification:

1. Enable Bubble backend workflows.
2. Create a backend endpoint for MakePay events.
3. Pass the raw request body and `X-MakePay-Signature` header to
   `Verify webhook signature`.
4. If `valid` is true, look up the order by `payment_link_uid` and update the
   order state.

## API Connector Alternative

Bubble's API Connector can also call MakePay endpoints as actions. Store
`X-MakeCrypto-Key-Id` and `X-MakeCrypto-Key-Secret` as private shared headers.
Do not expose these values as page inputs or reusable element properties.

