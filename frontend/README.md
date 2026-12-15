# Papertrail frontend

## Run locally

From this directory, install dependencies and start the Vite development server:

```sh
npm install
npm run dev
```

The frontend sends authentication requests to the backend API. Configure its
base URL with `VITE_API_URL` in a `.env` file in this directory:

```env
VITE_API_URL=http://localhost:5000/api
```

The value should include the API prefix (`/api`); authentication requests are
sent to `/auth/signup` and `/auth/login`, and note requests use `/notes` and
`/notes/:id` relative to that URL. If unset, the frontend uses
`http://localhost:5000/api`.

The current backend checkout does not include the Notes routes. The frontend
expects `GET /notes` to return either a note array or `{ "notes": [...] }`,
and detail/create/update responses to return either a note object or
`{ "note": { ... } }`. Note records are read using `id`, `title`, `content`,
`created_at`, and `updated_at`. Confirm these shapes against backend PR #4
after it is merged; the frontend adapter is in `src/services/notesService.js`.

Vite reads environment variables when it starts, so restart the dev server
after changing `.env`.
