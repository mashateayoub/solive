import { createApiReference } from '@scalar/api-reference';
import '@scalar/api-reference/style.css';
import openapi from '../../api/openapi.json';
import conventions from '../guides/conventions.md?raw';
import demarrage from '../guides/demarrage.md?raw';
import erreurs from '../guides/erreurs.md?raw';
import roles from '../guides/roles-et-regles.md?raw';

// Scalar shows the description as the introduction and lists its headings in the sidebar.
const description = [demarrage, conventions, roles, erreurs].join('\n\n');

createApiReference('#app', {
  content: {
    ...openapi,
    info: { ...openapi.info, description },
    // Without it, the examples would point at the portal's own address.
    servers: [{ url: 'http://localhost:3001' }],
  },
  // Read-only: no way to send a request from the portal, and nothing sent to third parties.
  hideTestRequestButton: true,
  hideClientButton: true,
  showDeveloperTools: 'never',
  agent: { disabled: true },
  telemetry: false,
  withDefaultFonts: false,
  defaultHttpClient: { targetKey: 'js', clientKey: 'fetch' },
});
