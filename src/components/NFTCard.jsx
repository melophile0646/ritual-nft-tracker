import React, { useState } from 'react';
import { Eye, ExternalLink, ShieldCheck } from 'lucide-react';

export default function NFTCard({ nft, onVerifyClick }) {
  const [imageError, setImageError] = useState(false);

  // Helper to construct a placeholder svg image with the token id
  const getPlaceholderSVG = () => {
    return `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 100 100"><rect width="100" height="100" fill="%23e6f3eb"/><text x="50" y="55" font-family="'Outfit', sans-serif" font-weight="bold" font-size="12" fill="%230d5c3a" text-anchor="middle">${nft.symbol} #${nft.tokenId}</text></svg>`;
  };

  return (
    <div className="nft-card">
      <div className="nft-image-container">
        {/* Network Badge Overlay */}
        {nft.networkName && (
          <div style={styles.networkBadge}>
            {nft.networkName}
          </div>
        )}
        
        {!imageError && nft.image ? (
          <img 
            src={nft.image} 
            alt={nft.name} 
            className="nft-image" 
            onError={() => setImageError(true)}
          />
        ) : (
          <img 
            src={getPlaceholderSVG()} 
            alt={nft.name} 
            className="nft-image" 
          />
        )}
      </div>

      <div className="nft-details">
        <div className="nft-collection">{nft.symbol || 'ERC-721'}</div>
        <div className="nft-name" title={nft.name}>{nft.name}</div>
        
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.25rem' }}>
          <span className="nft-token-id">ID: #{nft.tokenId}</span>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: '600' }}>
            {nft.type}
          </span>
        </div>

        <div className="nft-actions">
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button 
              onClick={() => onVerifyClick(nft.contractAddress, nft.tokenId, nft.networkKey)} 
              className="btn btn-secondary"
              style={{ padding: '0.5rem', fontSize: '0.85rem', flex: 1 }}
            >
              <ShieldCheck size={14} />
              Verify Live
            </button>
            <a 
              href={nft.explorerUrl} 
              target="_blank" 
              rel="noopener noreferrer" 
              className="btn btn-secondary"
              style={{ padding: '0.5rem', width: '38px', flex: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
              title="View in Explorer"
            >
              <ExternalLink size={14} />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}

const styles = {
  networkBadge: {
    position: 'absolute',
    top: '8px',
    left: '8px',
    backgroundColor: 'rgba(7, 53, 33, 0.85)',
    color: '#fafaf6',
    padding: '0.15rem 0.5rem',
    borderRadius: '4px',
    fontSize: '0.65rem',
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
    zIndex: 10,
    backdropFilter: 'blur(4px)',
    border: '1px solid rgba(255, 255, 255, 0.15)',
  }
};
