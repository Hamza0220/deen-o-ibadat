/**
 * Install-to-home-screen plumbing shared by the root layout (server) and
 * <InstallApp> (client).
 */

/** Fired when the install prompt becomes available or is used, so the button updates. */
export const READY_EVENT = "dio-install-change";

/**
 * Inline script for the root layout: the browser can offer the install prompt
 * before React has loaded, so it is caught and kept until the button asks for it.
 */
export const INSTALL_CAPTURE_SCRIPT = `window.addEventListener("beforeinstallprompt",function(e){e.preventDefault();window.__dioInstall=e;window.dispatchEvent(new Event("${READY_EVENT}"))});window.addEventListener("appinstalled",function(){window.__dioInstall=null;window.dispatchEvent(new Event("${READY_EVENT}"))});`;
