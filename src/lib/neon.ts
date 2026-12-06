import { createClient } from '@neon/neon-js'

// Public client endpoints (safe to ship: access is enforced by sign-in + row level security in the database).
const AUTH_URL =
  import.meta.env.VITE_NEON_AUTH_URL ??
  'https://ep-patient-hill-ar2zmrav.neonauth.c-4.us-west-2.aws.neon.tech/neondb/auth'
const DATA_API_URL =
  import.meta.env.VITE_NEON_DATA_API_URL ??
  'https://ep-patient-hill-ar2zmrav.apirest.c-4.us-west-2.aws.neon.tech/neondb/rest/v1'

export const neon = createClient({ auth: { url: AUTH_URL }, dataApi: { url: DATA_API_URL } })
