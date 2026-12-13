/** Home screen + CarPlay dashboard widget: standings and today's games for the last league viewed. */
/** @type {import('@bacons/apple-targets/app.plugin').ConfigFunction} */
module.exports = (config) => ({
  type: 'widget',
  name: 'PlayTrackerWidget',
  displayName: 'PlayTracker',
  // containerBackground(for:) needs iOS 17. CarPlay itself needs iOS 26 on the phone.
  deploymentTarget: '17.0',
  frameworks: ['SwiftUI', 'WidgetKit'],
  images: {
    logo: '../../assets/playtracker-logo.png',
  },
  colors: {
    $accent: '#F97316',
    $widgetBackground: '#100246',
  },
  entitlements: {
    'com.apple.security.application-groups':
      config.ios.entitlements['com.apple.security.application-groups'],
  },
});
