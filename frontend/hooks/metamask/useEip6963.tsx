import { useEffect, useState } from "react";
import { EIP6963AnnounceProviderEvent, EIP6963ProviderDetail } from "./Eip6963Types";

export function useEip6963() {
  const [providers, setProviders] = useState<EIP6963ProviderDetail[]>([]);
  const [error, setError] = useState<Error | undefined>(undefined);

  useEffect(() => {
    try {
      setProviders([]);
      setError(undefined);

      const onAnnouncement = (event: EIP6963AnnounceProviderEvent) => {
        setProviders((current) => {
          const next = current.concat([event.detail]);
          return next.filter(
            (p, index) =>
              next.findIndex((other) => other.info.uuid === p.info.uuid) === index
          );
        });
      };

      window.addEventListener("eip6963:announceProvider", onAnnouncement as never);
      window.dispatchEvent(new Event("eip6963:requestProvider"));

      return () => {
        window.removeEventListener("eip6963:announceProvider", onAnnouncement as never);
      };
    } catch (e) {
      setError(e as Error);
    }
  }, []);

  return { providers, error };
}


