#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")"

BACKEND_PORT="${BACKEND_PORT:-8080}"
FRONTEND_PORT="${FRONTEND_PORT:-3000}"

usage() {
  echo "Usage: ./run.sh {start|stop|status|logs}"
  exit 1
}

cmd_start() {
  if ! docker info >/dev/null 2>&1; then
    echo "Docker daemon is not running. Please start Docker and try again."
    exit 1
  fi

  docker compose up -d --build

  for ((i = 1; i <= 60; i++)); do
    back_code=$(curl -s -o /dev/null -w "%{http_code}" "http://localhost:${BACKEND_PORT}/swagger/index.html" || true)
    front_code=$(curl -s -o /dev/null -w "%{http_code}" "http://localhost:${FRONTEND_PORT}" || true)

    if [[ "$back_code" == "200" && "$front_code" == "200" ]]; then
      echo "Frontend: http://localhost:${FRONTEND_PORT}"
      echo "Swagger:  http://localhost:${BACKEND_PORT}/swagger"
      return 0
    fi

    sleep 1
  done

  echo "Timed out waiting for services to respond with HTTP 200."
  docker compose logs --tail 30
  exit 1
}

case "${1:-}" in
  start)
    cmd_start
    ;;
  stop)
    docker compose down
    ;;
  status)
    docker compose ps
    ;;
  logs)
    docker compose logs -f
    ;;
  *)
    usage
    ;;
esac
