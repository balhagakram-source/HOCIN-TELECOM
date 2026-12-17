# HOCIN-TELECOM

Android app project for the HOCIN TELECOM phone-repair shop manager. The app
loads the existing offline web app from `app/src/main/assets/index.html`; its
repair, stock, sales, profit, backup, and Bluetooth printer features are kept.

## Build locally

Install JDK 17, Android SDK Platform 35, and Gradle 8.9, then run:

```sh
gradle assembleDebug
```

The debug APK is written to
`app/build/outputs/apk/debug/app-debug.apk`.

## Download from GitHub Actions

The `Build HOCIN TELECOM APK` workflow runs on pushes and pull requests to
`main`, or can be started from the repository's **Actions** tab with **Run
workflow**. Open a successful run, scroll to **Artifacts**, and download
`HOCIN-TELECOM-debug-apk`. The downloaded ZIP contains `app-debug.apk`.