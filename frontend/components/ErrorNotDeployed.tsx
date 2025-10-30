export const ErrorNotDeployed: React.FC<{ chainId: number | undefined }> = ({ chainId }) => {
  const getNetworkName = (chainId: number | undefined) => {
    switch (chainId) {
      case 1:
        return "Ethereum Mainnet";
      case 11155111:
        return "Sepolia Testnet";
      case 31337:
        return "Local Network";
      default:
        return `Network ${chainId}`;
    }
  };

  return (
    <div className="error-container">
      <div className="error-card">
        <div className="error-icon">⚠️</div>
        <h2>Smart Contract Not Deployed</h2>
        <p className="error-description">
          The Liking smart contract is not deployed on <strong>{getNetworkName(chainId)}</strong> (Chain ID: {chainId}).
        </p>
        
        <div className="setup-instructions">
          <h3>🛠️ Setup Instructions</h3>
          <div className="steps-container">
            <div className="step-item">
              <div className="step-number">1</div>
              <div className="step-content">
                <h4>Deploy Backend Contract</h4>
                <p>Run the deployment script in the backend directory</p>
                <code className="code-block">cd backend && npm run deploy</code>
              </div>
            </div>
            
            <div className="step-item">
              <div className="step-number">2</div>
              <div className="step-content">
                <h4>Generate ABI Files</h4>
                <p>Update the frontend with the contract addresses</p>
                <code className="code-block">cd frontend && npm run genabi</code>
              </div>
            </div>
            
            <div className="step-item">
              <div className="step-number">3</div>
              <div className="step-content">
                <h4>Restart the Application</h4>
                <p>Refresh this page after completing the setup</p>
              </div>
            </div>
          </div>
        </div>
        
        <div className="help-section">
          <div className="help-item">
            <span className="help-icon">💡</span>
            <p>Make sure your local blockchain network is running if you're testing locally</p>
          </div>
          <div className="help-item">
            <span className="help-icon">🔗</span>
            <p>Verify you're connected to the correct network in MetaMask</p>
          </div>
        </div>
        
        <button 
          onClick={() => window.location.reload()} 
          className="retry-button"
        >
          🔄 Refresh Page
        </button>
      </div>
    </div>
  );
};


