# SkyPeek Desktop

SkyPeek Desktop is the native Windows application for [SkyPeek Weather](https://skypeekweather.com/), a real-time local weather dashboard.

SkyPeek provides current conditions, forecasts, historical weather, rainfall analysis, radar, air quality, live cameras, and severe weather information. It is available as a web app, an installable PWA, and this Windows desktop application.

## What SkyPeek Provides

- Current weather conditions
- Hourly forecasts
- Forecasts up to 16 days ahead
- Historical weather back to 1940
- Rainfall totals for 1 hour, 6 hours, 24 hours, 7 days, and 30 days
- Air quality information, including AQI and pollutant levels
- Wind, pressure, humidity, dew point, cloud cover, UV index, visibility, sunrise, and sunset
- Interactive radar
- Live traffic and weather cameras
- Active National Weather Service alerts
- Weather comparisons between saved locations
- AI-generated summaries of weather information

SkyPeek is designed to make weather data understandable and actionable. It emphasizes accurate, clear, and safety-conscious explanations in plain language.

## Data Sources

SkyPeek aggregates weather information from trusted public providers:

- Open-Meteo for forecasts, historical archive, geocoding, and air quality
- [National Weather Service](https://api.weather.gov) for US alerts, rainfall, and radar
- Environment and Climate Change Canada
- MeteoAlarm and EUMETNET for European weather information
- World Air Quality Index
- OpenStreetMap and Nominatim for geocoding
- State DOT camera networks and curated YouTube live camera feeds

National Weather Service alerts are treated as authoritative for severe weather in the United States.

## Desktop Application

SkyPeek Desktop wraps the SkyPeek Weather web experience in a focused Windows window. It provides:

- A dedicated desktop experience without a browser tab
- Google and Apple sign-in support
- Firebase push notifications
- In-app authentication and navigation
- A Windows MSI installer with a desktop shortcut
- A single running app instance

The desktop app loads the trusted SkyPeek Weather site in Electron. It uses context isolation, disables Node.js integration in the page, limits navigation to approved hosts, and opens unsupported external links in the user's default browser.

## Installation

Download the latest `SkyPeek <version>.msi` installer from the GitHub Releases page.

1. Run the MSI installer.
2. Follow the Windows installation prompts.
3. Launch SkyPeek from the Start menu or desktop shortcut.

The MSI installer is the recommended installation method. Node.js and the source code are not required for normal use.

## System Requirements

- Windows 10 or later
- An internet connection

## Development

The desktop wrapper is built with Electron and electron-builder.

### Prerequisites

- Node.js LTS
- npm

### Run Locally

```powershell
npm install
npm start
```

### Build the Windows Application

```powershell
npm run build
```

The build creates the Windows unpacked application in `dist\win-unpacked`. The `afterPack` hook updates `SkyPeek.exe` version metadata and embeds `icon.ico`.

## How It Works

- `main.js` manages the Electron lifecycle, window creation, navigation security, and notification permissions.
- `preload.js` provides a context-isolated bridge for Firebase push notifications.
- `scripts\afterPack.js` updates Windows executable metadata and embeds the application icon.
- `package.json` contains the Electron, build, and MSI configuration.
- `icon.ico` is the SkyPeek application icon.

The app restricts notification and geolocation permissions to the trusted SkyPeek origins, keeps authentication popups inside the application, and allows only one SkyPeek instance to run.

On Windows, geolocation also requires Location services and app-location access to be enabled in Settings. Trusted origins are `https://skypeekweather.com` and `https://www.skypeekweather.com`.

## Privacy and Safety

SkyPeek Desktop does not contain a separate weather database. It connects to the SkyPeek Weather web application and uses its account and notification features.

Weather information is informational and should not be the sole basis for safety decisions during an emergency. During severe weather, follow official alerts and emergency guidance. National Weather Service alerts are authoritative for US severe weather, but official alert text and emergency instructions should always be consulted directly.

