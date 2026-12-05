# Secure File Encryption - Frontend Context

## What this is

A React single-page app (Vite + JavaScript + Tailwind CSS) that is the UI for the SecureFileApi backend.
Four tabs: Encrypt, Decrypt, Compare, Verify.
The developer is a student with little React experience: code must be simple and readable.
Backend folder path (for running it): <PASTE THE FULL PATH OF THE SecureFileApi FOLDER HERE>

## Rules for the agent

- Do ONLY the phase you are asked to do. Do not create files that belong to later phases.
- Do not rewrite finished files from earlier phases, except tiny fixes. Tell me about any fix.
- Do not touch the backend code.
- JavaScript (.jsx), not TypeScript.
- Allowed npm packages only: react, react-dom, vite, @vitejs/plugin-react, tailwindcss, @tailwindcss/vite (+ the template's eslint packages).
  NO axios, router, UI kit, icon library, form library, or state library.
- Use fetch and useState only (useRef allowed to reset a file input). No Context API, no custom hooks, no reducers, no useEffect unless truly needed.
- Function components, one component per file, simple props.
- Tailwind utility classes only. The only CSS file content is: @import "tailwindcss";
  Use Tailwind v4 with the Vite plugin (no tailwind.config file). If the installed version is different, follow the official Tailwind install guide for Vite and tell me.
- Comments only where something is non-obvious (for example why the file name is built in the frontend). No obvious comments.
- Never console.log the password, never put it in localStorage, the URL, or any variable outside component state.
- Do not claim you tested something you did not. If you cannot open a browser, say so, run build + lint, and give me a manual test checklist instead.
- When a phase passes: git add -A, git commit -m "Frontend phase N done", update the Progress section below, and STOP.

## Final folder structure (no other folders)

src/api/cryptoApi.js
src/utils/downloadFile.js
src/components/Header.jsx, TabBar.jsx, FileInput.jsx, PasswordInput.jsx, Alert.jsx, Spinner.jsx
src/tabs/EncryptTab.jsx, DecryptTab.jsx, CompareTab.jsx, VerifyTab.jsx
src/App.jsx, src/main.jsx, src/index.css
.env, .env.example, README.md

## Backend contract (use exactly)

Base URL: import.meta.env.VITE_API_URL
.env contains VITE_API_URL=http://localhost:<PORT>. Read <PORT> from the backend's Properties/launchSettings.json (the "http" profile). Use http, not https.
.env goes in .gitignore; .env.example is committed.
The backend allows any origin (CORS), so no proxy is needed.
All requests are POST multipart/form-data built with FormData.
Do NOT set the Content-Type header manually (the browser adds the boundary).

POST /api/crypto/encrypt fields: file, password, algorithm ("AES" or "DES") -> binary file
POST /api/crypto/decrypt fields: file, password -> binary file
POST /api/crypto/compare fields: file, password -> JSON
POST /api/crypto/verify fields: originalFile, decryptedFile -> JSON

compare JSON:
{ originalSizeBytes,
aes: { algorithm, encryptTimeMs, decryptTimeMs, encryptedSizeBytes, keySizeBits, integrityOk },
des: { same fields } }
verify JSON: { originalSha256, decryptedSha256, isIdentical }

Errors: HTTP 400 (wrong password / invalid input), 422 (file is not a valid encrypted file), 500 (server error).
Body is ProblemDetails JSON: { title, status, detail }. Validation errors may instead look like { title, errors: { Field: ["message"] } }.
Error message rule: use detail; else the first message in errors; else title; else "Something went wrong".
If fetch itself fails (backend down): "Cannot reach the server. Is the backend running?"
Max file size is 50 MB: check it in the browser BEFORE uploading. Also block: no file, empty file, empty password.

File names: the browser cannot read Content-Disposition across origins, so build names in the frontend:
encrypt -> originalName + ".enc"
decrypt -> if the name ends with ".enc" remove it, otherwise append ".dec"
Downloads: response.blob() -> object URL -> temporary <a download> click -> revokeObjectURL.

## UI rules

- Light gray page background, one centered white card (max-w-2xl, rounded, shadow). Must look fine at 360px width.
- Header with the app title, then the tab bar, then the active tab.
- While a request runs: button disabled and a Spinner shown. Errors in a red Alert, success in a green Alert.
- Password input has a Show/Hide button.
- Every input has a <label>. Buttons have type="button" or type="submit" explicitly.
- Short, clear English text.

## Progress

Phase 1: not done
Phase 2: not done
Phase 3: not done
Phase 4: not done
Phase 5: not done
