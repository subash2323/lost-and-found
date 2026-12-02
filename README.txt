# FindIt — Upgraded Lost & Found Portal

## Run the project
1. Extract `FindIt_Upgraded.zip`.
2. Keep `index.html`, `style.css`, and `script.js` in the same folder.
3. Open `index.html` in Chrome (or use VS Code Live Server).

## Features
- Responsive updated UI for desktop, tablet, and mobile
- Create Lost and Found reports
- Optional item photo upload (images are resized/compressed in the browser)
- Search by item name, category, location, description, or status
- All / Lost / Found filters
- Sort newest, oldest, or name A–Z
- View report details in a dialog
- Delete a report with confirmation
- Browser localStorage persistence
- Summary counts and empty state

## Important limitations
This is a frontend-only project. Reports and photos are saved only in the current browser on the current device. They are not shared with other users or synced online. Clearing browser site data can remove saved reports. For a real public portal, connect a backend, database, authentication, and server-side image storage.

## Existing sample items
The starter HTML had two static sample cards. This upgraded version uses the dynamic report list instead. To add sample data, submit reports through the form.
