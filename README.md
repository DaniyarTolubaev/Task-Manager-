# Task Manager & Team Collaboration

A lightweight task manager built with HTML, CSS, vanilla JavaScript, and the Supabase REST API. Tasks are stored in Supabase so they remain available after reloading the page. The individual application requirements are implemented here; the team-contribution files are expected to arrive from another student in a pull request.

**Student ID:** `YOUR_VISTULA_STUDENT_ID` (replace this placeholder with your Vistula student ID)

## Technologies

- HTML5, CSS3, and vanilla JavaScript
- Supabase PostgreSQL and its REST API
- Git and GitHub
- GitHub Pages for static hosting

## Project structure

```text
.
├── index.html          # Main responsive application page
├── app.js              # Supabase configuration loading and task CRUD
├── style.css           # Responsive dashboard styles
├── config.json         # Supabase URL, publishable key, and table name
├── supabase-setup.sql  # Database table, grants, and demo RLS policies
└── README.md           # Setup and usage instructions
```

`contribution.html` and `contribution.json` are intentionally not included. Another student should add those files through a pull request.

## Set up Supabase

1. Sign in at [supabase.com](https://supabase.com/) and create a project. Save the project database password securely; it is not used by this frontend.
2. In the Supabase dashboard, open **SQL Editor**, create a query, paste in the contents of `supabase-setup.sql`, and run it.
3. In **Project Settings → API** (or **Data API** in the current dashboard), copy the **Project URL** and the **publishable key** (older projects may call this the `anon` key).
4. Put those two values in the root `config.json`, keeping the JSON structure and `tableName` unchanged:

   ```json
   {
     "supabaseUrl": "https://YOUR_PROJECT_ID.supabase.co",
     "supabasePublishableKey": "YOUR_PUBLISHABLE_KEY",
     "tableName": "tasks"
   }
   ```

The publishable/anon key is intended for browser use. **Never put a Supabase secret key, service-role key, or database password in this project.** The SQL policies allow unauthenticated public CRUD access. This is only suitable for a demonstration database containing test data, because anyone with the site and key can view, add, change, or delete its tasks. Do not store personal, confidential, or production data.

## Run locally

Because the page fetches `config.json`, open it through a local static web server rather than directly as a `file://` URL. From the project root, run either:

```sh
python3 -m http.server 8000
```

or, if Python 3 is unavailable, use another simple static file server. Then visit [http://localhost:8000](http://localhost:8000). No backend or frontend build step is required. Add valid Supabase settings first to use database operations; with placeholders, the page displays a configuration message.

## Deploy with GitHub Pages

1. Create a GitHub repository and push these project files to it.
2. In the repository, open **Settings → Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**, select the branch containing the project (usually `main`) and the `/ (root)` folder, then save.
4. Wait for GitHub Pages to finish publishing and open the URL it reports. The usual URL format is:

   `https://YOUR_GITHUB_USERNAME.github.io/YOUR_REPOSITORY_NAME/`

   For a repository named `YOUR_GITHUB_USERNAME.github.io`, the site is usually at `https://YOUR_GITHUB_USERNAME.github.io/`.
5. Ensure `config.json` contains the real project URL and publishable key before evaluation. The app uses relative paths for its own files and supports hosting in a repository subdirectory.

Do not consider the hosted app connected until you have configured real Supabase values and verified task operations on the published site.

## Using the application

- **Create:** Enter a non-empty task title and optional description, then select **Create task**.
- **Read:** The task list loads from the `tasks` table when the page opens.
- **Update:** Select **Edit** to change the title or description. Use the checkbox to switch between in-progress and completed.
- **Delete:** Select **Delete** and confirm the prompt.

Successful changes refresh the list from Supabase. Task titles and descriptions are trimmed, and user-provided text is rendered as text rather than HTML.

## Complete the team-collaboration requirement

Ask another student to contribute `contribution.html` and `contribution.json` through a pull request to this repository. Review and merge the pull request, then check that the contribution page works from the relative `contribution.html` link in the footer. Do not create these two contribution files in your own individual implementation.

Pull Request URL 1 (contribution page): `ADD_PULL_REQUEST_URL_HERE`  
Pull Request URL 2 (contribution data): `ADD_PULL_REQUEST_URL_HERE`

## Student and deployment details to fill in

- Student ID: `YOUR_VISTULA_STUDENT_ID`
- GitHub username/repository: `YOUR_GITHUB_USERNAME/YOUR_REPOSITORY_NAME`
- Published application URL: `https://YOUR_GITHUB_USERNAME.github.io/YOUR_REPOSITORY_NAME/`
