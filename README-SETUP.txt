PARNIKA BIRTHDAY INVITATION — NETLIFY PACKAGE

WHAT THIS PACKAGE DOES
- Keeps the invitation page in public/index.html.
- Submits RSVP data to Netlify Forms.
- Loads shared birthday blessings on the public wall (only display name and message are returned publicly).
- Protects the full host RSVP dashboard behind a password checked by a Netlify Function.
- Supports CSV export from the private dashboard.

REPOSITORY STRUCTURE
public/index.html
netlify/functions/rsvps.mjs
netlify.toml

1) UPDATE YOUR GITHUB REPOSITORY
Move the current root index.html into a folder named public, so it becomes public/index.html.
Add the netlify folder and netlify.toml from this package at the repository root.
Do not upload the contents of this ZIP into public; netlify.toml and netlify/functions must stay at the repository root.

2) CHECK NETLIFY BUILD SETTINGS
Netlify should read netlify.toml. The publish directory must be public. The functions directory must be netlify/functions. Leave the build command empty.
After pushing to GitHub, trigger a fresh deploy.

3) ADD THESE TWO ENVIRONMENT VARIABLES IN NETLIFY
Open: Project configuration > Environment variables > Add a variable.
A. NETLIFY_API_TOKEN = a Netlify Personal Access Token. Create it in Netlify User settings > Applications > Personal access tokens.
B. RSVP_DASHBOARD_PASSWORD = a long private password/passphrase known only to the hosts (use at least 20 characters).
Set both variables so they are available to Functions at runtime. Do not put either value in GitHub, HTML, JavaScript, or netlify.toml.
Netlify provides SITE_ID automatically to Functions.
After adding/changing variables, trigger a new deploy.

4) ENABLE NETLIFY FORM DETECTION
In the Netlify project, open Forms > Form detection and enable it. Then trigger a fresh deploy.
After deployment, open Forms and check that parnika-rsvp is detected. Submit one test RSVP.

5) EMAIL NOTIFICATIONS FOR EACH RSVP
In the Netlify project, go to Forms > Submission notifications > Add notification.
Choose the parnika-rsvp form, choose Email notification, enter the recipient email, and save.
If Netlify asks an address outside your Netlify team to confirm, open that mailbox and click the confirmation link. Notifications are sent for verified submissions.

6) TEST THE SITE
- Submit a test RSVP from the public page.
- Check Forms > parnika-rsvp > Submissions.
- Check the public Blessings Wall for the message (only messages with a non-empty blessing appear).
- Click RSVP Dashboard and enter RSVP_DASHBOARD_PASSWORD.
- Check counts and export CSV.

SECURITY NOTES
- The Netlify API token is used only inside the server-side Function. Never expose it in browser code.
- The public wall endpoint returns only guest display names and blessings. Full RSVP details require the host password.
- Use a strong host password. This is a simple shared-password gate for a private family event dashboard, not a full user-account system.
- The admin dashboard password is not saved in localStorage; it is cleared when the modal closes.

TROUBLESHOOTING
- If the form is missing: enable Form detection and redeploy after the HTML includes the Netlify form attributes.
- If the dashboard says server setup is incomplete: check NETLIFY_API_TOKEN and that it has Functions runtime scope; ensure a new deploy has completed.
- If the dashboard says the form is not detected: check that parnika-rsvp appears under Forms and submit one test response.
