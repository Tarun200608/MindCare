// Only a rejected bearer token from our own API can end the current session.
export function watchSession(browser, apiUrl) {
  const original = browser.fetch;
  const origin = new URL(apiUrl, browser.location.href).origin;
  browser.fetch = async function (input, options) {
    const response = await original.call(browser, input, options);
    if (response.status === 401) {
      const url = new URL(input?.url ?? input, browser.location.href);
      const token = browser.localStorage.getItem("mindset_ner_token");
      const headers = new Headers(options?.headers ?? input?.headers);
      if (token && url.origin === origin && url.pathname.startsWith("/api/") &&
          headers.get("Authorization") === "Bearer " + token) {
        browser.dispatchEvent(new Event("mindcare:session-expired"));
      }
    }
    return response;
  };
  return () => { browser.fetch = original; };
}
