# Deep linking (feature 125)

JS routing lives in `src/navigation/linking.ts` and is wired into the
`NavigationContainer`. After generating the native projects, register the
`notaryfinder://` scheme:

## iOS — `ios/NotaryFinderMobile/Info.plist`
```xml
<key>CFBundleURLTypes</key>
<array>
  <dict>
    <key>CFBundleURLSchemes</key>
    <array><string>notaryfinder</string></array>
  </dict>
</array>
```
And in `AppDelegate.mm`, forward `openURL`/`continueUserActivity` to
`RCTLinkingManager` (per the React Navigation deep-linking guide).

## Android — `android/app/src/main/AndroidManifest.xml`
```xml
<intent-filter>
  <action android:name="android.intent.action.VIEW" />
  <category android:name="android.intent.category.DEFAULT" />
  <category android:name="android.intent.category.BROWSABLE" />
  <data android:scheme="notaryfinder" />
</intent-filter>
```

## Push payloads
A push notification should include a `link` field, e.g.
`{ "link": "notaryfinder://job/abc123" }`. Tapping it routes to `JobDetail`
on cold start, foreground, and background because React Navigation's `linking`
handles the initial URL and subsequent `Linking` events automatically.
