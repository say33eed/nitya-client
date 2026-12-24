'use client';

import { createAuthClient } from 'better-auth/react';
import { inferAdditionalFields } from 'better-auth/client/plugins';

export const authClient = createAuthClient({
  basePath: '/api/auth',
  fetchOptions: { credentials: 'same-origin' },
  plugins: [
    inferAdditionalFields({
      user: {
        requestedRole: { type: 'string', required: false },
        role: { type: 'string', required: false, input: false },
        blocked: { type: 'boolean', required: false, input: false },
        active: { type: 'boolean', required: false, input: false },
        storeId: { type: 'string', required: false, input: false },
      },
    }),
  ],
});
