# Send screenshots to Shots from an iPhone Shortcut

The web app can't see your Screenshots album, so on an iPhone you either choose screenshots in Shots, or let an Apple Shortcut send them. Two Shortcuts below: one in the share sheet, one that runs by itself every evening. Building and sharing a ready-made Shortcut link needs an iPhone, so for now these are the steps to build it yourself (about five minutes).

## What you need

From Shots: **Settings → Send screenshots from your iPhone → Make a Shortcut key.** Copy two things:

- **Your Shortcut key.** It is shown once. Making a new one turns the old one off. The same key also works for "Ask with Siri".
- **The send address.** It looks like `https://<deployment>.convex.site/upload`.

## Shortcut 1: "Send to Shots" in the share sheet

1. Open **Shortcuts**, tap **+**, and name it **Send to Shots**.
2. Tap the **ⓘ** (details) and turn on **Show in Share Sheet**. Set it to receive **Images** only.
3. Add **Repeat with Each**, repeating with **Shortcut Input**.
4. Inside the repeat, add **Convert Image**: convert **Repeat Item** to **JPEG**. (Shots reads JPEG, PNG and WebP. iPhone photos are often HEIC, which the model cannot read.)
5. Inside the repeat, add **Get Contents of URL**:
   - URL: your send address.
   - Method: **POST**.
   - Headers: add `Authorization` with the value `Bearer ` followed by your key (one space after Bearer).
   - Request Body: **File**, set to **Converted Image**.
6. Close the repeat. Done.

To use it: in Photos, select screenshots, tap **Share → Send to Shots**.

## Shortcut 2: every evening, without opening anything

1. In Shortcuts, open **Automation → + → Time of Day**. Pick a time (for example 9:00 PM), **Daily**, and **Run Immediately**.
2. Add **Find Photos** where **Is a Screenshot** is **true** and **Date Taken** is **in the last 1 day**.
3. Add **Repeat with Each** over those photos, and inside it the same **Convert Image** and **Get Contents of URL** steps as above.

This one sends **every** screenshot you took that day, without asking, including ones you would rather keep to yourself. If that matters, use Shortcut 1 instead and choose each time.

## What the server says back

| Reply | Meaning |
|---|---|
| 200 "Added to Shots." | It will be read in a minute or two. |
| 200 "Already in Shots." | The same image was sent before; nothing new. |
| 200 "You removed this one from Shots, so it wasn't added again." | You deleted it in Shots earlier. |
| 400 | The image was empty. |
| 401 | The key is missing, wrong or was replaced. Make a new key in Settings. |
| 413 | Over 10 MB. Convert Image to JPEG first. |
| 415 | Not a JPEG, PNG or WebP image (HEIC too: add the Convert Image step). |
| 429 | Too many sends in a minute, or today's allowance is used up (the reply says when more can be added). |

Sending the same screenshot twice is harmless: Shots recognizes it by its content. Each one counts toward the same allowance as choosing screenshots in the app (150 in the first day, then 20 a day).

## Privacy

The key is the only thing that identifies you to the send address, so keep it private: anyone who has it can add screenshots to your Shots or ask it questions. Turn the key off in Settings at any time. Screenshots are sent to our server and an AI model to be read.

## For whoever publishes a ready-made Shortcut

Build Shortcut 1 on an iPhone with a placeholder key, use **Import Questions** to ask for the key and address on install, then **Share → Copy iCloud Link**. Put that link in the app as `EXPO_PUBLIC_SIRI_SHORTCUT_URL` (Siri) or in this file. This needs an iPhone, so it is on Ryan's list.
