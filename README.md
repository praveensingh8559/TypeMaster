# TypeMaster

**50-Day Zero-to-Master Typing & Coding Trainer**

TypeMaster is a complete, zero-build, responsive web application designed to take learners from foundational home-row muscle memory to high-velocity software engineering syntax and algorithmic typing—culminating in a proctored-style 10-minute Final Certification Exam and automatic certificate generation.

---

## Features

- **3D Animated Landing & Authentication Screen**: Powered by Three.js (via CDN) with floating geometric keycaps, glowing particles, and mouse parallax. Automatically stops, disposes WebGL resources, and unmounts the canvas once authenticated for a distraction-free dashboard.
- **Multi-User Local Authentication**: Sign Up, Login, salted client-side password hashing, and independent user profiles persisted in `localStorage` with active session tracking in `sessionStorage`. No backend required.
- **Instant Guest Mode + Seamless Migration**: Start practicing immediately in Guest Mode (`sessionStorage`). Click **Save Progress** anytime to create an account and automatically migrate completed levels, star ratings, WPM, accuracy, practice stats, and certification data.
- **Dark / Light Mode**: Smooth CSS custom-property theme switcher persisted in `localStorage`.
- **50-Day Mastery Path (All Levels Unlocked)**:
  - **Stage 1 (Days 1–10) — Muscle Memory**: Home-row and full-keyboard drills (30–40 characters).
  - **Stage 2 (Days 11–20) — Short Words**: 3–4 letter everyday & programming terms (15–25 words, randomized on retry).
  - **Stage 3 (Days 21–30) — Medium Flow & Shift**: 5–6 letter words, capitalization, and Shift transitions (25–35 words).
  - **Stage 4 (Days 31–40) — Syntax & Symbols**: 7+ letter identifiers, numbers, brackets, and operators (35–45 tokens).
  - **Stage 5 (Days 41–50) — Master Coder**: Real Python, Java, DSA (Binary Search, Quick Sort, Merge Sort, Stack, Linked List, Queue, BST), and technical prose (50–80 tokens) with `Tab` (4 spaces) and `Enter` (newline) support.
- **Real-Time Typing Engine & Virtual Keyboard**: Character-by-character highlighting, live Net WPM, accuracy, errors, smooth auto-scroll, and a responsive on-screen keyboard highlighting the next expected key and Shift modifiers.
- **Standalone Practice Arena**: 5 difficulty tiers (*Very Easy* to *Advanced*) and 5 countdown timer presets (*30s, 1m, 2m, 5m, 10m*) with auto-extending randomized text pools.
- **Grand Final Certification Exam**: Unlocks at **48 / 50 completed levels** (95%+). Features a non-pausable 10-minute countdown across prose, numbers, punctuation, Python, and Java. Passing requires **25+ Net WPM** and **85%+ Accuracy**.
- **Automatic HTML5 Canvas Certificate (`1200 × 850`)**: Luxury dark navy & metallic gold certificate with dynamic Skill Tier assignment, unique Certificate ID (`TM-YYYY-XXXX`), full-resolution PNG download, and print-friendly PDF layout.
- **Profile & Statistics Dashboard**: Tracks overall progress, completed levels, average/best WPM, average/best accuracy, practice sessions, exam status, and certificate status.

---

## Project Structure

```text
TypeMaster/
│
├── index.html      # Application shell, views, modals, and script imports
├── style.css       # Dark/Light CSS variables, responsive grid, typing & print styles
├── levels.js       # 5 stages, all 50 levels, practice pools, and final exam content
├── login3d.js      # Three.js landing scene & full cleanup/unmount lifecycle
├── app.js          # Auth, session, typing engine, virtual keyboard, exam & certificate
└── README.md       # Project documentation
```

---

## How to Run Locally

Because TypeMaster uses a **zero-build architecture**, no Node.js, npm, or bundler is required:

1. Download or clone the `TypeMaster` folder.
2. Open `index.html` directly in any modern web browser (Chrome, Edge, Firefox, Safari).
3. *(Optional)* You can also serve the folder locally with any static server:
   ```bash
   python -m http.server 8080
   ```
   and visit `http://localhost:8080`.

---

## How Authentication & Storage Work

TypeMaster requires **no backend server**:

- **`localStorage`**:
  - `typemaster_users_v1`: Stores registered user accounts, salted password hashes, completed levels, per-level best WPM/accuracy/stars, in-progress states, practice stats, exam attempts, and certificate metadata.
  - `typemaster_theme_v1`: Persists your Dark / Light theme preference across refreshes.
- **`sessionStorage`**:
  - `typemaster_session_v1`: Tracks the currently logged-in user ID or temporary Guest session.

---

## How Guest Mode & Migration Work

1. Click **Continue as Guest** on the landing card to start immediately without registration.
2. Guest progress is stored temporarily in `sessionStorage` for the current browser tab session.
3. Click **Save Progress** in the navbar or Profile page to open the Sign Up form.
4. Once your account is created, all guest levels, star ratings, WPM/accuracy records, practice stats, and exam results are automatically migrated into your permanent `localStorage` user profile.

---

## How Certification Works

1. **Unlock**: Complete at least **48 of 50 levels** on the 50-Day Mastery Path.
2. **Exam**: Complete the 10-minute mixed prose & code exam (no pausing).
3. **Pass Criteria**: **25+ Net WPM** and **85%+ Accuracy**.
4. **Skill Tiers**:
   - **25–44 WPM**: *Certified Touch Typist* — Office & Data Operations Ready
   - **45–64 WPM**: *Proficient Fast Typist* — Junior Software Developer Ready
   - **65+ WPM AND 95%+ Accuracy**: *Elite Speedster* — High-Velocity Software Engineer
5. **Export**: Download the full `1200 × 850` PNG or click **Print / Save as PDF** (which hides dashboard chrome and prints only the certificate).

---

## Admin Analytics Dashboard & Cross-Device Tracking

Click **Admin Dashboard** at the bottom of the login card and enter the passcode (`TypeMaster@2026`, configurable via `ADMIN_PASSCODE` in `app.js`):

- **Local Mode (Default)**: Automatically tracks registered users, logins, guest sessions, and issued certificates on the current browser (`localStorage`), with search, filtering, and **Export CSV**.
- **Cross-Device Cloud Mode (Supabase Free Tier)**: To see logins and certificates from **all visitors across all devices** when hosted on GitHub Pages:
  1. Create a free project on [Supabase](https://supabase.com/).
  2. Open **Admin Dashboard → Cloud Sync Setup → Copy Supabase SQL** and run the SQL in your Supabase SQL Editor.
  3. Paste your **Supabase Project URL** and **Anon Public Key** into `CLOUD_CONFIG` in `app.js` before pushing to GitHub Pages (or test directly via the Cloud Sync Setup form).

---

## GitHub Pages Deployment

1. Push the contents of the `TypeMaster/` directory to a GitHub repository (with `index.html` at the repository root or `/docs` folder).
2. Open your repository on GitHub and go to **Settings → Pages**.
3. Under **Build and deployment → Source**, choose **Deploy from a branch**.
4. Select your branch (`main`) and root folder (`/`), then click **Save**.
5. Your live TypeMaster app will be available at `https://<your-username>.github.io/<repo-name>/`.

---

## Technologies & Browser Compatibility

- **Technologies**: HTML5 (Semantic elements & 2D Canvas), CSS3 (Custom Properties, Grid, Flexbox, `@media print`), Vanilla JavaScript (ES6+), Three.js (`r128` via CDN for the landing screen only).
- **No-Build Architecture**: Zero npm packages, zero compilation steps, pure static files.
- **Browser Compatibility**: Chrome 90+, Edge 90+, Firefox 88+, Safari 14+ across desktop, laptop, tablet, and mobile viewports.
