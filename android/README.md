# QUORUM for Android

Native Java app for Android 8.0 (API 26) and later. It reads the same fictional study archives as the website. No WebView, trading connection, account or network permission is used. External links open in other apps.

## Try it

1. Open Replay and select **Show a deciding vote** from the top-right menu. Star a session to save it on the device. Use the arrows, date picker or touch the chart to change sessions.
2. Select **Run flip test**. Switch votes and compare the single-day decision with the full-period curve.
3. Open Results for the cost comparison, drawdown, monthly results and position timeline. Evidence uses the separate 200 histories covering 2023–25.
4. Open Audit to find a date, inspect the six local checks, or export files. Android 10 and later save into Downloads. Older versions use the system document picker.
5. The menu includes both versions of the narrated website demonstration, a chapter picker for the full tour and a link to [YouTube](https://youtu.be/edIv4YOz38I). The videos show the desktop layout.

## Build a signed APK

Use Python 3.10+, JDK 17 or 21, Android SDK Platform 35 and Build Tools 35.0.1. Set JAVA_HOME to the JDK root and ANDROID_HOME to the SDK root. On Windows, the build also recognizes the default Android Studio paths. From the repository root run

```sh
python android/build.py
```

The build uses the local SDK tools and checked-in study files. It verifies the signature and writes [QUORUM-Android.apk](out/QUORUM-Android.apk) under the ignored output directory. Development builds use a per-user signing certificate created on first use in the user's .android/quorum-release folder. Back up this private directory separately to issue compatible updates. Never commit or distribute the signing files. A different developer's certificate cannot update the published APK in place.

The native interface and build scripts were created with OpenAI Codex. OpenAI Sound generated the English narration. Testing used an Android 16 x86_64 emulator. Physical devices and older Android versions remain unverified.
