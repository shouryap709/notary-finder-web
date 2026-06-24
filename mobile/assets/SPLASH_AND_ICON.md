# Splash screen + app icon (feature 112)

The minimal "NF" mark (`icon.svg`) and the black/white wordmark splash are
defined here. A JS splash overlay (`src/components/Splash.tsx`) renders until the
first frame is ready and works without any native config. To make the splash
appear *before* the JS bundle loads and to install the real app icon, complete
the native steps below after running `npx react-native init` to generate the
`ios/` and `android/` projects.

## App icon
Generate the standard icon sets from `assets/icon.svg` (e.g. with
`@bam.tech/react-native-make`):

    npx react-native set-icon --path assets/icon.svg

This writes:
- iOS:  `ios/NotaryFinderMobile/Images.xcassets/AppIcon.appiconset/*`
- Android: `android/app/src/main/res/mipmap-*/ic_launcher.png`

## Native splash (react-native-splash-screen)
1. `cd ios && pod install`
2. iOS — add a `LaunchScreen` storyboard with a black background and the white
   `NotaryFinder` wordmark; in `AppDelegate.mm` call `[RNSplashScreen show];`.
3. Android — add `res/layout/launch_screen.xml` (black bg + wordmark) and a
   `SplashTheme`; in `MainActivity` call `SplashScreen.show(this)` and reference
   `SplashTheme` in `AndroidManifest.xml`.
4. `App.tsx` already calls `SplashScreen.hide()` on first mount.
