import React, { useState, useEffect } from 'react';
import { ShieldCheck, ShieldAlert, AlertCircle, FileJson, ExternalLink, RefreshCw } from 'lucide-react';
import { verifyNftOnChain } from '../utils/web3';
import { ethers } from 'ethers';

export default function Verifier({ account, initialContract, initialTokenId, networkKey = 'ritualTestnet' }) {
  const [contractAddress, setContractAddress] = useState(initialContract || '');
  const [tokenId, setTokenId] = useState(initialTokenId || '');
  const [verifying, setVerifying] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [showRawJson, setShowRawJson] = useState(false);

  // Pre-fill fields when values are passed from parent (e.g. click "Verify Live" from portfolio)
  useEffect(() => {
    if (initialContract) {
      setContractAddress(initialContract);
    }
    if (initialTokenId !== undefined && initialTokenId !== null) {
      setTokenId(initialTokenId.toString());
    }
    
    // Automatically trigger verification if both parameters are provided
    if (initialContract && (initialTokenId !== undefined && initialTokenId !== null)) {
      triggerVerification(initialContract, initialTokenId.toString(), networkKey);
    }
  }, [initialContract, initialTokenId, networkKey]);

  const handleVerifySubmit = (e) => {
    e.preventDefault();
    triggerVerification(contractAddress.trim(), tokenId.trim(), networkKey);
  };

  const triggerVerification = async (targetContract, targetTokenId, netKey = networkKey) => {
    if (!ethers.isAddress(targetContract)) {
      setError('Please enter a valid EVM contract address (0x...)');
      setResult(null);
      return;
    }
    if (!targetTokenId || isNaN(targetTokenId)) {
      setError('Please enter a valid numeric Token ID');
      setResult(null);
      return;
    }

    setVerifying(true);
    setError(null);
    setResult(null);
    setShowRawJson(false);

    try {
      const data = await verifyNftOnChain(targetContract, targetTokenId, netKey);
      setResult(data);
    } catch (err) {
      console.error(err);
      setError(err.message || 'On-chain query failed. Ensure the address points to an ERC-721 contract and the token ID exists.');
    } finally {
      setVerifying(false);
    }
  };

  // Check if connected account is the owner
  const isUserOwner = account && result && account.toLowerCase() === result.owner.toLowerCase();

  return (
    <div className="grid-2">
      {/* Left: Input Form Card */}
      <div>
        <div className="card">
          <h2 className="card-title">
            <ShieldCheck size={22} style={{ color: 'var(--primary-green)' }} />
            On-Chain Verifier
          </h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '1.5rem' }}>
            Query contract states directly from the Ritual Testnet RPC node to verify the genuine owner and fetch cryptographic metadata records.
          </p>

          <form onSubmit={handleVerifySubmit}>
            <div className="form-group">
              <label className="form-label">Contract Address</label>
              <input
                type="text"
                value={contractAddress}
                onChange={(e) => setContractAddress(e.target.value)}
                placeholder="0x..."
                className="form-input text-mono"
                required
                disabled={verifying}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Token ID</label>
              <input
                type="text"
                value={tokenId}
                onChange={(e) => setTokenId(e.target.value)}
                placeholder="0"
                className="form-input text-mono"
                required
                disabled={verifying}
              />
            </div>

            <button 
              type="submit" 
              className="btn btn-primary" 
              disabled={verifying}
              style={{ marginTop: '0.5rem' }}
            >
              {verifying ? (
                <>
                  <RefreshCw size={18} className="spinner" style={{ animationDuration: '2s', width: '18px', height: '18px' }} />
                  Verifying On-Chain...
                </>
              ) : (
                <>
                  <ShieldCheck size={18} />
                  Run Verification
                </>
              )}
            </button>
          </form>
        </div>

        {/* Error State */}
        {error && (
          <div className="alert alert-error" style={{ marginTop: '1.5rem' }}>
            <AlertCircle size={20} />
            <div>
              <h4 style={{ fontWeight: '700', marginBottom: '0.15rem' }}>Verification Failure</h4>
              <p style={{ fontSize: '0.85rem' }}>{error}</p>
            </div>
          </div>
        )}
      </div>

      {/* Right: Verification Results Display */}
      <div>
        {verifying && (
          <div className="card flex-center" style={{ minHeight: '340px', flexDirection: 'column', gap: '1rem' }}>
            <div className="spinner"></div>
            <p style={{ color: 'var(--text-muted)', fontWeight: '600' }}>Fetching states from Ritual RPC node...</p>
          </div>
        )}

        {!verifying && !result && !error && (
          <div className="card flex-center text-center" style={{ minHeight: '340px', flexDirection: 'column', color: 'var(--text-muted)', padding: '2rem' }}>
            <ShieldCheck size={48} style={{ color: 'var(--primary-green)', opacity: 0.2, marginBottom: '1rem' }} />
            <h3>Awaiting Verification Parameters</h3>
            <p style={{ fontSize: '0.9rem', maxWidth: '320px', margin: '0.5rem auto 0' }}>
              Submit a contract address and token ID to perform live cryptographic ownership validation.
            </p>
          </div>
        )}

        {!verifying && result && (
          <div className="card" style={{ padding: '1.5rem' }}>
            {/* Ownership Verification Banner */}
            <div 
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '1rem',
                padding: '1rem',
                borderRadius: 'var(--radius-md)',
                backgroundColor: isUserOwner ? 'var(--status-success-light)' : 'var(--primary-green-light)',
                border: '1px solid',
                borderColor: isUserOwner ? 'rgba(25,135,84,0.2)' : 'var(--primary-green-border)',
                marginBottom: '1.5rem',
              }}
            >
              {isUserOwner ? (
                <>
                  <ShieldCheck size={28} style={{ color: 'var(--status-success)', flexShrink: 0 }} />
                  <div>
                    <h3 style={{ color: 'var(--status-success)', fontSize: '1.1rem', fontWeight: '800' }}>OWNERSHIP VERIFIED</h3>
                    <p style={{ fontSize: '0.85rem', color: '#146c43', margin: 0 }}>You are the verified on-chain owner of this token!</p>
                  </div>
                </>
              ) : (
                <>
                  <ShieldCheck size={28} style={{ color: 'var(--primary-green)', flexShrink: 0 }} />
                  <div>
                    <h3 style={{ color: 'var(--primary-green)', fontSize: '1.1rem', fontWeight: '800' }}>VALID ON-CHAIN ASSET</h3>
                    <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', margin: 0 }}>Token exists. Owned by an external address.</p>
                  </div>
                </>
              )}
            </div>

            {/* Asset Metadata Preview */}
            <div style={styles.previewContainer}>
              {result.metadata.image ? (
                <img 
                  src={result.metadata.image} 
                  alt={result.metadata.name} 
                  style={styles.previewImage}
                  onError={(e) => {
                    e.target.style.display = 'none';
                  }}
                />
              ) : (
                <div style={styles.previewPlaceholder}>
                  <ShieldCheck size={36} style={{ color: 'var(--primary-green)', opacity: 0.3 }} />
                </div>
              )}
              
              <div style={{ flex: 1 }}>
                <span className="badge badge-info" style={{ marginBottom: '0.35rem' }}>
                  {result.symbol}
                </span>
                <h3 style={{ fontSize: '1.25rem', marginBottom: '0.25rem' }}>
                  {result.metadata.name || `${result.name} #${tokenId}`}
                </h3>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                  {result.metadata.description || 'No description found in metadata.'}
                </p>
              </div>
            </div>

            {/* Blockchain Records List */}
            <div style={styles.recordsList}>
              <div style={styles.recordItem}>
                <span style={styles.recordLabel}>Contract Address</span>
                <div style={styles.recordValueRow}>
                  <span className="text-mono break-all" style={styles.recordValue}>{contractAddress}</span>
                  <a 
                    href={`https://explorer.ritualfoundation.org/token/${contractAddress}`} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    title="View Contract"
                  >
                    <ExternalLink size={14} />
                  </a>
                </div>
              </div>

              <div style={styles.recordItem}>
                <span style={styles.recordLabel}>Current Owner</span>
                <div style={styles.recordValueRow}>
                  <span className="text-mono break-all" style={styles.recordValue}>{result.owner}</span>
                  <a 
                    href={`https://explorer.ritualfoundation.org/address/${result.owner}`} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    title="View Owner"
                  >
                    <ExternalLink size={14} />
                  </a>
                </div>
              </div>

              <div style={styles.recordItem}>
                <span style={styles.recordLabel}>Raw Token URI</span>
                <div className="text-mono break-all" style={{ ...styles.recordValue, fontSize: '0.8rem', padding: '0.25rem 0', color: 'var(--primary-green)', display: 'block' }}>
                  {result.tokenURI || 'Empty String'}
                </div>
              </div>
            </div>

            {/* Raw JSON Toggle */}
            {result.rawMetadataJson && (
              <div style={{ marginTop: '1.25rem' }}>
                <button 
                  onClick={() => setShowRawJson(!showRawJson)} 
                  className="btn btn-secondary" 
                  style={{ width: 'auto', fontSize: '0.85rem', padding: '0.4rem 0.8rem' }}
                >
                  <FileJson size={14} />
                  {showRawJson ? 'Hide Raw Metadata' : 'View Raw JSON Metadata'}
                </button>
                
                {showRawJson && (
                  <pre style={styles.jsonConsole}>
                    {JSON.stringify(result.rawMetadataJson, null, 2)}
                  </pre>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

const styles = {
  previewContainer: {
    display: 'flex',
    gap: '1rem',
    alignItems: 'center',
    paddingBottom: '1.25rem',
    borderBottom: '1px solid var(--border-light)',
    marginBottom: '1.25rem',
    flexWrap: 'wrap',
  },
  previewImage: {
    width: '80px',
    height: '80px',
    borderRadius: '8px',
    objectFit: 'cover',
    backgroundColor: 'var(--bg-cream)',
    border: '1px solid var(--border-light)',
  },
  previewPlaceholder: {
    width: '80px',
    height: '80px',
    borderRadius: '8px',
    backgroundColor: 'var(--primary-green-light)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    border: '1px solid var(--primary-green-border)',
  },
  recordsList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.75rem',
  },
  recordItem: {
    display: 'flex',
    flexDirection: 'column',
    backgroundColor: 'var(--bg-cream)',
    padding: '0.65rem 0.85rem',
    borderRadius: 'var(--radius-sm)',
    border: '1px solid var(--border-light)',
  },
  recordLabel: {
    fontSize: '0.7rem',
    fontWeight: '700',
    color: 'var(--text-muted)',
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
    marginBottom: '0.15rem',
  },
  recordValueRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: '0.5rem',
  },
  recordValue: {
    fontSize: '0.85rem',
    fontWeight: '600',
    color: 'var(--text-dark)',
  },
  jsonConsole: {
    backgroundColor: '#1b2421',
    color: '#a3be8c',
    padding: '1rem',
    borderRadius: '8px',
    fontSize: '0.75rem',
    marginTop: '0.75rem',
    maxHeight: '200px',
    overflowY: 'auto',
    whiteSpace: 'pre-wrap',
    wordBreak: 'break-all',
    fontFamily: 'monospace',
    border: '1px solid #0d5c3a',
  },
};
