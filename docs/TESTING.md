# Verification

Run from the repository root in PowerShell.

## Backend

```powershell
cd backend
.\.venv\Scripts\python.exe manage.py check
.\.venv\Scripts\python.exe manage.py test
```

The Django suite covers risk thresholds, route recommendation, checkpoint generation, and weather-provider outage behavior.

## Frontend

```powershell
cd frontend
npm run typecheck
npm run lint
npm run build
npm run test:e2e
```

The live browser flow searches Denver and Colorado Springs, analyzes routes, steps through all 49 forecast positions from hour 0 through 48, changes weather metrics, and checks for browser errors. Provider availability can affect how many route alternatives are returned.

## Responsive and interaction review

The desktop and mobile layouts were inspected at 1440px and 390px widths. The mobile page had no horizontal overflow; the trip planner disclosure, route selection, map projection toggle, and heatmap visibility control were exercised in the browser.
