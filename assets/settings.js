// The original Istio page already stores the site-wide theme under this key.
function settingKey(key) {
  return key === 'theme' ? 'istio-sheet:theme' : document.documentElement.dataset.sheet + '-sheet:' + key
}

function readSetting(key, fallback) {
  try { return JSON.parse(localStorage.getItem(settingKey(key))) ?? fallback }
  catch { return fallback }
}

function saveSetting(key, value) {
  try { localStorage.setItem(settingKey(key), JSON.stringify(value)) } catch {}
}

function syncTheme() {
  document.documentElement.dataset.theme = readSetting('theme', 'light') === 'dark' ? 'dark' : 'light'
}

syncTheme()
