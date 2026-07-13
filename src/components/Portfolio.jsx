import React, { useState, useEffect } from 'react';
import { Search, Wallet, AlertCircle, RefreshCw, Cpu, Plus } from 'lucide-react';
import NFTCard from './NFTCard';
import { fetchAddressNFTsOnChain, getFallbackProvider, NETWORKS } from '../utils/web3';
import { ethers } from 'ethers';

export default function Portfolio({ 
  initialAddress, 
  onVerifyClick, 
  setActiveTab,
  trackedContracts = [],
  onAddContract,
  onRemoveContract,
  networkKey = 'ritualTestnet'
}) {
  const [addressInput, setAddressInput] = useState(initialAddress || '');
  const [currentAddress, setCurrentAddress] = useState(initialAddress || '');
  const [newContractInput, setNewContractInput] = useState('');
  const [nfts, setNfts] = useState([]);
  const [balances, setBalances] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const activeConfig = NETWORKS[networkKey] || NETWORKS.ritualTestnet;

  // Sync initial address from parent
  useEffect(() => {
    if (initialAddress) {
      setAddressInput(initialAddress);
      setCurrentAddress(initialAddress);
    }
  }, [initialAddress]);

  // Fetch data for the current address
  useEffect(() => {
    if (!currentAddress || !ethers.isAddress(currentAddress)) {
      setNfts([]);
      setBalances({});
      return;
    }

    const loadPortfolioData = async () => {
      setLoading(true);
      setError(null);
      try {
        // 1. Fetch native balance for selected network
        const provider = getFallbackProvider(networkKey);
        const balWei = await provider.getBalance(currentAddress).catch(() => 0n);
        const balEth = ethers.formatEther(balWei);
        
        setBalances(prev => ({
          ...prev,
          [networkKey]: Number(balEth).toFixed(4)
        }));

        // 2. Scan active Ritual network
        const items = await fetchAddressNFTsOnChain(currentAddress, networkKey, trackedContracts);
        const aggregatedNfts = items.map(item => ({
          ...item,
          networkKey: networkKey,
          networkName: NETWORKS[networkKey].chainName,
        }));
        
        setNfts(aggregatedNfts);
      } catch (err) {
        console.error('Failed to load portfolio details:', err);
        setError('Error fetching data from blockchain RPC nodes. Check your internet connection.');
      } finally {
        setLoading(false);
      }
    };

    loadPortfolioData();
  }, [currentAddress, trackedContracts, networkKey]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const cleanAddr = addressInput.trim();
    if (!ethers.isAddress(cleanAddr)) {
      setError('Please enter a valid EVM wallet address (0x...)');
      return;
    }
    setError(null);
    setCurrentAddress(cleanAddr);
  };

  const handleAddContractSubmit = (e) => {
    e.preventDefault();
    const addr = newContractInput.trim();
    if (!ethers.isAddress(addr)) {
      setError('Please enter a valid EVM contract address (0x...) to track.');
      return;
    }
    if (onAddContract) {
      onAddContract(addr);
      setNewContractInput('');
      setError(null);
    }
  };

  const triggerRefresh = () => {
    const temp = currentAddress;
    setCurrentAddress('');
    setTimeout(() => setCurrentAddress(temp), 50);
  };

  const activeNativeBalance = balances[networkKey] || '0.0000';

  return (
    <div>
      {/* Search Header Card */}
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <form onSubmit={handleSearchSubmit} style={styles.searchForm}>
          <div style={{ flex: 1, position: 'relative' }}>
            <Wallet size={18} style={styles.walletIcon} />
            <input
              type="text"
              value={addressInput}
              onChange={(e) => setAddressInput(e.target.value)}
              placeholder="Paste wallet address here (0x...)"
              className="form-input"
              style={{ paddingLeft: '2.5rem' }}
            />
          </div>
          <button type="submit" className="btn btn-primary" style={{ width: 'auto', minWidth: '120px' }}>
            <Search size={18} />
            Search
          </button>
        </form>

        {currentAddress && ethers.isAddress(currentAddress) && (
          <div style={styles.detailsRow}>
            <div>
              <span style={styles.detailLabel}>Active Inspected Address</span>
              <div style={styles.detailValue} className="text-mono break-all">{currentAddress}</div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <span style={styles.detailLabel}>{activeConfig.nativeCurrency.symbol} Balance</span>
              <div style={styles.detailValueGreen}>{activeNativeBalance} {activeConfig.nativeCurrency.symbol}</div>
            </div>
          </div>
        )}

        {/* Watchlist Manager Section */}
        <div style={styles.watchlistContainer}>
          <div style={styles.watchlistHeader}>
            <Cpu size={16} style={{ color: 'var(--primary-green)' }} />
            <span style={styles.watchlistTitle}>Tracked NFT Collections ({trackedContracts.length})</span>
          </div>
          
          <form onSubmit={handleAddContractSubmit} style={styles.watchlistForm}>
            <input 
              type="text"
              placeholder={`Add custom contract to scan globally (0x...)`}
              value={newContractInput}
              onChange={(e) => setNewContractInput(e.target.value)}
              className="form-input"
              style={{ fontSize: '0.85rem', padding: '0.5rem 0.75rem', flex: 1 }}
            />
            <button type="submit" className="btn btn-secondary" style={{ width: 'auto', padding: '0.5rem 1rem', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '2px' }}>
              <Plus size={14} /> Add
            </button>
          </form>

          {trackedContracts.length > 0 ? (
            <div style={styles.pillsContainer}>
              {trackedContracts.map((cAddr) => (
                <div key={cAddr} style={styles.pill}>
                  <span className="text-mono" style={{ fontSize: '0.8rem' }} title={cAddr}>
                    {cAddr.substring(0, 6)}...{cAddr.substring(cAddr.length - 4)}
                  </span>
                  <button 
                    type="button" 
                    onClick={() => onRemoveContract(cAddr)}
                    style={styles.pillCloseBtn}
                    title="Remove contract"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <p style={styles.emptyWatchlistText}>
              No collections tracked yet. Deployed contracts are added automatically, or you can paste custom contracts above.
            </p>
          )}
        </div>
      </div>

      {/* Loading State */}
      {loading && (
        <div className="loading-container card">
          <div className="spinner"></div>
          <div>
            <h3 style={{ fontSize: '1.2rem', marginBottom: '0.25rem' }}>Scanning Blockchains</h3>
            <p style={{ fontSize: '0.9rem' }}>Querying Ritual Testnet and Ritual Mainnet directly on-chain...</p>
          </div>
        </div>
      )}

      {/* Error Alert */}
      {error && !loading && (
        <div className="alert alert-error">
          <AlertCircle size={20} />
          <div>{error}</div>
        </div>
      )}

      {/* Portfolio Results */}
      {!loading && !error && currentAddress && (
        <div>
          <div className="flex-between" style={{ marginBottom: '1rem' }}>
            <h2 style={{ fontSize: '1.4rem' }}>
              Ritual NFT Inventory ({nfts.length})
            </h2>
            <button onClick={triggerRefresh} className="btn btn-secondary" style={{ width: 'auto', padding: '0.4rem 0.8rem', fontSize: '0.85rem' }}>
              <RefreshCw size={14} />
              Refresh
            </button>
          </div>

          {nfts.length > 0 ? (
            <div className="nft-grid">
              {nfts.map((nft, index) => (
                <NFTCard 
                  key={`${nft.contractAddress}-${nft.tokenId}-${index}`} 
                  nft={nft} 
                  onVerifyClick={onVerifyClick}
                />
              ))}
            </div>
          ) : (
            <div className="card text-center" style={{ padding: '4rem 2rem' }}>
              <Wallet size={48} style={{ color: 'var(--primary-green)', opacity: 0.35, marginBottom: '1rem' }} />
              <h3 style={{ marginBottom: '0.5rem' }}>No NFTs Discovered</h3>
              <p style={{ color: 'var(--text-muted)', maxWidth: '460px', margin: '0 auto 1.5rem' }}>
                We scanned your address across the Ritual blockchains but didn't find any tokens. Make sure your contracts are in the tracked list or try minting a new NFT in our Sandbox!
              </p>
              <button 
                onClick={() => {
                  setActiveTab('mint');
                }} 
                className="btn btn-primary"
                style={{ width: 'auto' }}
              >
                Go to Minter Console
              </button>
            </div>
          )}
        </div>
      )}

      {!currentAddress && (
        <div className="card text-center" style={{ padding: '5rem 2rem' }}>
          <Wallet size={48} style={{ color: 'var(--primary-green)', opacity: 0.25, marginBottom: '1rem' }} />
          <h3>Ritual On-Chain NFT Core Tracker</h3>
          <p style={{ color: 'var(--text-muted)', maxWidth: '480px', margin: '0.5rem auto 0' }}>
            Paste any wallet address above to automatically scan and find their NFTs across the Ritual Testnet and Ritual Mainnet in real time!
          </p>
        </div>
      )}
    </div>
  );
}

const styles = {
  searchForm: {
    display: 'flex',
    gap: '0.75rem',
    alignItems: 'center',
    flexWrap: 'wrap',
    marginBottom: '1rem',
  },
  walletIcon: {
    position: 'absolute',
    left: '1rem',
    top: '50%',
    transform: 'translateY(-50%)',
    color: 'var(--text-muted)',
    opacity: 0.7,
  },
  detailsRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: 'var(--bg-cream)',
    padding: '1rem 1.25rem',
    borderRadius: 'var(--radius-md)',
    border: '1px solid var(--border-light)',
    marginTop: '1.25rem',
    flexWrap: 'wrap',
    gap: '1rem',
  },
  detailLabel: {
    fontSize: '0.75rem',
    fontWeight: '700',
    color: 'var(--text-muted)',
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
    display: 'block',
    marginBottom: '0.15rem',
  },
  detailValue: {
    fontSize: '0.95rem',
    fontWeight: '600',
    color: 'var(--text-dark)',
  },
  detailValueGreen: {
    fontSize: '1.1rem',
    fontWeight: '700',
    color: 'var(--primary-green)',
  },
  watchlistContainer: {
    marginTop: '1.5rem',
    paddingTop: '1.5rem',
    borderTop: '1px solid var(--border-light)',
  },
  watchlistHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    marginBottom: '0.75rem',
  },
  watchlistTitle: {
    fontSize: '0.85rem',
    fontWeight: '700',
    color: 'var(--bg-dark-green)',
    textTransform: 'uppercase',
    letterSpacing: '0.03em',
  },
  watchlistForm: {
    display: 'flex',
    gap: '0.5rem',
    marginBottom: '1rem',
  },
  pillsContainer: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '0.5rem',
  },
  pill: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.35rem',
    padding: '0.25rem 0.65rem',
    backgroundColor: 'var(--primary-green-light)',
    color: 'var(--primary-green)',
    borderRadius: '16px',
    border: '1px solid var(--primary-green-border)',
    fontWeight: '600',
  },
  pillCloseBtn: {
    background: 'none',
    border: 'none',
    color: 'var(--primary-green)',
    fontSize: '1.1rem',
    cursor: 'pointer',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 0,
    fontWeight: 'bold',
  },
  emptyWatchlistText: {
    fontSize: '0.8rem',
    color: 'var(--text-muted)',
    fontStyle: 'italic',
  },
};
