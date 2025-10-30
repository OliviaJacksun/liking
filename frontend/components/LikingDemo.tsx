"use client";

import { useMemo, useRef, useState } from "react";
import { useMetaMaskEthersSigner } from "@/hooks/metamask/useMetaMaskEthersSigner";
import { useFhevm } from "@/fhevm/useFhevm";
import { useInMemoryStorage } from "@/hooks/useInMemoryStorage";
import { useLiking } from "@/hooks/useLiking";
import { ErrorNotDeployed } from "@/components/ErrorNotDeployed";

export const LikingDemo: React.FC = () => {
  const { provider, chainId, isConnected, connect, ethersSigner, ethersReadonlyProvider, sameChain, sameSigner } = useMetaMaskEthersSigner();

  const { instance } = useFhevm({
    provider: provider,
    chainId: chainId,
    enabled: true,
    initialMockChains: { 31337: "http://localhost:8545" },
  });

  const { storage } = useInMemoryStorage();

  const liking = useLiking({
    instance,
    chainId,
    ethersSigner,
    ethersReadonlyProvider,
    fhevmDecryptionSignatureStorage: storage,
    sameChain,
    sameSigner,
  });

  const [content, setContent] = useState("");

  const isReady = useMemo(() => {
    return isConnected && chainId !== undefined;
  }, [isConnected, chainId]);

  if (!isReady) {
    return (
      <div className="connect-container">
        <div className="connect-card">
          <div className="connect-icon">🦊</div>
          <h2>Connect Your Wallet</h2>
          <p>To start creating and liking posts with encrypted privacy, please connect your MetaMask wallet.</p>
          <button onClick={connect} className="connect-button">
            Connect MetaMask
          </button>
          <div className="connect-info">
            <small>Make sure you have MetaMask installed and unlocked</small>
          </div>
        </div>
      </div>
    );
  }

  if (liking.isDeployed === false) {
    return <ErrorNotDeployed chainId={chainId} />;
  }

  const getStatusMessage = () => {
    if (!liking.message) return null;
    
    const isSuccess = liking.message.includes('success') || liking.message.includes('published') || liking.message.includes('liked');
    const isError = liking.message.includes('error') || liking.message.includes('failed');
    
    let className = 'status-message';
    if (isSuccess) className += ' status-success';
    else if (isError) className += ' status-error';
    else className += ' status-warning';
    
    return <div className={className}>{liking.message}</div>;
  };

  return (
    <div className="demo-container">
      <div className="create-post-section">
        <div className="card">
          <div className="section-header">
            <h2>✍️ Create New Post</h2>
            <p>Share your thoughts with the community. Your post will be stored on-chain with encrypted like counts.</p>
          </div>
          
          <div className="input-container">
            <textarea
              placeholder="What's on your mind? Share your thoughts with the community..."
              value={content}
              onChange={(e) => setContent(e.target.value)}
              rows={3}
              maxLength={280}
            />
            <div className="input-footer">
              <small className="char-count">{content.length}/280 characters</small>
            </div>
          </div>
          
          <div className="publish-section">
            <button 
              onClick={() => liking.publish(content)} 
              disabled={!content.trim() || liking.isPublishing}
              className="publish-button"
            >
              {liking.isPublishing ? (
                <>
                  <span className="loading-spinner"></span>
                  Publishing...
                </>
              ) : (
                <>
                  📝 Publish Post
                </>
              )}
            </button>
            {getStatusMessage()}
          </div>
        </div>
      </div>

      <div className="posts-section">
        <div className="card">
          <div className="section-header">
            <h2>💬 Community Posts</h2>
            <div className="posts-info">
              <div className="info-badge">
                <span className="info-icon">🔒</span>
                Like counts are encrypted
              </div>
              <button 
                onClick={() => window.location.reload()} 
                className="button-secondary refresh-button"
                disabled={liking.isRefreshing}
              >
                {liking.isRefreshing ? (
                  <>
                    <span className="loading-spinner"></span>
                    Refreshing...
                  </>
                ) : (
                  <>
                    🔄 Refresh
                  </>
                )}
              </button>
            </div>
          </div>
          
          {liking.posts.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">📭</div>
              <h3>No posts yet</h3>
              <p>Be the first to share something with the community!</p>
            </div>
          ) : (
            <div className="posts-list">
              {liking.posts.map((p) => (
                <div key={p.postId.toString()} className="post-item">
                  <div className="post-header">
                    <div className="post-id">Post #{p.postId.toString()}</div>
                    <div className="post-date">
                      {new Date(p.timestamp * 1000).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </div>
                  </div>
                  
                  <div className="post-meta">
                    <div className="author-info">
                      <span className="author-label">Author:</span>
                      <span className="author-address">{`${p.author.slice(0, 6)}...${p.author.slice(-4)}`}</span>
                    </div>
                    <div className="content-hash">
                      <span className="hash-label">Content Hash:</span>
                      <span className="hash-value">{`${p.contentHash.slice(0, 10)}...${p.contentHash.slice(-8)}`}</span>
                    </div>
                  </div>
                  
                  <div className="post-actions">
                    <button 
                      onClick={() => liking.like(p.postId)} 
                      disabled={liking.isLiking}
                      className="like-button"
                    >
                      {liking.isLiking ? (
                        <>
                          <span className="loading-spinner"></span>
                          Liking...
                        </>
                      ) : (
                        <>
                          ❤️ Like Post
                        </>
                      )}
                    </button>
                    
                    <button 
                      onClick={() => liking.decryptLike(p.postId, p.likeHandle)} 
                      disabled={liking.isDecrypting || !p.likeHandle}
                      className="button-secondary decrypt-button"
                    >
                      {liking.isDecrypting ? (
                        <>
                          <span className="loading-spinner"></span>
                          Decrypting...
                        </>
                      ) : (
                        <>
                          🔓 Decrypt Likes
                        </>
                      )}
                    </button>
                    
                    <div className="like-count">
                      <span className="like-icon">❤️</span>
                      <span className="count-value">
                        {p.likeClear !== undefined ? String(p.likeClear) : "Encrypted"}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};


