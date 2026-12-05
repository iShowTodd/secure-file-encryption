# Secure File Encryption — Docker Runner

Runs both the ASP.NET Core backend (`backend`) and the React/Nginx frontend (`frontend`) together using Docker Compose v2.

## Prerequisites

- **Windows:** Docker Desktop with the WSL2 backend enabled (includes `docker compose` v2 and `curl.exe`).
- **Linux / macOS:** Docker Engine + Docker Compose plugin (`docker compose version`), plus `curl`.

## How to Start and Stop

- **Linux / macOS / WSL / Git Bash:**
  ```bash
  ./run.sh start    # Build images, start containers, wait for HTTP 200
  ./run.sh status   # Show container status
  ./run.sh logs     # Stream container logs
  ./run.sh stop     # Stop and remove containers + network
  ```

- **Windows (Command Prompt or PowerShell):**
  ```bat
  run.cmd start
  run.cmd status
  run.cmd logs
  run.cmd stop
  ```

## URLs

- **Frontend UI:** `http://localhost:3000`
- **Backend Swagger UI:** `http://localhost:8080/swagger`

## Changing Ports

Set `BACKEND_PORT` and/or `FRONTEND_PORT` before running `start`:

- **Linux / macOS:**
  ```bash
  BACKEND_PORT=8081 FRONTEND_PORT=3001 ./run.sh start
  ```
- **Windows (cmd):**
  ```bat
  set BACKEND_PORT=8081
  set FRONTEND_PORT=3001
  run.cmd start
  ```
- **Windows (PowerShell):**
  ```powershell
  $env:BACKEND_PORT="8081"; $env:FRONTEND_PORT="3001"; .\run.cmd start
  ```

## Rebuilding After Code Changes

Run `./run.sh start` (or `run.cmd start`). It passes `--build` to `docker compose up -d --build`, rebuilding both images so backend changes and `VITE_API_URL` frontend bundle updates take effect.

## Troubleshooting

1. **"Docker daemon is not running" (or permission denied):**
   Start Docker Desktop (Windows/macOS) or the Docker service (`sudo systemctl start docker` on Linux, and ensure your user is in the `docker` group).
2. **Port `8080` or `3000` already in use:**
   Stop the process using that port, or override `BACKEND_PORT` / `FRONTEND_PORT` as shown above.
3. **Frontend still points to the old backend port after changing `BACKEND_PORT`:**
   Vite bakes `VITE_API_URL` into the static JS bundle at build time; run `./run.sh start` (or `docker compose build --no-cache frontend`) so the frontend image rebuilds with the new `BACKEND_PORT`.
