# Notebook Games

17 two-player games you can play online with a friend, or against the computer (Easy, Medium or Hard):

Bingo, Dots and Boxes, Connect Four, Tic-tac-toe, Battleship, Memory Match, Rock Paper Scissors, Hangman, Othello, Pentago, Gobblet, Mancala, Bulls & Cows, Code Breaker, Minesweeper Duel, Quoridor and Capture the Flag.

No friend around? Press **Play vs Computer** on the home page and pick Easy, Medium or Hard. It works offline too.

One person creates a room and sends the link (or the 5-letter code). The other person opens it, types their name, and you're both in. You can switch games inside the same room, and scores are kept per game.

Until Firebase is connected, the site runs in **demo mode**: rooms only link tabs in the same browser.

---

## Setup (about 15 minutes, all free)

### 1. Create the Firebase project
1. Go to https://console.firebase.google.com and sign in with your Google account.
2. Click **Create a project** (or **Add project**). Name it `notebook-games`. You can turn **Google Analytics** off. Click **Create project**.
3. In the left menu open **Build → Realtime Database** and click **Create Database**.
   - Location: **Singapore (asia-southeast1)**, the closest to India.
   - Security rules: choose **Start in locked mode**. Click **Enable**.
4. Open the **Rules** tab. Delete what's there, paste everything from `database.rules.json`, then click **Publish**.

### 2. Get your web config
1. Click the gear icon next to **Project Overview**, then **Project settings**.
2. Under **Your apps**, click the **</>** (Web) icon. Nickname: `notebook-games`. Leave Firebase Hosting unticked. Click **Register app**.
3. You'll see a `firebaseConfig = { ... }` block. Copy the values into `config.js`:
   `apiKey`, `authDomain`, `databaseURL`, `projectId`, `appId`.
   - If `databaseURL` is missing, copy the link shown at the top of the Realtime Database page (it ends in `firebasedatabase.app`).
   - These values are safe to be public. The database rules are what protect your data.

### 3. Put the site on GitHub Pages
1. Go to https://github.com/new. Repository name: `notebook-games`. Set it to **Public**. Click **Create repository**.
2. On the new repo page click **uploading an existing file**. Drag in **all the files from this folder** (not the folder itself). Click **Commit changes**.
3. `config.js` already has your Firebase values filled in, so there's nothing to edit.
4. Go to **Settings → Pages**. Under **Build and deployment**, set Source to **Deploy from a branch**, Branch to **main** and **/ (root)**, then click **Save**.
5. After 1–2 minutes your site is live at:
   **https://shreyac-12.github.io/notebook-games/**

### 4. Try it
- Open the link on your Mac and create a room.
- Send the link to your phone (or a friend) and join. The yellow demo-mode note should be gone.

### Install it like an app
- **iPhone (Safari):** Share button → **Add to Home Screen**.
- **Android (Chrome):** ⋮ menu → **Install app** or **Add to Home screen**.
- **Mac (Chrome):** the install icon in the address bar.

---

## Updating later
Edit or re-upload files on GitHub. The site updates within a couple of minutes. Players get the new version the next time they open it.

## Files
| File | What it does |
|---|---|
| `index.html` | Page layout and all styling |
| `app.js` | Rooms, joining, picking games, scores |
| `games.js` | The 8 games (rules and boards) |
| `net.js` | Live sync through Firebase (or demo mode) |
| `config.js` | Your Firebase settings |
| `database.rules.json` | Paste into Firebase → Realtime Database → Rules |
| `manifest.webmanifest`, `sw.js`, `icon*` | Makes it installable as an app |

## Good to know
- Rooms are matched by code. Anyone with the code can join while a seat is free (2 players per room).
- It's built for friends: someone technical could peek at hidden boards through browser tools.
- Firebase's free plan is plenty for friends playing together.
