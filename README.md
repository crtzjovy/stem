# Nector for iPhone

## 1. Build the IPA on GitHub
1. Unzip this file on your computer.
2. On github.com create a new **private** repository.
3. Choose "uploading an existing file" and drag in EVERYTHING inside the unzipped folder
   (not the zip itself). Commit.
4. Check that the repository shows `.github/workflows/build.yml`. If it is missing:
   Add file > Create new file, name it `.github/workflows/build.yml`, paste the text of
   `BUILD_WORKFLOW.yml`, commit.
5. Open the **Actions** tab > Build IPA. Wait for the green tick (or press Run workflow).
6. Open that run and download **Nector-ipa** under Artifacts. Unzip it to get `Nector.ipa`.

If the run is red, open it, copy the error lines and send them to Claude.

## 2. Install with Sideloadly
1. Plug in the iPhone, open Sideloadly, drag in `Nector.ipa`, enter your Apple ID, press Start.
2. iPhone: Settings > General > VPN & Device Management > trust your Apple ID.
3. iOS 16 and later: Settings > Privacy & Security > Developer Mode > On.
With a free Apple ID the app stops opening after 7 days. Install it again over the top; do not delete it first.

## 3. First use
- Pull the lamp cord, create an account.
- Signals tab: `key KEY1 KEY2 KEY3` (Twelve Data), `claudekey ...` (screenshot reading), `telegram TOKEN CHATID` (alerts).
- Profile > Worker key: the same value as APP_SECRET on your Cloudflare worker (needed for chat).

- MetaTrader 5 course: lessons 57-64, also under the "Lessons" button on the MetaTrader 5 tab.

## Differences from the Windows app
- Accounts, progress, keys and history are kept on the iPhone, not in MySQL. Windows data is not copied over.
- Scanning only runs while Nector is open and the screen is on. iOS pauses it in the background.
  The screen is kept awake while Auto is on.
- "Screen check" (reading the Olymp chart as a second confirmation) is off by default: a phone shows fewer
  candles and it needs 50.
- Signals are indicator readings, not predictions. Practise on a demo account.
