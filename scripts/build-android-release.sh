#!/usr/bin/env bash
set -euo pipefail

if ! command -v java >/dev/null 2>&1; then
  echo "ERROR: JDK 17+ is required to build Android APK/AAB binaries."
  exit 1
fi

if [ -z "${ANDROID_HOME:-}" ] && [ -z "${ANDROID_SDK_ROOT:-}" ]; then
  echo "ERROR: ANDROID_HOME or ANDROID_SDK_ROOT must point to your Android SDK."
  exit 1
fi

if [ ! -f "android/keystore.properties" ]; then
  echo "WARNING: android/keystore.properties not found."
  echo "Copy android/keystore.properties.example to android/keystore.properties with your upload keystore credentials for a signed Play Store AAB."
fi

npm run cap:sync
cd android
./gradlew clean bundleRelease assembleRelease

echo ""
echo "Build outputs:"
echo "  Signed/Release AAB: android/app/build/outputs/bundle/release/app-release.aab"
echo "  Signed/Release APK: android/app/build/outputs/apk/release/app-release.apk"
