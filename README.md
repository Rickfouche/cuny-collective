# HomeENV

A Next.js app with NYC address search and a MapLibre map.

## Run locally

Open this folder in PowerShell and run:

```powershell
npm ci
npm run dev
```

Open the localhost URL printed in the terminal. Search for an address such as
199 Chambers St, Manhattan, and select a match to center the map and drop a pin.

Map tiles and NYC GeoSearch require an internet connection. This version uses
public endpoints and has no environment variables to configure.

## Production build

```powershell
npm run build
npm start
```
