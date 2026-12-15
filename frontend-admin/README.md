# Content editor

This Angular application manages portfolio content and visitor reports. Follow [local setup](../docs/development.md#start-the-editor) to run it separately from the public site. Production uses the `/admin/` base path.

Start with [routes](src/app/app.routes.ts) and [feature components](src/app/features/). Test changes in English and Persian. For reporting changes, verify [counting rules](../docs/analytics.md), empty periods and historical views without identifiers.

Use the [development checks](../docs/development.md#checks). A rebuild request can update the live site when configured. Leave the rebuild token unset for local work.
