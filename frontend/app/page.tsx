"use client";

import { LikingDemo } from "@/components/LikingDemo";

export default function Page() {
  return (
    <div className="container">
      <div className="header-section">
        <div className="title-container">
          <div className="icon-container">
            <div className="like-icon">❤️</div>
            <div className="shield-icon">🛡️</div>
          </div>
          <h1>Encrypted Social Interactions</h1>
        </div>
        
        <div className="features-grid">
          <div className="feature-card">
            <div className="feature-icon">🔒</div>
            <h3>Fully Encrypted</h3>
            <p>All likes are encrypted on-chain using Zama's FHEVM technology</p>
          </div>
          <div className="feature-card">
            <div className="feature-icon">👤</div>
            <h3>Author-Only Decryption</h3>
            <p>Only post authors can decrypt and view the actual like counts</p>
          </div>
          <div className="feature-card">
            <div className="feature-icon">⚡</div>
            <h3>Instant Interactions</h3>
            <p>Like posts instantly while maintaining complete privacy</p>
          </div>
        </div>
      </div>
      
      <LikingDemo />
    </div>
  );
}


