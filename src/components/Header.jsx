import React from 'react';
import logo from '../assets/logo.png';
import { Cpu, ChevronDown } from 'lucide-react';
import { NETWORKS } from '../utils/web3';

export default function Header({ 
  account, 
  isCorrectNetwork, 
  networkKey, 
  setNetworkKey, 
  onNetworkSwitch,
  onConnect, 
  onDisconnect 
}) {
  // Format address for UI: 0x1234...5678
  const formatAddress = (addr) => {
    if (!addr) return '';
    return `${addr.substring(0, 6)}...${addr.substring(addr.length - 4)}`;
  };

  const handleNetworkChange = (e) => {
    const newKey = e.target.value;
    setNetworkKey(newKey);
    if (onNetworkSwitch) {
      onNetworkSwitch(newKey);
    }
  };

  return (
    <header style={styles.header}>
      <div style={styles.logoSection}>
        <img src={logo} alt="Ritual Logo" style={styles.logo} />
        <div>
          <h1 style={styles.title}>RITUAL</h1>
          <p style={styles.subtitle}>On-Chain NFT Core Tracker</p>
        </div>
      </div>

      <div style={styles.actionsSection}>
        {/* Network Selector Dropdown */}
        <div style={styles.selectContainer}>
          <Cpu size={14} style={styles.selectIcon} />
          <select 
            value={networkKey} 
            onChange={handleNetworkChange} 
            style={styles.select}
          >
            {Object.values(NETWORKS).map((net) => (
              <option key={net.key} value={net.key}>
                {net.chainName}
              </option>
            ))}
          </select>
          <ChevronDown size={14} style={styles.selectArrow} />
        </div>

        {/* Network Correctness Badge (MetaMask) */}
        {account && (
          <div 
            style={{
              ...styles.badge,
              backgroundColor: isCorrectNetwork ? 'var(--primary-green-light)' : 'var(--status-error-light)',
              color: isCorrectNetwork ? 'var(--primary-green)' : 'var(--status-error)',
              borderColor: isCorrectNetwork ? 'var(--primary-green-border)' : 'rgba(220,53,69,0.2)',
            }}
          >
            <div style={{
              width: '8px',
              height: '8px',
              borderRadius: '50%',
              backgroundColor: isCorrectNetwork ? 'var(--status-success)' : 'var(--status-error)',
            }}></div>
            <span style={styles.badgeText}>
              {isCorrectNetwork ? 'Wallet Synchronized' : 'Wrong Chain'}
            </span>
          </div>
        )}

        {/* Wallet Connection */}
        {account ? (
          <div style={styles.walletContainer}>
            <div style={styles.addressBox}>
              <div style={styles.dot}></div>
              <span style={styles.addressText}>{formatAddress(account)}</span>
            </div>
            <button onClick={onDisconnect} style={styles.disconnectBtn}>
              Disconnect
            </button>
          </div>
        ) : (
          <button onClick={onConnect} style={styles.connectBtn}>
            Connect Wallet
          </button>
        )}
      </div>
    </header>
  );
}

const styles = {
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '1.25rem 2rem',
    backgroundColor: 'var(--bg-card)',
    borderBottom: '1px solid var(--border-light)',
    boxShadow: 'var(--shadow-sm)',
    flexWrap: 'wrap',
    gap: '1rem',
  },
  logoSection: {
    display: 'flex',
    alignItems: 'center',
    gap: '1rem',
  },
  logo: {
    width: '44px',
    height: '44px',
    borderRadius: '8px',
    objectFit: 'contain',
  },
  title: {
    fontSize: '1.4rem',
    fontWeight: '800',
    color: 'var(--bg-dark-green)',
    letterSpacing: '0.05em',
    lineHeight: '1.1',
  },
  subtitle: {
    fontSize: '0.8rem',
    fontWeight: '600',
    color: 'var(--text-muted)',
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
  },
  actionsSection: {
    display: 'flex',
    alignItems: 'center',
    gap: '1rem',
    flexWrap: 'wrap',
  },
  selectContainer: {
    position: 'relative',
    display: 'flex',
    alignItems: 'center',
    backgroundColor: 'var(--bg-cream)',
    border: '1px solid var(--border-light)',
    borderRadius: 'var(--radius-md)',
    padding: '0.45rem 2.25rem 0.45rem 2rem',
    cursor: 'pointer',
    transition: 'var(--transition-smooth)',
  },
  selectIcon: {
    position: 'absolute',
    left: '0.75rem',
    color: 'var(--primary-green)',
  },
  selectArrow: {
    position: 'absolute',
    right: '0.75rem',
    color: 'var(--text-muted)',
    pointerEvents: 'none',
  },
  select: {
    background: 'none',
    border: 'none',
    outline: 'none',
    fontSize: '0.9rem',
    fontWeight: '700',
    color: 'var(--bg-dark-green)',
    cursor: 'pointer',
    appearance: 'none',
    paddingRight: '0.5rem',
  },
  badge: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    padding: '0.5rem 0.85rem',
    borderRadius: '20px',
    border: '1px solid',
    fontWeight: '700',
    fontSize: '0.85rem',
  },
  badgeText: {
    letterSpacing: '0.02em',
  },
  walletContainer: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    border: '1px solid var(--border-light)',
    padding: '0.25rem',
    borderRadius: 'var(--radius-md)',
    backgroundColor: 'var(--bg-cream)',
  },
  addressBox: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    padding: '0.35rem 0.75rem',
  },
  dot: {
    width: '8px',
    height: '8px',
    borderRadius: '50%',
    backgroundColor: 'var(--status-success)',
    boxShadow: '0 0 8px var(--status-success)',
  },
  addressText: {
    fontSize: '0.9rem',
    fontWeight: '600',
    color: 'var(--text-dark)',
    fontFamily: 'monospace',
  },
  disconnectBtn: {
    backgroundColor: 'transparent',
    border: 'none',
    color: 'var(--status-error)',
    fontSize: '0.85rem',
    fontWeight: '700',
    cursor: 'pointer',
    padding: '0.35rem 0.75rem',
    borderRadius: '6px',
    transition: 'var(--transition-smooth)',
  },
  connectBtn: {
    backgroundColor: 'var(--primary-green)',
    color: 'var(--text-light)',
    border: 'none',
    padding: '0.65rem 1.25rem',
    borderRadius: 'var(--radius-md)',
    fontSize: '0.95rem',
    fontWeight: '600',
    cursor: 'pointer',
    boxShadow: 'var(--shadow-sm)',
    transition: 'var(--transition-smooth)',
  },
};
