# ZKTeco Dual-Mode Mock Server

Zero-config mock that acts as:

1. **ADMS Push server** — devices POST/GET `/iclock/*` over HTTP
2. **Virtual Pull device** — TCP **4370** binary SDK protocol
3. **Admin Web UI** — manage employees, attendance, settings, logs

SQLite is created automatically under `data/`. No external database required.

## Quick start

```bash
bun install
bun install --cwd web
bun run build:web
bun run start
```

Or development (API with watch; build UI once or run `bun run dev:web` separately):

```bash
bun install && bun install --cwd web
bun run build:web
bun run dev
```

Open **http://localhost:8080** — first visit asks you to create an admin username/password.

### Docker

```bash
docker compose up --build
```

- Admin / ADMS: http://localhost:8080  
- Pull SDK: `localhost:4370`  
- Data volume: `./data`

## Ports

| Port | Env | Purpose |
|------|-----|---------|
| 8080 | `HTTP_PORT` | Admin UI, REST API, ADMS `/iclock` |
| 4370 | `PULL_PORT` | Virtual device (Pull/SDK) |

`DATA_DIR` defaults to `./data`.

## ADMS (Push) — real device → this server

On the ZKTeco device, set the cloud/ADMS server to:

```text
http://<this-host>:8080
```

Endpoints implemented:

- `GET/POST /iclock/cdata`
- `GET /iclock/getrequest`
- `POST /iclock/devicecmd`
- `GET/POST /iclock/registry`

Attendance and users land in the same SQLite DB the admin UI uses. Queue remote commands from **Devices** in the UI.

## Pull (SDK) — your app → this virtual device

Point any ZKTeco Pull client (e.g. pyzk) at:

```text
host: <this-host>
port: 4370
password: (optional, set in Settings)
```

Supported operations (practical subset): connect, device info, get/set time, users CRUD/clear, attendance get/clear.

## Admin UI features

- First-run admin setup + login
- Employees CRUD, bulk delete
- Employee attendance submission (face, fingerprint, card, password, palm, and combinations)
- Attendance list, filters by type/status, clear
- Import/export employees & attendance (CSV/JSON)
- ADMS device list + command queue
- Device settings (SN, name, timezone, pull password, ADMS options)
- Activity log stream (admin / adms / pull / attendance)

## API health

```bash
curl http://localhost:8080/api/health
```
