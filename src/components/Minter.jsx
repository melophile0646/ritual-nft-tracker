import React, { useState } from 'react';
import { Cpu, PlusCircle, AlertCircle, ExternalLink, ShieldCheck, CheckCircle2 } from 'lucide-react';
import { deployNFTCollection, mintNFT } from '../utils/web3';
import { ethers } from 'ethers';

export default function Minter({ 
  account, 
  provider, 
  isCorrectNetwork, 
  onConnect, 
  setVerifyParams, 
  setActiveTab, 
  onDeploySuccess, 
  networkKey = 'ritualTestnet' 
}) {
  const [activeSubTab, setActiveSubTab] = useState('deploy'); // 'deploy' or 'mint'
  
  // Deploy states
  const [collectionName, setCollectionName] = useState('Ritual AI Collection');
  const [collectionSymbol, setCollectionSymbol] = useState('RITAI');
  const [deploying, setDeploying] = useState(false);
  const [deployedAddress, setDeployedAddress] = useState('');
  const [deployError, setDeployError] = useState(null);

  // Mint states
  const [targetContract, setTargetContract] = useState('');
  const [recipient, setRecipient] = useState(account || '');
  const [nftName, setNftName] = useState('Ritual Neural Agent');
  const [nftDescription, setNftDescription] = useState('Decentralized AI computation node NFT.');
  const [useOnchainArt, setUseOnchainArt] = useState(true);
  const [customImageUrl, setCustomImageUrl] = useState('https://picsum.photos/400');
  const [minting, setMinting] = useState(false);
  const [mintResult, setMintResult] = useState(null);
  const [mintError, setMintError] = useState(null);

  // Pre-fill recipient when account changes
  React.useEffect(() => {
    if (account && !recipient) {
      setRecipient(account);
    }
  }, [account]);

  // Handle contract deployment
  const handleDeploy = async (e) => {
    e.preventDefault();
    if (!provider) {
      setDeployError('Please connect your wallet first.');
      return;
    }
    setDeploying(true);
    setDeployError(null);
    setDeployedAddress('');
    try {
      const address = await deployNFTCollection(provider, collectionName.trim(), collectionSymbol.trim());
      setDeployedAddress(address);
      setTargetContract(address); // Pre-fill mint form
      if (onDeploySuccess) onDeploySuccess(address);
    } catch (err) {
      console.error(err);
      setDeployError(err.message || 'Deployment failed. Make sure you have RITUAL testnet tokens for gas.');
    } finally {
      setDeploying(false);
    }
  };

  // Helper to generate a unique generative SVG based on name
  const generateOnchainSvg = (name) => {
    const seed = name.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
    const angle = seed % 360;
    const hue1 = seed % 360;
    const hue2 = (seed + 120) % 360;
    
    // An abstract geometric design with forest green and gold tints matching Ritual branding
    const svg = `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" width="100%" height="100%">
        <defs>
          <linearGradient id="grad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="hsl(${hue1}, 65%, 25%)" />
            <stop offset="100%" stop-color="hsl(${hue2}, 60%, 15%)" />
          </linearGradient>
          <linearGradient id="gold" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stop-color="#c29d38" />
            <stop offset="100%" stop-color="#fdf8e7" stop-opacity="0.6" />
          </linearGradient>
        </defs>
        
        {/* Background */}
        <rect width="400" height="400" fill="url(#grad)" />
        
        {/* Abstract Geometries */}
        <circle cx="200" cy="200" r="140" fill="none" stroke="url(#gold)" stroke-width="2" stroke-opacity="0.4" />
        <circle cx="200" cy="200" r="100" fill="none" stroke="url(#gold)" stroke-width="4" stroke-opacity="0.6" />
        
        {/* Rotated Square matching Ritual Celtic style logo */}
        <rect x="135" y="135" width="130" height="130" rx="10" transform="rotate(${angle + 45} 200 200)" fill="none" stroke="url(#gold)" stroke-width="3" />
        
        {/* Central Core Circle representing AI neuron */}
        <circle cx="200" cy="200" r="24" fill="#0d5c3a" stroke="#c29d38" stroke-width="2" />
        
        {/* Typography */}
        <text x="200" y="340" fill="#fafaf6" font-family="'Outfit', sans-serif" font-weight="bold" font-size="16" text-anchor="middle" letter-spacing="1">${name.toUpperCase()}</text>
        <text x="200" y="360" fill="#c29d38" font-family="'Outfit', sans-serif" font-weight="600" font-size="10" text-anchor="middle" opacity="0.8">RITUAL FULL ON-CHAIN ASSET</text>
      </svg>
    `;
    
    return `data:image/svg+xml;utf8,${encodeURIComponent(svg.trim())}`;
  };

  // Handle NFT minting
  const handleMint = async (e) => {
    e.preventDefault();
    if (!provider) {
      setMintError('Please connect your wallet first.');
      return;
    }
    if (!ethers.isAddress(targetContract)) {
      setMintError('Please enter a valid NFT contract address (0x...)');
      return;
    }
    if (!ethers.isAddress(recipient)) {
      setMintError('Please enter a valid recipient wallet address (0x...)');
      return;
    }

    setMinting(true);
    setMintError(null);
    setMintResult(null);

    try {
      // 1. Construct image data URI (SVG or Custom HTTP URL)
      const imageUrl = useOnchainArt ? generateOnchainSvg(nftName) : customImageUrl.trim();
      
      // 2. Build metadata object
      const metadata = {
        name: nftName.trim(),
        description: nftDescription.trim(),
        image: imageUrl,
        attributes: [
          { trait_type: 'Computation Network', value: 'Ritual Testnet' },
          { trait_type: 'On-chain Metadata', value: useOnchainArt ? 'True' : 'False' },
          { trait_type: 'Minted At Epoch', value: Math.floor(Date.now() / 1000).toString() }
        ]
      };

      // 3. Convert metadata to base64 Data URI
      const metadataString = JSON.stringify(metadata);
      const base64Metadata = btoa(unescape(encodeURIComponent(metadataString)));
      const tokenURIString = `data:application/json;base64,${base64Metadata}`;

      // 4. Trigger mint transaction
      const receipt = await mintNFT(provider, targetContract.trim(), recipient.trim(), tokenURIString);
      setMintResult({
        contractAddress: targetContract.trim(),
        tokenId: receipt.tokenId,
        txHash: receipt.transactionHash,
      });
      if (onDeploySuccess) onDeploySuccess(targetContract.trim());
    } catch (err) {
      console.error(err);
      setMintError(err.message || 'Minting failed. Verify you are connected to Ritual Testnet and have enough gas.');
    } finally {
      setMinting(false);
    }
  };

  // Shortcut to verify minted NFT
  const handleVerifyShortcut = () => {
    if (mintResult) {
      setVerifyParams(mintResult.contractAddress, mintResult.tokenId);
      setActiveTab('verify');
    }
  };

  if (networkKey !== 'ritualTestnet') {
    return (
      <div className="card text-center" style={{ padding: '4rem 2rem' }}>
        <Cpu size={48} style={{ color: 'var(--primary-green)', opacity: 0.35, marginBottom: '1rem' }} />
        <h3>Minter Sandbox Restricted</h3>
        <p style={{ color: 'var(--text-muted)', maxWidth: '480px', margin: '0.5rem auto 1.5rem' }}>
          The developer sandbox (deploying custom smart contracts and minting test vector art) is a feature specifically configured for the <strong>Ritual Testnet</strong>.
        </p>
        <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
          To use this sandbox, please select <strong>Ritual Testnet</strong> from the network dropdown in the header.
        </p>
      </div>
    );
  }

  return (
    <div className="card">
      {/* Sub tabs */}
      <div style={styles.subTabHeader}>
        <button 
          onClick={() => {
            setActiveSubTab('deploy');
            setMintResult(null);
            setMintError(null);
            setDeployError(null);
          }}
          style={{
            ...styles.subTabBtn,
            borderBottomColor: activeSubTab === 'deploy' ? 'var(--primary-green)' : 'transparent',
            color: activeSubTab === 'deploy' ? 'var(--primary-green)' : 'var(--text-muted)',
          }}
        >
          <Cpu size={18} />
          Deploy NFT Contract
        </button>
        <button 
          onClick={() => {
            setActiveSubTab('mint');
            setMintResult(null);
            setMintError(null);
            setDeployError(null);
          }}
          style={{
            ...styles.subTabBtn,
            borderBottomColor: activeSubTab === 'mint' ? 'var(--primary-green)' : 'transparent',
            color: activeSubTab === 'mint' ? 'var(--primary-green)' : 'var(--text-muted)',
          }}
        >
          <PlusCircle size={18} />
          Mint Test NFT
        </button>
      </div>

      {account && !isCorrectNetwork && (
        <div className="alert alert-warning" style={{ marginTop: '1rem' }}>
          <AlertCircle size={20} />
          <div>
            <h4 style={{ fontWeight: '700', marginBottom: '0.15rem' }}>Switch Network Required</h4>
            <p style={{ fontSize: '0.85rem', marginBottom: '0.5rem' }}>
              Your wallet is connected, but you are not synchronized with the selected <strong>Ritual Testnet</strong>. Please switch networks in MetaMask to run transactions.
            </p>
            <button 
              onClick={onConnect} 
              className="btn btn-secondary" 
              style={{ width: 'auto', padding: '0.4rem 0.8rem', fontSize: '0.85rem' }}
            >
              Sync MetaMask to Ritual Testnet
            </button>
          </div>
        </div>
      )}

      {!account && (
        <div className="alert alert-warning" style={{ marginTop: '1rem' }}>
          <AlertCircle size={20} />
          <div>Please connect your MetaMask wallet in the top right to deploy contracts or mint NFTs.</div>
        </div>
      )}

      {/* Deploy Contract Section */}
      {activeSubTab === 'deploy' && (
        <div style={{ marginTop: '1.5rem' }}>
          <h3 style={{ fontSize: '1.25rem', marginBottom: '0.5rem' }}>Deploy a New ERC-721 Smart Contract</h3>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '1.5rem' }}>
            Instantiate your own token standard directly on the Ritual Testnet. This compiles down to a lightweight contract that lets you mint custom NFTs.
          </p>

          <form onSubmit={handleDeploy} style={{ maxWidth: '560px' }}>
            <div className="form-group">
              <label className="form-label">Collection Name</label>
              <input 
                type="text" 
                value={collectionName} 
                onChange={(e) => setCollectionName(e.target.value)} 
                className="form-input"
                required
                disabled={deploying || !account}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Collection Symbol</label>
              <input 
                type="text" 
                value={collectionSymbol} 
                onChange={(e) => setCollectionSymbol(e.target.value)} 
                className="form-input text-mono"
                required
                disabled={deploying || !account}
              />
            </div>

            <button 
              type="submit" 
              className="btn btn-primary" 
              disabled={deploying || !account}
              style={{ marginTop: '0.5rem' }}
            >
              {deploying ? 'Deploying to Ritual (Awaiting Block)...' : 'Deploy Collection'}
            </button>
          </form>

          {deployedAddress && (
            <div className="alert alert-success" style={{ marginTop: '1.5rem' }}>
              <CheckCircle2 size={24} style={{ color: 'var(--status-success)', flexShrink: 0 }} />
              <div>
                <h4 style={{ fontWeight: '700', marginBottom: '0.25rem' }}>Collection Deployed!</h4>
                <p style={{ fontSize: '0.85rem', marginBottom: '0.5rem' }}>
                  Your contract has been deployed successfully to the Ritual Testnet.
                </p>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <span className="text-mono break-all" style={{ fontWeight: '700', fontSize: '0.9rem' }}>{deployedAddress}</span>
                  <a 
                    href={`https://explorer.ritualfoundation.org/token/${deployedAddress}`} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    style={{ display: 'inline-flex', alignItems: 'center', color: 'var(--primary-green)', fontWeight: '700', fontSize: '0.85rem' }}
                  >
                    View Explorer <ExternalLink size={12} style={{ marginLeft: '2px' }} />
                  </a>
                </div>
                <button 
                  onClick={() => {
                    setTargetContract(deployedAddress);
                    setActiveSubTab('mint');
                  }} 
                  className="btn btn-secondary" 
                  style={{ width: 'auto', marginTop: '0.75rem', padding: '0.4rem 0.8rem', fontSize: '0.85rem' }}
                >
                  Proceed to Minting on this Collection
                </button>
              </div>
            </div>
          )}

          {deployError && (
            <div className="alert alert-error" style={{ marginTop: '1.5rem' }}>
              <AlertCircle size={20} />
              <div>
                <h4 style={{ fontWeight: '700' }}>Deployment Failed</h4>
                <p style={{ fontSize: '0.85rem' }}>{deployError}</p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Mint NFT Section */}
      {activeSubTab === 'mint' && (
        <div style={{ marginTop: '1.5rem' }}>
          <h3 style={{ fontSize: '1.25rem', marginBottom: '0.5rem' }}>Mint a Custom NFT</h3>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '1.5rem' }}>
            Enter your deployed contract address and set up metadata. If you don't have a contract, switch to the "Deploy" tab to launch one in seconds!
          </p>

          <form onSubmit={handleMint} style={{ maxWidth: '560px' }}>
            <div className="form-group">
              <label className="form-label">Contract Address</label>
              <input 
                type="text" 
                value={targetContract} 
                onChange={(e) => setTargetContract(e.target.value)} 
                placeholder="0x..."
                className="form-input text-mono"
                required
                disabled={minting || !account}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Recipient Address</label>
              <input 
                type="text" 
                value={recipient} 
                onChange={(e) => setRecipient(e.target.value)} 
                placeholder="0x..."
                className="form-input text-mono"
                required
                disabled={minting || !account}
              />
            </div>

            <div className="form-group">
              <label className="form-label">NFT Name</label>
              <input 
                type="text" 
                value={nftName} 
                onChange={(e) => setNftName(e.target.value)} 
                className="form-input"
                required
                disabled={minting || !account}
              />
            </div>

            <div className="form-group">
              <label className="form-label">NFT Description</label>
              <textarea 
                value={nftDescription} 
                onChange={(e) => setNftDescription(e.target.value)} 
                className="form-input"
                style={{ height: '80px', resize: 'vertical' }}
                required
                disabled={minting || !account}
              />
            </div>

            <div className="form-group">
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', fontWeight: '600', fontSize: '0.9rem' }}>
                <input 
                  type="checkbox" 
                  checked={useOnchainArt} 
                  onChange={(e) => setUseOnchainArt(e.target.checked)}
                  disabled={minting || !account}
                  style={{ width: '16px', height: '16px', accentColor: 'var(--primary-green)' }}
                />
                Generate On-Chain Vector Art (Recommended)
              </label>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.75rem', marginTop: '0.25rem', paddingLeft: '1.5rem' }}>
                When enabled, encodes a beautiful geometric SVG directly into the smart contract. Requires 0 external storage (no IPFS upload needed!).
              </p>
            </div>

            {!useOnchainArt && (
              <div className="form-group">
                <label className="form-label">Custom Image URL</label>
                <input 
                  type="url" 
                  value={customImageUrl} 
                  onChange={(e) => setCustomImageUrl(e.target.value)} 
                  className="form-input"
                  required
                  disabled={minting || !account}
                />
              </div>
            )}

            <button 
              type="submit" 
              className="btn btn-primary" 
              disabled={minting || !account}
              style={{ marginTop: '0.5rem' }}
            >
              {minting ? 'Minting NFT (Awaiting Block Confirmation)...' : 'Mint NFT Asset'}
            </button>
          </form>

          {mintResult && (
            <div className="alert alert-success" style={{ marginTop: '1.5rem' }}>
              <CheckCircle2 size={24} style={{ color: 'var(--status-success)', flexShrink: 0 }} />
              <div>
                <h4 style={{ fontWeight: '700', marginBottom: '0.25rem' }}>NFT Minted Successfully!</h4>
                <p style={{ fontSize: '0.85rem', marginBottom: '0.5rem' }}>
                  Token ID <strong>#{mintResult.tokenId}</strong> has been minted and transferred to the recipient.
                </p>
                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
                  <a 
                    href={`https://explorer.ritualfoundation.org/tx/${mintResult.txHash}`} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="btn btn-secondary"
                    style={{ width: 'auto', padding: '0.4rem 0.8rem', fontSize: '0.8rem' }}
                  >
                    View Tx Explorer <ExternalLink size={12} />
                  </a>
                  <button 
                    onClick={handleVerifyShortcut} 
                    className="btn btn-primary" 
                    style={{ width: 'auto', padding: '0.4rem 0.8rem', fontSize: '0.8rem' }}
                  >
                    Verify On-Chain Now <ShieldCheck size={12} />
                  </button>
                </div>
              </div>
            </div>
          )}

          {mintError && (
            <div className="alert alert-error" style={{ marginTop: '1.5rem' }}>
              <AlertCircle size={20} />
              <div>
                <h4 style={{ fontWeight: '700' }}>Minting Failed</h4>
                <p style={{ fontSize: '0.85rem' }}>{mintError}</p>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

const styles = {
  subTabHeader: {
    display: 'flex',
    gap: '1.5rem',
    borderBottom: '1px solid var(--border-light)',
    paddingBottom: '0.5rem',
    marginBottom: '1rem',
  },
  subTabBtn: {
    background: 'none',
    border: 'none',
    borderBottom: '3px solid transparent',
    padding: '0.5rem 0.25rem',
    fontSize: '0.95rem',
    fontWeight: '700',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    gap: '0.4rem',
    transition: 'var(--transition-smooth)',
  },
};
