import { ethers } from 'ethers';
import simpleNftArtifact from './SimpleNFT.json';

export const NETWORKS = {
  ritualTestnet: {
    key: 'ritualTestnet',
    chainId: '0x7bb', // 1979 in hex
    chainName: 'Ritual Testnet',
    nativeCurrency: {
      name: 'RITUAL',
      symbol: 'RITUAL',
      decimals: 18,
    },
    rpcUrls: ['https://rpc.ritualfoundation.org'],
    blockExplorerUrls: ['https://explorer.ritualfoundation.org'],
    maxBlockRange: 100000,
    scanBlocks: 500000,
  },
  ritualMainnet: {
    key: 'ritualMainnet',
    chainId: '0x7ba', // 1978 in hex (Placeholder for Mainnet)
    chainName: 'Ritual Mainnet',
    nativeCurrency: {
      name: 'RITUAL',
      symbol: 'RITUAL',
      decimals: 18,
    },
    rpcUrls: ['https://rpc.ritual.net'], // Placeholder RPC URL
    blockExplorerUrls: ['https://explorer.ritual.net'], // Placeholder Explorer URL
    maxBlockRange: 100000,
    scanBlocks: 500000,
  }
};

export const ERC721_ABI = [
  'function name() external view returns (string)',
  'function symbol() external view returns (string)',
  'function ownerOf(uint256 tokenId) external view returns (address)',
  'function tokenURI(uint256 tokenId) external view returns (string)',
  'function balanceOf(address owner) external view returns (uint256)',
];

// Fallback Provider using selected Ritual network RPC
export const getFallbackProvider = (networkKey = 'ritualTestnet') => {
  const config = NETWORKS[networkKey] || NETWORKS.ritualTestnet;
  return new ethers.JsonRpcProvider(config.rpcUrls[0]);
};

// Check if MetaMask is installed
export const isMetaMaskInstalled = () => {
  return typeof window !== 'undefined' && typeof window.ethereum !== 'undefined';
};

// Connect wallet and switch to selected network
export const connectWallet = async (networkKey = 'ritualTestnet') => {
  if (!isMetaMaskInstalled()) {
    throw new Error('No compatible Web3 browser wallet detected. Please install OKX Wallet, Rabby, or MetaMask.');
  }

  const config = NETWORKS[networkKey] || NETWORKS.ritualTestnet;
  const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });
  const address = accounts[0];

  const provider = new ethers.BrowserProvider(window.ethereum);
  const network = await provider.getNetwork();
  
  if (Number(network.chainId) !== parseInt(config.chainId, 16)) {
    try {
      await window.ethereum.request({
        method: 'wallet_switchEthereumChain',
        params: [{ chainId: config.chainId }],
      });
    } catch (switchError) {
      // Fallback: Try adding the chain if switch fails for ANY reason (e.g. general error, alternative codes like OKX / Rabby)
      try {
        await window.ethereum.request({
          method: 'wallet_addEthereumChain',
          params: [config],
        });
      } catch (addError) {
        throw new Error(`Failed to configure Ritual network in your wallet: ${addError.message || switchError.message}`);
      }
    }
  }

  return { address, provider };
};

// Resolve IPFS links to a public gateway
export const resolveIPFS = (url) => {
  if (!url) return '';
  if (url.startsWith('ipfs://')) {
    return url.replace('ipfs://', 'https://ipfs.io/ipfs/');
  }
  return url;
};

// Fetch NFTs owned by an address using direct on-chain RPC queries
export const fetchAddressNFTsOnChain = async (address, networkKey = 'ritualTestnet', trackedContracts = []) => {
  const config = NETWORKS[networkKey] || NETWORKS.ritualTestnet;
  const discoveredNfts = [];
  const cleanTracked = Array.isArray(trackedContracts) ? trackedContracts : [];

  const provider = getFallbackProvider(networkKey);
  const discoveredTokensMap = new Map();
  
  // 1. Scan blockchain for Transfer logs where to === address
  try {
    const currentBlock = await provider.getBlockNumber();
    const chunkSize = config.maxBlockRange;
    const totalScanBlocks = config.scanBlocks;
    const numChunks = Math.ceil(totalScanBlocks / chunkSize);
    
    const transferTopic = '0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef';
    const paddedAddress = ethers.zeroPadValue(address, 32);
    const logPromises = [];

    for (let i = 0; i < numChunks; i++) {
      const toBlock = currentBlock - (i * chunkSize);
      const fromBlock = toBlock - chunkSize;
      if (fromBlock < 0) break;
      
      logPromises.push(
        provider.getLogs({
          topics: [transferTopic, null, paddedAddress],
          fromBlock: '0x' + fromBlock.toString(16),
          toBlock: '0x' + toBlock.toString(16)
        }).catch(() => [])
      );
    }

    const logResults = await Promise.all(logPromises);
    const allLogs = logResults.flat();
    
    allLogs.forEach(log => {
      const cAddr = log.address.toLowerCase();
      if (log.topics[3]) {
        try {
          const tId = BigInt(log.topics[3]).toString();
          if (!discoveredTokensMap.has(cAddr)) {
            discoveredTokensMap.set(cAddr, new Set());
          }
          discoveredTokensMap.get(cAddr).add(tId);
        } catch (e) {
          console.error('Failed to parse log tokenId:', e);
        }
      }
    });
  } catch (e) {
    console.error('Failed to auto-discover tokens from logs:', e);
  }

  // 2. Combine auto-discovered contracts with user-tracked watchlist contracts
  const allContractsToScan = new Set([
    ...cleanTracked.map(c => c.toLowerCase()),
    ...discoveredTokensMap.keys()
  ]);

  // 3. Scan metadata and verify current balance for each contract
  for (const contractAddress of allContractsToScan) {
    if (!ethers.isAddress(contractAddress)) continue;
    
    try {
      const contract = new ethers.Contract(contractAddress, [
        ...ERC721_ABI,
        'function tokenOfOwnerByIndex(address owner, uint256 index) external view returns (uint256)',
        'function totalSupply() external view returns (uint256)'
      ], provider);

      const balanceBig = await contract.balanceOf(address).catch(() => 0n);
      const balance = Number(balanceBig);
      if (balance === 0) continue;

      const name = await contract.name().catch(() => 'Unknown Collection');
      const symbol = await contract.symbol().catch(() => 'NFT');

      const tokenIds = new Set();
      if (discoveredTokensMap.has(contractAddress)) {
        discoveredTokensMap.get(contractAddress).forEach(id => tokenIds.add(id));
      }

      // Check enumerable standard
      try {
        const promises = [];
        for (let i = 0; i < balance; i++) {
          promises.push(contract.tokenOfOwnerByIndex(address, i));
        }
        const ids = await Promise.all(promises);
        ids.forEach(id => tokenIds.add(id.toString()));
      } catch (e) {
        // Fallback scan token IDs 0 to 100
        if (tokenIds.size === 0) {
          try {
            const scanRange = Array.from({ length: 101 }, (_, i) => i);
            const promises = scanRange.map(id => 
              contract.ownerOf(id)
                .then(owner => ({ id, owner }))
                .catch(() => null)
            );
            const results = await Promise.all(promises);
            results.forEach(res => {
              if (res && res.owner.toLowerCase() === address.toLowerCase()) {
                tokenIds.add(res.id.toString());
              }
            });
          } catch (scanErr) {
            console.error('Scan error for contract', contractAddress, scanErr);
          }
        }
      }

      // 4. Retrieve tokenURI metadata
      for (const tokenId of tokenIds) {
        const isOwner = await contract.ownerOf(tokenId)
          .then(owner => owner.toLowerCase() === address.toLowerCase())
          .catch(() => false);
          
        if (!isOwner) continue;

        try {
          const rawTokenURI = await contract.tokenURI(tokenId).catch(() => '');
          let metadata = {
            name: `${name} #${tokenId}`,
            description: 'No description provided.',
            image: '',
            attributes: []
          };
          
          if (rawTokenURI) {
            const resolvedURI = resolveIPFS(rawTokenURI);
            if (resolvedURI.startsWith('data:application/json;base64,')) {
              try {
                const base64Data = resolvedURI.split(',')[1];
                const decoded = atob(base64Data);
                metadata = JSON.parse(decoded);
              } catch (e) {
                console.error('Failed to parse base64 metadata', e);
              }
            } else if (resolvedURI.startsWith('http')) {
              try {
                const res = await fetch(resolvedURI);
                if (res.ok) {
                  metadata = await res.json();
                }
              } catch (e) {
                console.error('Failed to fetch tokenURI metadata', e);
              }
            }
          }

          if (metadata.image) {
            metadata.image = resolveIPFS(metadata.image);
          }

          discoveredNfts.push({
            contractAddress,
            tokenId,
            name: metadata.name || `${name} #${tokenId}`,
            symbol,
            type: 'ERC-721',
            image: metadata.image,
            description: metadata.description,
            explorerUrl: `${config.blockExplorerUrls[0]}/token/${contractAddress}/instance/${tokenId}`,
          });
        } catch (tokenErr) {
          console.error('Error fetching token data:', tokenId, tokenErr);
        }
      }
    } catch (contractErr) {
      console.error('Error querying contract:', contractAddress, contractErr);
    }
  }

  return discoveredNfts;
};

// Direct On-Chain RPC Call to verify owner and fetch metadata for any arbitrary NFT
export const verifyNftOnChain = async (contractAddress, tokenId, networkKey = 'ritualTestnet') => {
  const provider = getFallbackProvider(networkKey);
  const config = NETWORKS[networkKey] || NETWORKS.ritualTestnet;
  
  try {
    if (!ethers.isAddress(contractAddress)) {
      throw new Error('Invalid contract address format');
    }

    const contract = new ethers.Contract(contractAddress, ERC721_ABI, provider);

    const [name, symbol, owner, rawTokenURI] = await Promise.all([
      contract.name().catch(() => 'Unknown Collection'),
      contract.symbol().catch(() => 'NFT'),
      contract.ownerOf(tokenId),
      contract.tokenURI(tokenId).catch(() => ''),
    ]);

    let metadata = {
      name: `${name} #${tokenId}`,
      description: 'No description provided.',
      image: '',
      attributes: []
    };
    
    let rawMetadataJson = null;

    if (rawTokenURI) {
      const resolvedURI = resolveIPFS(rawTokenURI);
      if (resolvedURI.startsWith('data:application/json;base64,')) {
        try {
          const base64Data = resolvedURI.split(',')[1];
          const decoded = atob(base64Data);
          metadata = JSON.parse(decoded);
          rawMetadataJson = metadata;
        } catch (e) {
          console.error('Failed to parse base64 metadata', e);
        }
      } else if (resolvedURI.startsWith('http://') || resolvedURI.startsWith('https://')) {
        try {
          const res = await fetch(resolvedURI);
          if (res.ok) {
            metadata = await res.json();
            rawMetadataJson = metadata;
          }
        } catch (e) {
          console.error('Failed to fetch HTTP tokenURI metadata', e);
        }
      }
    }

    if (metadata.image) {
      metadata.image = resolveIPFS(metadata.image);
    }

    return {
      success: true,
      name,
      symbol,
      owner,
      tokenURI: rawTokenURI,
      metadata,
      rawMetadataJson,
      explorerUrl: `${config.blockExplorerUrls[0]}/token/${contractAddress}/instance/${tokenId}`,
    };
  } catch (error) {
    console.error('On-chain verification error:', error);
    throw new Error(error.reason || error.message || 'Verification failed. Verify the contract support ERC-721 and token ID exists.');
  }
};

// Deploy custom ERC-721 collection (Ritual Testnet only sandbox)
export const deployNFTCollection = async (provider, name, symbol) => {
  const signer = await provider.getSigner();
  
  const factory = new ethers.ContractFactory(
    simpleNftArtifact.abi,
    simpleNftArtifact.bytecode,
    signer
  );

  console.log(`Deploying collection "${name}" (${symbol})...`);
  const contract = await factory.deploy(name, symbol);
  await contract.waitForDeployment();
  
  const deployedAddress = await contract.getAddress();
  return deployedAddress;
};

// Mint an NFT on the custom deployed contract (Ritual Testnet only sandbox)
export const mintNFT = async (provider, contractAddress, recipientAddress, tokenURIString) => {
  const signer = await provider.getSigner();
  
  const contract = new ethers.Contract(
    contractAddress,
    simpleNftArtifact.abi,
    signer
  );

  console.log(`Minting NFT to ${recipientAddress}...`);
  const tx = await contract.mint(recipientAddress, tokenURIString);
  const receipt = await tx.wait();
  
  let tokenId = '0';
  for (const log of receipt.logs) {
    try {
      const parsedLog = contract.interface.parseLog(log);
      if (parsedLog && parsedLog.name === 'Transfer') {
        tokenId = parsedLog.args.tokenId.toString();
        break;
      }
    } catch (e) {
      // Ignored
    }
  }

  return {
    transactionHash: receipt.hash,
    tokenId,
  };
};
