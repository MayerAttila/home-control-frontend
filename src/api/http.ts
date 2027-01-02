let csrf = "";
export function setCsrf(value: string) {
  csrf = value;
}
export async function http<T>(
  path: string,
  input?: object,
  timeout = 70000,
): Promise<T> {
  const binary = input instanceof ArrayBuffer;
  if (!navigator.onLine && path !== "identity")
    throw Error("Nincs hálózati kapcsolat.");
  const response = await fetch("/api/v1/" + path, {
    method: input === undefined ? "GET" : "POST",
    credentials: "same-origin",
    mode: "same-origin",
    referrerPolicy: "same-origin",
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(timeout),
    headers: {
      "X-Home-Control": "web",
      ...(input !== undefined && csrf ? { "X-HC-CSRF": csrf } : {}),
      ...(input === undefined
        ? {}
        : {
            "Content-Type": binary
              ? "application/octet-stream"
              : "application/json",
          }),
    },
    body: binary ? input : JSON.stringify(input),
  });
  if (response.status === 401 && path !== "session/login") {
    window.dispatchEvent(new Event("session-expired"));
    throw Error(path === "session" ? "" : "Bejelentkezés szükséges.");
  }
  const id = response.headers.get("x-request-id");
  if (!response.ok && id && /^[a-f0-9]{24}$/.test(id))
    console.warn(
      JSON.stringify({
        service: "web",
        status: response.status,
        request_id: id,
      }),
    );
  if (path === "identity" && !response.ok) {
    const ref = id && /^[a-f0-9]{24}$/.test(id) ? " · " + id.slice(0, 8) : "";
    throw Error(
      (response.status === 403
        ? "A kiszolgáló elutasította a böngésző kérését. Nyisd meg a címet közvetlenül Safariban."
        : "A bejelentkezési szolgáltatás hibát jelzett.") +
        " (" +
        response.status +
        ")" +
        ref,
    );
  }
  const data = await response.json();
  if (!response.ok)
    throw Error(data?.error?.message || "A szerver elutasította a kérést.");
  return data;
}
export function jelly<T>(action: string, input: object = {}) {
  return http<T>("media/jellyfin", { action, input });
}
export function failure(e: unknown) {
  return {
    error:
      e instanceof Error && e.name === "Error"
        ? e.message
        : "Nem érhető el a Home Control API.",
  };
}
export const uncertain =
  "Nincs visszaigazolás. Ellenőrizd a Letöltések oldalt, mielőtt újra próbálod.";
