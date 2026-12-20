# MXM ONE

MAXIMUM Group’s digital asset and project management prototype. Use Mayang for the Master Admin demo, or choose a division account to exercise its permissions.

## Run locally

Install Node.js 20 or higher. The Sites deployment runs without npm or a build step:

```sh
node scripts/preview.mjs
```

Open http://127.0.0.1:4173. Run `node --test` for the data and permission tests. Run `node scripts/build-static.mjs` to copy the deployable workspace into `dist/`.

The optional Next.js host wraps the same buildless workspace, so it can use the Vercel Next.js preset. Run `npm install` then `npm run dev`. Run `npm run build` for the static Next.js export. The prototype requires no environment variables.

## Project layout

| Path | Responsibility |
| --- | --- |
| app/ | Next.js host and app metadata |
| public/workspace/app.js | Navigation, demo session, event handling, storage wiring |
| public/workspace/model.js | Seed data, record mutations, permissions, search, IndexedDB adapter |
| public/workspace/views.js | Dashboard, lists, filters, search, details and profile |
| public/workspace/forms.js | Asset and project editors, preview image preparation |
| public/workspace/ui.js | Shared controls, icons and language dictionary |
| public/workspace/style.css | Design tokens, component and responsive styles |
| scripts/ | Local preview and Sites packaging preparation |
| test/ | Data workflow, access control and search coverage |

## Data and behavior

The browser stores a versioned workspace snapshot in IndexedDB. Each mutation reads and writes in one transaction to keep counters and relationships consistent across tabs. The session, language and display preferences are stored separately in localStorage.

- Assets and projects have stable internal IDs and separate permanent display codes. Category and year counters survive archiving and deletion. Project codes use the year of creation. The code stays the same if the event date changes.
- Subcategories belong to one category. Their names are matched case-insensitively within that category.
- Project–asset links use internal IDs in a join collection. Custom assets belong to the project. Deletion removes join rows.
- Availability and unavailable quantity are derived from stock counts and the temporary-unavailability flag.
- The workspace stores resized JPG/PNG previews as WebP. Working files and documents use external links. Dashboard, default library, and default search omit archived records.
- Under the All search scope, asset filters affect the asset group and project filters affect the project group.
- Demo records and links are fictional. Sample images use Unsplash. Changes remain in the current browser and origin.

## Permissions

All six demo accounts can read assets and projects. Mayang can manage every asset and project. Division users can create, edit, archive, and restore their own assets. Set & Stage can create, edit, change status, and archive any project. Mayang can restore projects and permanently delete either record type. The mutation layer validates both the previous and proposed source division for asset writes.

## Database integration

Map the collections to users, categories, subcategories, assets, projects, custom_project_assets, project_assets, preview_images and counters tables. Give project_assets a composite primary key on project_id and asset_id. Use unique indexes on visible IDs and a case-insensitive unique index on category_id plus subcategory name. Allocate sequential codes inside the write transaction. Use authenticated server-side policies to enforce ownership and the action matrix. Put preview images in object storage and store their paths and display order on preview records. Point the storage adapter at those authenticated endpoints when replacing IndexedDB.

## GitHub and Vercel

Create a GitHub repository and push this source tree to its default branch. Add the remote as a separate Git remote when working from the Sites checkout. In Vercel, import the repository with the Next.js preset and use the repository root as the project root. Vercel runs the package build script. To publish the buildless experience on another static host, run `node scripts/build-static.mjs` and publish `dist/`.

The Sites package runs the vanilla JavaScript workspace directly. The optional Next.js host uses TypeScript, and the workspace uses its own shared CSS and inline icons.
