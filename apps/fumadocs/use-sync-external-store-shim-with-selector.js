export { useSyncExternalStore } from "react";

// useSyncExternalStoreWithSelector é uma versão com selector integrado
// Para React 19, usamos useSyncExternalStore com um selector simples
export function useSyncExternalStoreWithSelector(
  subscribe,
  getSnapshot,
  getServerSnapshot,
  selector = (x) => x,
  isEqual = Object.is,
) {
  const { useSyncExternalStore } = require("react");
  const snapshot = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot,
  );
  return selector(snapshot);
}
