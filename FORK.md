# OneTab

OneTab is an unofficial fork of [Bonjourr](https://github.com/victrme/Bonjourr), the minimalist start page
by Victor Azevedo and Tahoe Beetschen. All credit for the original project goes to its authors.
If you like it, consider supporting them: https://ko-fi.com/bonjourr

OneTab is distributed under the same licence as Bonjourr, the GNU General Public License v3.0 (see LICENSE.md).

Based on Bonjourr 22.4.0. OneTab versions start at 1.0; the first public build is 1.4.

## Changes from Bonjourr

- New tabs on Brave for Android open OneTab: the service worker redirects the browser's own new tab page
  (Brave ignores `chrome_url_overrides` for new tabs there). Adds the `tabs` permission.
- One UI look: fixed blue background for day and night, rounded surfaces, blue switches.
- The browser toolbar colour follows the background (`meta theme-color`).
- Removed: background images and all background settings, weather, clock and date, greetings, notes, search bar,
  quotes, pomodoro, layout editor, page layout, custom CSS, tab appearance, link groups, notifications,
  store review popups, uninstall page. OneTab is only quick links.
- Fonts load from Google Fonts instead of Fontsource.
- Settings button at the bottom left, half size, opens with a double tap.
- Background option (system, always light, always dark, at night) always visible.
- New name and logo.
- Spanish only: other languages, the language selector and the translation system removed.
