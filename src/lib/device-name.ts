/** "Chrome on Android"-style label for the player's list of signed-in devices. */
export function deviceName(userAgent: string | null | undefined): string {
  const ua = userAgent ?? ""
  const os = /android/i.test(ua)
    ? "Android"
    : /iphone|ipad|ipod/i.test(ua)
      ? "iOS"
      : /windows/i.test(ua)
        ? "Windows"
        : /mac os x|macintosh/i.test(ua)
          ? "macOS"
          : /cros/i.test(ua)
            ? "ChromeOS"
            : /linux/i.test(ua)
              ? "Linux"
              : null
  const browser = /samsungbrowser/i.test(ua)
    ? "Samsung Internet"
    : /edg\//i.test(ua)
      ? "Edge"
      : /firefox|fxios/i.test(ua)
        ? "Firefox"
        : /crios|chrome/i.test(ua)
          ? "Chrome"
          : /safari/i.test(ua)
            ? "Safari"
            : null
  if (browser && os) return `${browser} on ${os}`
  return browser ?? os ?? "Web browser"
}
