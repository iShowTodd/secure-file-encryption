# Secure File Encryption — Frontend

React single-page UI (Vite + JavaScript + Tailwind CSS v4) for the `SecureFileApi` ASP.NET Core Web API.

## Requirements

- **Node.js**: v20+ (built and verified on Node `v26.12.0` and npm `11.20.0`)
- **.NET SDK**: .NET 10 (for running the backend API)

## Setup

1. Install frontend dependencies:
   ```bash
   cd secure-file-frontend
   npm install
   ```
2. Copy `.env.example` to `.env` and set the backend HTTP port (from `../backend/Properties/launchSettings.json` `"http"` profile, default `5168`):
   ```bash
   cp .env.example .env
   ```
   ```env
   VITE_API_URL=http://localhost:5168
   ```

## How to Run Both Servers

1. **Terminal 1 — Start the backend API:**
   ```bash
   cd backend
   dotnet run
   ```
   Backend runs at `http://localhost:5168` (Swagger UI: `http://localhost:5168/swagger`).

2. **Terminal 2 — Start the frontend dev server:**
   ```bash
   cd secure-file-frontend
   npm run dev
   ```
   Open the printed URL (`http://localhost:5173`) in your browser.

## Live Demo Script (Practical Exam)

1. **Encrypt with AES:** Open the **Encrypt** tab, choose a sample text file, enter a password (click **Show** to confirm if needed), keep **AES (recommended)** selected, and click **Encrypt and download**. Show the green alert and downloaded `.enc` file.
2. **Decrypt automatically:** Switch to the **Decrypt** tab, select the `.enc` file, enter the same password, and click **Decrypt and download**. Point out that the algorithm is detected automatically from byte `0` of the file.
3. **Wrong password check:** On the **Decrypt** tab, enter a different password and submit. Show the red alert (`"Wrong password or the file was modified"`) returned by the backend's HMAC check before decryption.
4. **Tampered file check:** Flip one byte in the `.enc` file (e.g., in a hex/text editor), upload it on **Decrypt** with the *correct* password, and show the same red HMAC rejection alert.
5. **Encrypt with DES:** Switch back to **Encrypt**, select **DES (weak, for comparison)**, encrypt the sample file, and decrypt it on **Decrypt** to show both algorithms work through the same interface.
6. **Compare AES vs DES:** Switch to the **Compare** tab, upload a ~1 MB (or larger) file with a password, and click **Compare AES and DES**. Highlight the `256`-bit vs `56`-bit key sizes, green faster-time highlights, and `OK` integrity checks.
7. **Verify file integrity:** Switch to the **Verify** tab, upload the original file and the decrypted file, and click **Verify**. Show the green **Files are identical** banner and matching SHA-256 hashes (then optionally test a modified file to show **Files are different**).
8. **Show Swagger API docs:** Open `http://localhost:5168/swagger` to show the four REST endpoints (`/api/crypto/encrypt`, `/decrypt`, `/compare`, `/verify`) backing the UI.
