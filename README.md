# Planner

A personal planner for laptop and phone, built around seven areas: gym, steps, food, sleep, personal work, habits and enjoyment. It is a plain website with no build step and no server, so GitHub can host it for free. It installs like an app and works offline.

## How it is stored

| What | Where |
| --- | --- |
| The app (this code) | A public repo, hosted by GitHub Pages |
| Your photos | On each device, and in the same private repo in `photos/`. Shrunk first, with hidden details such as location removed |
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

Until a device is connected, its Day page says it is saving only on that device. Open the planner, go to **Settings**, enter `YOUR-USERNAME/planner-data` and the token, and press **Connect**.

### 6. Install it

- **iPhone or iPad**: open it in Safari, then Share > Add to Home Screen. Connect sync inside the installed app, because it keeps its storage separate from Safari.
- **Android**: open it in Chrome, then menu > Add to Home screen or Install app.
- **Laptop**: in Chrome or Edge, use the install icon in the address bar. In Safari, use File > Add to Dock.

## Using it

The Day page has one tile per area. The top of the page is a little town with one place for each area. Tap a place to open it. A soft light grows behind it as you do that thing, and you walk along the road to wherever you were last busy. Tap the sun or moon to switch between light and dark.

Each area earns up to 10 points a day, with 10 more for finishing everything. Points raise your level, and each level adds something to the town: tap the points to see what is next. Finish three areas in a day to keep your streak. All of this is worked out from what you logged, so changing an old day changes your points too.

Every area also has a goal for the year, shown in its pop-up and on Progress. Change it with the sliders button.

Each tile has its own pastel colour and a picture that shows your progress: the dumbbell lifts, the sneaker walks to the flag, the bowl fills, the laptop's chart grows, the habit card fills with dots, the stars come out for sleep and the camera prints a photo of your fun moment.

Tap a picture (or the button under it) to do the next small thing, such as one set, 500 steps or a glass of water. Tap anywhere else on the tile to open everything for that area; tap outside, press Escape or go back to close it. On a phone, swipe the top of the page to change day.

- **Gym**: fixed plans called Day 1 to Day 5, with your own exercises. They belong to no weekday: pick one on the day you go, or pick "your choice" and add exercises as you go. Add, change or delete days and exercises with the pencil. Changes inside a workout are for that date only. Tap a circle when a set is done, and use - and + for the weight. It remembers what you lifted last time. Days with nothing picked are rest days and never break a streak.
- **Steps**: type your total or tap to add. Websites cannot read your phone's step counter, so this is by hand.
- **Food**: what you ate, with calories counted as you type, and glasses of water. Write it naturally: `2 eggs, toast, coffee`, `200g rice and dal`, `protein bar 210 kcal`. Numbers are estimates for usual portions, from a list inside the app, so nothing you type is sent anywhere. A food it does not know counts as a guess, shown with an outline. Tap any food to set your own number, which is remembered.
- **Personal work**: all your tasks for the day, and a focus timer.
- **Sleep**: tap Going to sleep and Just woke up, or type the times. A night belongs to the day you wake up.
- **Habits**: small things to tick off, every day or on chosen days. Add your own, and tap a name to change its days or delete it.
- **Notes** (off to start with, turn it on in Settings): write as many as you like and pin the ones you need.
- **Enjoyment**: add photos of anything new you did, with a few words, from the camera or your library. Or pick a mood, spin the ferris wheel and get a ticket for one fun thing, or write your own. Once done, it goes in your scrapbook.

### Make it yours

The sliders button in each pop-up changes its name, colour, days and goal. For Gym it lists your fixed days, for Food you can set calories to aim for, and for Enjoyment you can add your own ideas to the wheel. In Settings you can turn areas off and reorder them. Light or dark theme is chosen separately on each device.

### Adding tasks

Type naturally when adding a task and the fields fill themselves in:

- `Gym tomorrow 6pm #health`
- `Standup every monday at 9:30 #work`
- `Pay rent every month !` (`!` marks it important)

On a laptop, drag tasks between days in Week and Month. On a phone, tap a task and change its date.

Keys: `n` new task, `d` `w` `m` `k` `p` for Day, Week, Month, Tasks and Progress, `t` today, `/` search, arrows for previous and next.

## Good to know

- Sync runs when you open the planner, a few seconds after a change, and every minute while it is open. If the same task was edited on two devices, the newest edit wins.
- There are no reminder notifications. Those need a server, which this deliberately does not have.
- The token is kept in the browser on each device. All sites at `YOUR-USERNAME.github.io` share browser storage, so only publish code you trust there.
- Settings can export a backup file, photos included.
- Deleting a photo removes it from the repo, but GitHub keeps old versions in the repo's history.

## Working on it

```bash
npm start
npm test
```

`npm start` serves it at http://localhost:4173. `npm test` checks dates, repeats, areas, merging and sync. There is nothing to install beyond Node and Python 3.

- `js/core.js`: dates, repeats, quick add, merging
- `js/areas.js`: what each area records and how its progress is worked out
- `js/foods.js`: the food list, and reading calories from what you type
- `js/photos.js`: shrinking and storing photos
- `js/fun.js`: ideas and pictures for the ferris wheel
- `js/sync.js`: GitHub sync
- `js/cards.js`: the area tiles, pop-ups and Progress page
- `js/pictures.js`: the six tile pictures
- `js/town.js`: the town: places, road, scenery and the two layouts
- `js/game.js`: points, streaks, levels and year goals
- `js/app.js`: the other screens, and all actions
- `styles.css`: the look; the seven pastel families are at the top
- `sw.js`: offline support; add new files to its list
