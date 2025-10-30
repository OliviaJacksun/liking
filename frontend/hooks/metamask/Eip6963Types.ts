import { ethers } from "ethers";

export type EIP6963ProviderDetail = {
  info: {
    uuid: string;
    name: string;
    icon: string;
    rdns?: string;
  };
  provider: ethers.Eip1193Provider;
};

export type EIP6963AnnounceProviderEvent = {
  type: "eip6963:announceProvider";
  detail: EIP6963ProviderDetail;
};


