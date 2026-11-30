const startup = document.getElementById('studio-startup')
const shell = document.querySelector('.shell')
if ('__TAURI__' in window) startup?.querySelector('a')?.remove()

try {
  const appUrl = new URL('./app.js?studio-start=2', import.meta.url)
  await import(appUrl.href)
  if (startup) startup.hidden = true
  if (shell instanceof HTMLElement) {
    shell.hidden = false
    shell.inert = false
  }
} catch (error) {
  const status = startup?.querySelector('[role="status"]')
  if (status) status.textContent = '作曲スタジオを開けませんでした。ページを再読み込みしてください。'
  console.error('OttoStudio startup failed', error)
}

export {}
