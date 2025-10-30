"use client";

import { ethers } from "ethers";
import {
  RefObject,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { FhevmInstance } from "@/fhevm/fhevmTypes";
import { FhevmDecryptionSignature } from "@/fhevm/FhevmDecryptionSignature";
import { GenericStringStorage } from "@/fhevm/GenericStringStorage";

import { LikingAddresses } from "@/abi/LikingAddresses";
import { LikingABI } from "@/abi/LikingABI";

export type ClearValueType = {
  handle: string;
  clear: string | bigint | boolean;
};

export type PostItem = {
  postId: bigint;
  author: string;
  contentHash: string; // 0x..
  timestamp: number;
  likeHandle?: string; // ciphertext handle
  likeClear?: bigint; // clear count if decrypted
};

type LikingInfoType = {
  abi: typeof LikingABI.abi;
  address?: `0x${string}`;
  chainId?: number;
  chainName?: string;
};

function getLikingByChainId(chainId: number | undefined): LikingInfoType {
  if (!chainId) {
    return { abi: LikingABI.abi };
  }
  const entry =
    LikingAddresses[chainId.toString() as keyof typeof LikingAddresses] as
      | { address: string; chainId?: number; chainName?: string }
      | undefined;
  if (!entry || !entry.address || entry.address === ethers.ZeroAddress) {
    return { abi: LikingABI.abi, chainId };
  }
  return {
    address: entry?.address as `0x${string}` | undefined,
    chainId: entry?.chainId ?? chainId,
    chainName: entry?.chainName,
    abi: LikingABI.abi,
  };
}

export const useLiking = (parameters: {
  instance: FhevmInstance | undefined;
  fhevmDecryptionSignatureStorage: GenericStringStorage;
  chainId: number | undefined;
  ethersSigner: ethers.JsonRpcSigner | undefined;
  ethersReadonlyProvider: ethers.ContractRunner | undefined;
  sameChain: RefObject<(chainId: number | undefined) => boolean>;
  sameSigner: RefObject<
    (ethersSigner: ethers.JsonRpcSigner | undefined) => boolean
  >;
}) => {
  const {
    instance,
    fhevmDecryptionSignatureStorage,
    chainId,
    ethersSigner,
    ethersReadonlyProvider,
    sameChain,
    sameSigner,
  } = parameters;

  const [posts, setPosts] = useState<PostItem[]>([]);
  const [message, setMessage] = useState<string>("");
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [isPublishing, setIsPublishing] = useState<boolean>(false);
  const [isLiking, setIsLiking] = useState<boolean>(false);
  const [isDecrypting, setIsDecrypting] = useState<boolean>(false);

  const likingRef = useRef<LikingInfoType | undefined>(undefined);
  const isRefreshingRef = useRef<boolean>(isRefreshing);
  const isPublishingRef = useRef<boolean>(isPublishing);
  const isLikingRef = useRef<boolean>(isLiking);
  const isDecryptingRef = useRef<boolean>(isDecrypting);

  const liking = useMemo(() => {
    const c = getLikingByChainId(chainId);
    likingRef.current = c;
    if (chainId !== undefined && !c.address) {
      setMessage(`No contract address configured for chainId=${chainId}.`);
    } else {
      setMessage("");
    }
    return c;
  }, [chainId]);

  const isDeployed = useMemo(() => {
    if (!liking) return undefined;
    return Boolean(liking.address) && liking.address !== ethers.ZeroAddress;
  }, [liking]);

  const refreshAll = useCallback(async () => {
    if (isRefreshingRef.current) return;
    if (!liking.address || !ethersReadonlyProvider) {
      setPosts([]);
      return;
    }
    isRefreshingRef.current = true;
    setIsRefreshing(true);

    const thisChainId = liking.chainId;
    const thisAddress = liking.address;
    const contract = new ethers.Contract(thisAddress, liking.abi, ethersReadonlyProvider);

    try {
      const count: bigint = await contract.getPostCount();
      const next: PostItem[] = [];
      for (let i = 1n; i <= count; i++) {
        const [author, contentHash, timestamp]: [string, string, bigint] = await contract.getPost(i);
        const handle: string = await contract.getEncryptedLikeCount(i);
        next.push({
          postId: i,
          author,
          contentHash,
          timestamp: Number(timestamp),
          likeHandle: handle,
        });
      }
      if (sameChain.current(thisChainId) && thisAddress === likingRef.current?.address) {
        setPosts(next);
      }
    } catch (e) {
      setMessage("Liking refresh failed: " + (e as Error).message);
    } finally {
      isRefreshingRef.current = false;
      setIsRefreshing(false);
    }
  }, [ethersReadonlyProvider, sameChain, liking.address, liking.abi, liking.chainId]);

  useEffect(() => { refreshAll(); }, [refreshAll]);

  const publish = useCallback(async (content: string) => {
    if (isPublishingRef.current) return;
    if (!liking.address || !ethersSigner || !content) return;

    isPublishingRef.current = true;
    setIsPublishing(true);
    setMessage("Publishing post...");

    const thisChainId = liking.chainId;
    const thisAddress = liking.address;
    const c = new ethers.Contract(thisAddress, liking.abi, ethersSigner);

    try {
      // Create on-chain content hash from raw content
      const contentHash = ethers.keccak256(ethers.toUtf8Bytes(content));
      const tx: ethers.TransactionResponse = await c.createPost(contentHash);
      const receipt = await tx.wait();
      setMessage(`Post created (status=${receipt?.status})`);
      if (sameChain.current(thisChainId) && thisAddress === likingRef.current?.address) {
        await refreshAll();
      }
    } catch (e) {
      setMessage("Publish failed: " + (e as Error).message);
    } finally {
      isPublishingRef.current = false;
      setIsPublishing(false);
    }
  }, [ethersSigner, liking.address, liking.abi, sameChain, liking.chainId, refreshAll]);

  const like = useCallback(async (postId: bigint) => {
    if (isLikingRef.current) return;
    if (!liking.address || !instance || !ethersSigner) return;

    isLikingRef.current = true;
    setIsLiking(true);
    setMessage(`Liking post ${postId}...`);

    const thisChainId = liking.chainId;
    const thisAddress = liking.address;
    const c = new ethers.Contract(thisAddress, liking.abi, ethersSigner);

    try {
      await new Promise((r) => setTimeout(r, 100));

      const input = instance.createEncryptedInput(thisAddress, ethersSigner.address);
      input.addBool(true);
      const enc = await input.encrypt();

      const tx: ethers.TransactionResponse = await c.likePost(
        postId,
        enc.handles[0],
        enc.inputProof
      );
      const receipt = await tx.wait();
      setMessage(`Like tx sent status=${receipt?.status}`);
      if (sameChain.current(thisChainId) && thisAddress === likingRef.current?.address) {
        await refreshAll();
      }
    } catch (e) {
      setMessage("Like failed: " + (e as Error).message);
    } finally {
      isLikingRef.current = false;
      setIsLiking(false);
    }
  }, [ethersSigner, instance, liking.address, liking.abi, sameChain, liking.chainId, refreshAll]);

  const decryptLike = useCallback(async (postId: bigint, handle: string | undefined) => {
    if (isDecryptingRef.current) return;
    if (!liking.address || !instance || !ethersSigner || !handle) return;

    isDecryptingRef.current = true;
    setIsDecrypting(true);
    setMessage("Start decrypt like count...");

    const thisChainId = liking.chainId;
    const thisAddress = liking.address;

    try {
      const sig: FhevmDecryptionSignature | null = await FhevmDecryptionSignature.loadOrSign(
        instance,
        [thisAddress as `0x${string}`],
        ethersSigner,
        fhevmDecryptionSignatureStorage
      );
      if (!sig) {
        setMessage("Unable to build FHEVM decryption signature");
        return;
      }

      const res = await instance.userDecrypt(
        [{ handle, contractAddress: thisAddress }],
        sig.privateKey,
        sig.publicKey,
        sig.signature,
        sig.contractAddresses,
        sig.userAddress,
        sig.startTimestamp,
        sig.durationDays
      );

      if (!sameChain.current(thisChainId) || thisAddress !== likingRef.current?.address) {
        setMessage("Ignore decryption (stale)");
        return;
      }

      setPosts((prev) => prev.map((p) => p.postId === postId ? { ...p, likeClear: res[handle] as bigint } : p));
      setMessage(`Decrypted like count for post ${postId}`);
    } catch (e) {
      setMessage("Decrypt failed: " + (e as Error).message);
    } finally {
      isDecryptingRef.current = false;
      setIsDecrypting(false);
    }
  }, [ethersSigner, instance, fhevmDecryptionSignatureStorage, liking.address, sameChain, liking.chainId]);

  return {
    contractAddress: liking.address,
    isDeployed,
    posts,
    isRefreshing,
    isPublishing,
    isLiking,
    isDecrypting,
    message,
    publish,
    like,
    refreshAll,
    decryptLike,
  };
};


