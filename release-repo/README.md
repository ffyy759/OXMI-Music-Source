# OXMI CHAT — Public Releases

Official public download repository for **OXMI CHAT** Android APK releases.  
*(Source code private repository me safe rehta hai — yahan sirf public APK downloads aur `version.json` update manifest host hota hai.)*

## Download Latest APK
- [Download Latest Release](https://github.com/ffyy759/OXMI-CHAT-Releases/releases/latest)
- Direct APK: `https://github.com/ffyy759/OXMI-CHAT-Releases/releases/latest/download/OXMI-CHAT-release.apk`

---

## Update Control Guide (`version.json`)

Is repository ke root me rakhi `version.json` file se app ke **dono update checkers** control hote hain:

### 1. Normal / Optional Update (Har baar app open karne par popup)
Jab naya version aaye aur purana version abhi chal sakta ho:
```json
{
  "latestVersion": "1.1.0",
  "latestVersionCode": 2,
  "minSupportedVersion": "1.0.0",
  "minSupportedVersionCode": 1,
  "forceUpdate": false,
  "title": "OXMI CHAT v1.1.0 Available",
  "changelog": [
    "New feature 1",
    "Bug fixes and faster downloads"
  ]
}
```
- User ko har baar app open karne par update details + **Update Now** + **Later** button dikhega.

### 2. Force / Required Update (Purane saare versions band)
Jab purane saare versions band karke sirf naya version chalana ho:
- Option A: `minSupportedVersionCode` ko naye version code par set kar dein (e.g. `2`), **ya**
- Option B: `"forceUpdate": true` set kar dein (is se `latestVersionCode` se purane saare versions turant block ho jayenge).

```json
{
  "latestVersion": "2.0.0",
  "latestVersionCode": 3,
  "minSupportedVersion": "2.0.0",
  "minSupportedVersionCode": 3,
  "forceUpdate": true,
  "forceMessage": "Purana version band ho gaya hai. App chalane ke liye v2.0.0 update karein."
}
```
- Purane versions par **Close / Later** button nahi aayega. Bina update kiye app aage nahi chalega (offline mode me bhi blocked rahega).

---

## Setup (One-Time, 2 Minutes)

1. GitHub par ek **NEW PUBLIC** repository banayein: `ffyy759/OXMI-CHAT-Releases` (apne username ke according naam rakh sakte hain).
2. Is `release-repo/` folder ki files (`README.md` aur `version.json`) us public repo me push/upload kar dein.
3. Private source repo (`OXMI-Music-Source`) ki **Settings → Secrets and variables → Actions** me add karein:
   - **Variable** `RELEASES_REPO`: `ffyy759/OXMI-CHAT-Releases`
   - **Secret** `RELEASES_TOKEN`: Ek GitHub Personal Access Token (sirf us public repo ke `contents: write` access ke saath)
4. Ab jab bhi private repo me **Build Android Release APK** workflow run hoga (`main` push ya tag `v*`), APK automatically public repo ke **Releases** me upload ho jayega!
