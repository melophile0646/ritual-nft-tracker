import React, { useState, useEffect } from 'react';
import Header from './components/Header';
import Portfolio from './components/Portfolio';
import Verifier from './components/Verifier';
import Minter from './components/Minter';
import { connectWallet, isMetaMaskInstalled, NETWORKS } from './utils/web3';
import { AlertCircle, Cpu, ExternalLink, ShieldCheck } from 'lucide-react';
import { ethers } from 'ethers';

function App() {
  const [networkKey, setNetworkKey] = useState('ritualTestnet');
  const [account, setAccount] = useState(null);
  const [provider, setProvider] = useState(null);
  const [isCorrectNetwork, setIsCorrectNetwork] = useState(false);
  const [activeTab, setActiveTab] = useState('portfolio');
  const [error, setError] = useState(null);

  // Verification shortcut parameters
  const [verifyContract, setVerifyContract] = useState('');
  const [verifyTokenId, setVerifyTokenId] = useState('');

  // URL search address parameter (?user=0x... or ?address=0x...)
  const [urlSearchAddress, setUrlSearchAddress] = useState(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const urlUser = params.get('user') || params.get('address');
      if (urlUser && ethers.isAddress(urlUser.trim())) {
        return urlUser.trim();
      }
    }
    return '';
  });

  // Watchlist for NFT contract addresses to scan on-chain
  const [trackedContracts, setTrackedContracts] = useState(() => {
    let list = [];
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('ritual_tracked_contracts');
      if (saved) {
        try {
          list = JSON.parse(saved);
        } catch (e) {
          console.error('Failed to parse tracked contracts:', e);
        }
      }
      
      // Merge URL contract parameter if provided (?contract=0x...)
      const params = new URLSearchParams(window.location.search);
      const urlContract = params.get('contract');
      if (urlContract && ethers.isAddress(urlContract.trim())) {
        const clean = urlContract.toLowerCase().trim();
        if (!list.includes(clean)) {
          list.push(clean);
        }
      }
    }
    return list;
  });

  // Persist watchlist changes
  useEffect(() => {
    localStorage.setItem('ritual_tracked_contracts', JSON.stringify(trackedContracts));
  }, [trackedContracts]);

  const addTrackedContract = (addr) => {
    const clean = addr.toLowerCase().trim();
    if (!ethers.isAddress(clean)) return;
    setTrackedContracts((prev) => {
      if (prev.includes(clean)) return prev;
      return [...prev, clean];
    });
  };

  const removeTrackedContract = (addr) => {
    const clean = addr.toLowerCase().trim();
    setTrackedContracts((prev) => prev.filter((c) => c !== clean));
  };

  // Handle wallet connection
  const handleConnect = async (key = networkKey) => {
    setError(null);
    try {
      const { address, provider: web3Provider } = await connectWallet(key);
      setAccount(address);
      setProvider(web3Provider);
      
      const network = await web3Provider.getNetwork();
      const config = NETWORKS[key] || NETWORKS.ritualTestnet;
      setIsCorrectNetwork(Number(network.chainId) === parseInt(config.chainId, 16));
    } catch (err) {
      console.error('Wallet connection error:', err);
      setError(err.message || 'Failed to connect wallet');
    }
  };

  // Handle wallet disconnection
  const handleDisconnect = () => {
    setAccount(null);
    setProvider(null);
    setIsCorrectNetwork(false);
    setError(null);
  };

  // Switch network inside Header dropdown
  const handleNetworkSwitch = async (key) => {
    if (account) {
      try {
        await connectWallet(key);
        setNetworkKey(key);
        setIsCorrectNetwork(true);
      } catch (err) {
        console.error('MetaMask network switch failed, falling back locally', err);
        setNetworkKey(key);
        setIsCorrectNetwork(false);
      }
    } else {
      setNetworkKey(key);
    }
  };

  // Set parameters and switch to Verifier tab
  const handleVerifyShortcut = (contractAddress, tokenId, chainKey) => {
    setVerifyContract(contractAddress);
    setVerifyTokenId(tokenId);
    if (chainKey && NETWORKS[chainKey]) {
      setNetworkKey(chainKey);
    }
    setActiveTab('verify');
  };

  // Watch MetaMask events (accountsChanged, chainChanged)
  useEffect(() => {
    if (isMetaMaskInstalled()) {
      const handleAccounts = (accounts) => {
        if (accounts.length > 0) {
          setAccount(accounts[0]);
          const web3Provider = new ethers.BrowserProvider(window.ethereum);
          setProvider(web3Provider);
          web3Provider.getNetwork().then((network) => {
            const config = NETWORKS[networkKey] || NETWORKS.ritualTestnet;
            setIsCorrectNetwork(Number(network.chainId) === parseInt(config.chainId, 16));
          });
        } else {
          handleDisconnect();
        }
      };

      const handleChain = () => {
        window.location.reload();
      };

      window.ethereum.on('accountsChanged', handleAccounts);
      window.ethereum.on('chainChanged', handleChain);

      // Check if already connected
      window.ethereum.request({ method: 'eth_accounts' }).then(async (accounts) => {
        if (accounts.length > 0) {
          setAccount(accounts[0]);
          const web3Provider = new ethers.BrowserProvider(window.ethereum);
          setProvider(web3Provider);
          const network = await web3Provider.getNetwork();
          const config = NETWORKS[networkKey] || NETWORKS.ritualTestnet;
          setIsCorrectNetwork(Number(network.chainId) === parseInt(config.chainId, 16));
        }
      }).catch(console.error);

      return () => {
        if (window.ethereum.removeListener) {
          window.ethereum.removeListener('accountsChanged', handleAccounts);
          window.ethereum.removeListener('chainChanged', handleChain);
        }
      };
    }
  }, [networkKey]);

  const activeNetworkConfig = NETWORKS[networkKey] || NETWORKS.ritualTestnet;

  return (
    <div className="app-container">
      {/* Header component */}
      <Header 
        account={account} 
        isCorrectNetwork={isCorrectNetwork} 
        networkKey={networkKey}
        setNetworkKey={setNetworkKey}
        onNetworkSwitch={handleNetworkSwitch}
        onConnect={() => handleConnect(networkKey)} 
        onDisconnect={handleDisconnect}
      />

      <main className="main-content">
        {/* Connection Failure Error Alert */}
        {error && (
          <div className="alert alert-error">
            <AlertCircle size={20} />
            <div>
              <h4 style={{ fontWeight: '700' }}>Wallet Error</h4>
              <p style={{ fontSize: '0.85rem' }}>{error}</p>
            </div>
          </div>
        )}

        {/* App Tabs Navigation */}
        <div className="tabs-container">
          <button 
            className={`tab-btn ${activeTab === 'portfolio' ? 'active' : ''}`}
            onClick={() => setActiveTab('portfolio')}
          >
            Portfolio Search
          </button>
          <button 
            className={`tab-btn ${activeTab === 'verify' ? 'active' : ''}`}
            onClick={() => setActiveTab('verify')}
          >
            RPC On-Chain Verifier
          </button>
          <button 
            className={`tab-btn ${activeTab === 'mint' ? 'active' : ''}`}
            onClick={() => setActiveTab('mint')}
          >
            Minter Sandbox
          </button>
        </div>

        {/* Tab Views */}
        {activeTab === 'portfolio' && (
          <Portfolio 
            initialAddress={account || urlSearchAddress} 
            onVerifyClick={handleVerifyShortcut} 
            setActiveTab={setActiveTab}
            trackedContracts={trackedContracts}
            onAddContract={addTrackedContract}
            onRemoveContract={removeTrackedContract}
            networkKey={networkKey}
          />
        )}

        {activeTab === 'verify' && (
          <Verifier 
            account={account} 
            initialContract={verifyContract} 
            initialTokenId={verifyTokenId} 
            networkKey={networkKey}
          />
        )}

        {activeTab === 'mint' && (
          <Minter 
            account={account} 
            provider={provider} 
            isCorrectNetwork={isCorrectNetwork}
            onConnect={() => handleConnect(networkKey)}
            setVerifyParams={(contract, id) => {
              setVerifyContract(contract);
              setVerifyTokenId(id);
            }}
            setActiveTab={setActiveTab}
            onDeploySuccess={addTrackedContract}
            networkKey={networkKey}
          />
        )}
      </main>

      {/* Footer information section */}
      <footer style={styles.footer}>
        <div style={styles.footerContainer}>
          <div>
            <p style={{ fontSize: '0.9rem', fontWeight: '600' }}>
              RITUAL On-Chain NFT Core Tracker © 2026
            </p>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.15rem' }}>
              Built for decentralized AI infrastructure validation. Powered by Ritual Testnet.
            </p>
          </div>
          <div style={styles.footerLinks}>
            <a 
              href="https://faucet.ritualfoundation.org" 
              target="_blank" 
              rel="noopener noreferrer"
              style={styles.footerLink}
            >
              Get Faucet Tokens <ExternalLink size={12} />
            </a>
            <span style={{ color: 'var(--border-light)' }}>|</span>
            <a 
              href={activeNetworkConfig.blockExplorerUrls[0]} 
              target="_blank" 
              rel="noopener noreferrer"
              style={styles.footerLink}
            >
              {activeNetworkConfig.chainName} Explorer <ExternalLink size={12} />
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}

const styles = {
  footer: {
    backgroundColor: 'var(--bg-card)',
    borderTop: '1px solid var(--border-light)',
    padding: '1.5rem 2rem',
    marginTop: '4rem',
  },
  footerContainer: {
    maxWidth: '1280px',
    margin: '0 auto',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '1rem',
  },
  footerLinks: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
  },
  footerLink: {
    fontSize: '0.85rem',
    color: 'var(--text-muted)',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.25rem',
    fontWeight: '600',
  },
};
export default App;
