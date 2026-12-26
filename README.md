# ReviewSense frontend

The reduced ReviewSense web app is an Angular 22 standalone frontend for managing review workspaces and exploring imported customer feedback. It uses the Spring Boot API for all user, workspace, dataset, product, review, and dashboard data.

## Features

- Register and sign in; authenticated routes restore the current user from the saved JWT.
- Store the access token in browser `localStorage`, attach it as a bearer token, and clear the session on an API `401`.
- Create, edit, list, and delete workspaces.
- Upload CSV datasets, edit the column mapping, start processing, and poll queued/processing datasets for their final status and counts.
- View dashboard totals, sentiment, product review counts, rating distribution, recent review activity, and top-rated reviews using data returned by the backend.
- View your account identity, database-backed workspace/dataset/review/analysis counts, and configured MINIO or local file-storage provider on the profile page.
- Browse and filter paginated reviews, and open a review to see available sentiment and aspect analysis.
- Loading, empty, and request-error states throughout the app.

## Structure

```text
src/
  app/
    api.service.ts              Typed calls to the Spring Boot API
    auth.service.ts             JWT persistence and current-user state
    auth.interceptor.ts         Bearer header and 401 session handling
    auth.guard.ts               Protected-route check and user restoration
    models.ts                   API response/request types
    app.routes.ts               Standalone application routes
    dashboard.*                 Workspace analytics and charts
    profile-page.*              Account identity, stored-record counts, and storage provider
    workspaces-page.*           Workspace CRUD
    workspace-detail-page.*     CSV upload, mapping, datasets, and polling
    reviews-page.*              Review list, filters, pagination, and detail
  environments/environment.ts   API base URL
```

## API endpoints used

All paths below are relative to `/api/v1`. The frontend calls only endpoints implemented by the backend.

| Method | Path | Purpose |
| --- | --- | --- |
| `POST` | `/auth/register` | Register; response is `{ "token": "...", "user": { "id", "firstName", "lastName", "email" } }`. |
| `POST` | `/auth/login` | Sign in with email and password; returns the same token/user response. |
| `GET` | `/users/me` | Restore and validate the user for a saved access token. |
| `GET` | `/users/me/summary` | Load the signed-in user's identity, workspace/dataset/review/analysis counts, and storage provider. |
| `GET` | `/workspaces` | List the signed-in user's workspaces. |
| `POST` | `/workspaces` | Create a workspace (`name`, optional `description`). |
| `GET` | `/workspaces/{workspaceId}` | Load one workspace. |
| `PUT` | `/workspaces/{workspaceId}` | Update a workspace. |
| `DELETE` | `/workspaces/{workspaceId}` | Delete a workspace. |
| `POST` | `/workspaces/{workspaceId}/datasets` | Upload a CSV as multipart field `file`; optional `name`. |
| `GET` | `/workspaces/{workspaceId}/datasets` | List datasets for a workspace. |
| `GET` | `/datasets/{datasetId}` | Refresh dataset status while processing. |
| `PUT` | `/datasets/{datasetId}/mapping` | Save `{ "mapping": { "CSV header": "reviewText" } }`. Supported targets: `reviewText`, `rating`, `reviewDate`, `externalId`, `language`, `productName`. |
| `POST` | `/datasets/{datasetId}/process` | Start asynchronous dataset processing. |
| `GET` | `/workspaces/{workspaceId}/products` | Read product names and review counts for the dashboard. |
| `GET` | `/workspaces/{workspaceId}/dashboard/overview` | Read total/analyzed review counts, average rating, sentiment breakdown, and recent reviews. |
| `GET` | `/reviews?workspaceId=…` | Read paginated reviews; the UI also uses supported `minRating`/`maxRating`, `page`, `size`, and `sort` parameters for filters and dashboard charts. |
| `GET` | `/reviews/{reviewId}?workspaceId=…` | Load a review and its available analysis details. |

The current backend exposes dashboard overview rather than separate dashboard-by-product, by-rating, trend, or top-review routes. The frontend builds those visualizations from the supported product and review endpoints; its activity chart is based on the latest 100 reviews returned by the review list endpoint.

## Configuration

`src/environments/environment.ts` defines `apiUrl` (default: `/api/v1`). For local development, `proxy.conf.json` forwards `/api` to `http://localhost:8080`. Change the proxy target to match your backend address, or set `apiUrl` to an absolute API base URL for a separately hosted frontend.

The API must allow the frontend origin when using a direct cross-origin URL. No refresh token or refresh endpoint is assumed.

## Run locally

Requirements: Node.js/npm and a running ReviewSense Spring Boot backend.

```bash
npm install
npm start
```

Open [http://localhost:4200](http://localhost:4200). To create a production build:

```bash
npm run build
```

## Demo

1. Register with a valid email and a password of at least 12 characters, or sign in with an existing backend account.
2. Create a workspace.
3. Upload a `.csv` file such as:

   ```csv
   productName,rating,reviewDate,reviewText
   Trail Bottle,5,2026-03-15,"Keeps drinks cold all day."
   Trail Bottle,2,2026-03-16,"The lid leaked in my backpack."
   ```

4. Confirm or adjust the detected column mapping, save it, and process the dataset.
5. View dashboard charts and open Reviews to filter, paginate, and inspect analysis.

## Assumptions

- The backend auth response is exactly `{ token, user: { id, firstName, lastName, email } }` for both registration and login. Registration accepts the backend's `firstName`, `lastName`, `fullName`, `email`, and `password` fields.
- The backend currently issues an access token only and has no logout endpoint. Logging out therefore clears the browser session locally; invalid/expired tokens are cleared after a `401`.
- Dataset uploads are CSV-only. A `reviewText` mapping is required before processing; processing is asynchronous and reports `QUEUED`, `PROCESSING`, `COMPLETED`, or `FAILED`.
- The existing dashboard overview returns at most five recent reviews. Product counts come from the products endpoint; exact rating totals, recent activity, and top-rated reviews are queried through the supported paginated/filterable reviews endpoint.
- Chart rendering is implemented with lightweight HTML/CSS and uses no chart library or fabricated sample values.
