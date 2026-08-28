/**
 * Triggers a browser file download from a same-session, cookie-authenticated
 * URL (e.g. an .xlsx export endpoint). A synthetic anchor click is a real
 * top-level navigation as far as the browser's cookie policy is concerned,
 * so the httpOnly auth cookie (SameSite=Lax) rides along even though the API
 * is on a different origin — no need to fetch a blob and juggle it in JS.
 */
export function triggerDownload(url: string) {
  const a = document.createElement('a')
  a.href = url
  a.rel = 'noopener'
  document.body.appendChild(a)
  a.click()
  a.remove()
}
