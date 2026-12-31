# Planner

A personal planner for laptop and phone: days, weeks, months, tasks, habits and daily notes. It is a plain website with no build step and no server, so GitHub can host it for free. It installs like an app and works offline.

## How it is stored

| What | Where |
| --- | --- |
| The app (this code) | A public repo, hosted by GitHub Pages |
| Your plans | On each device, and in a separate **private** repo as `planner.json` |

Your plans never go in the public repo. Every sync that changes something is a commit in the private repo, so you also get a full history.

## Set it up

### 1. Create two repos on GitHub

- `planner`, **public**, for the app. GitHub Pages needs a public repo on the free plan.
- `planner-data`, **private**, for your plans. Leave it empty.

### 2. Upload the app

Run in this folder, with your own username:

```bash
git init -b main
git add .
git commit -m "Add planner"
git remote add origin https://github.com/YOUR-USERNAME/planner.git
git push -u origin main
```

### 3. Turn on hosting

In the `planner` repo, open **Settings > Pages**. Under **Build and deployment**, choose **Deploy from a branch**, then **main** and **/ (root)**, and save. After a minute or two the planner is at `https://YOUR-USERNAME.github.io/planner/`.

### 4. Create an access token

This lets the planner save to your private repo, and nothing else.

1. On GitHub, open your profile **Settings > Developer settings > Personal access tokens > Fine-grained tokens** and choose **Generate new token**.
2. Pick an expiry date. You will need a new token after that.
3. **Repository access**: Only select repositories, then `planner-data`.
4. **Permissions**: add **Contents** and set it to **Read and write**.
5. Generate it and copy it. Treat it like a password. One per device is best, so you can cancel one if you lose that device.

### 5. Connect each device

Open the planner, go to **Settings**, enter `YOUR-USERNAME/planner-data` and the token, and press **Connect**.

### 6. Install it

- **iPhone or iPad**: open it in Safari, then Share > Add to Home Screen. Connect sync inside the installed app, because it keeps its storage separate from Safari.
- **Android**: open it in Chrome, then menu > Add to Home screen or Install app.
- **Laptop**: in Chrome or Edge, use the install icon in the address bar. In Safari, use File > Add to Dock.

## Using it

Type naturally when adding a task and the fields fill themselves in:

- `Gym tomorrow 6pm #health`
- `Standup every monday at 9:30 #work`
- `Pay rent every month !` (`!` marks it important)

On a laptop, drag tasks between days in Week and Month. On a phone, tap a task and change its date.

Keys: `n` new task, `d` `w` `m` `k` `h` for Day, Week, Month, Tasks and Habits, `t` today, `/` search, arrows for previous and next.

## Good to know

- Sync runs when you open the planner, a few seconds after a change, and every minute while it is open. If the same task was edited on two devices, the newest edit wins.
- There are no reminder notifications. Those need a server, which this deliberately does not have.
- The token is kept in the browser on each device. All sites at `YOUR-USERNAME.github.io` share browser storage, so only publish code you trust there.
- Settings can export a backup file.

## Working on it

```bash
npm start
npm test
```

`npm start` serves it at http://localhost:4173. `npm test` checks dates, repeats, merging and sync. There is nothing to install beyond Node and Python 3.

- `js/core.js`: dates, repeats, quick add, merging
- `js/sync.js`: GitHub sync
- `js/app.js`: screens and actions
- `styles.css`: the look; the seven weekday colours are at the top
- `sw.js`: offline support; add new files to its list
