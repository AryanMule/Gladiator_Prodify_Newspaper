# Newspaper preview and PDF

The newspaper and Export Preview both render the same React issue component in `frontend/src/components/NewspaperIssue.jsx`. They share the masthead, role scope, editorial sections, metrics, and charts. Print styles keep those elements and hide app controls. They use landscape pages and start each edition on a new page when exporting all three.

From the newspaper, choose **Export PDF**. Select Past, Current, Next, or All editions, adjust the date, team, and sprint if applicable, and choose **Save as PDF**. Select Save as PDF in the browser's print dialog. Enable background graphics if your browser has that option so chart colors and background accents are preserved.

The preview uses the same authenticated reporting requests as the newspaper. The Scrum Master team selector stays scoped by the API. Additional measures and source freshness are included in the preview. Comparison figures can be included for the Past and Current editions. Evidence drawers remain available in the interactive newspaper.

The former HTML download endpoint is retired. The sample HTML files in `examples/exports/` are historical examples from the earlier template and are not used by the app.
