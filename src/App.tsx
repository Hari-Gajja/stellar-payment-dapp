import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  CircleDollarSign,
  ClipboardCopy,
  ExternalLink,
  FileText,
  Github,
  Globe,
  LayoutGrid,
  LoaderCircle,
  Menu,
  RefreshCw,
  Rocket,
  Send,
  ShieldCheck,
  Sparkles,
  SquareDashed,
  X,
  Wallet,
  XCircle,
} from 'lucide-react';
import {
  getAddress,
  getNetworkDetails,
  isConnected as isFreighterConnected,
  requestAccess,
  signTransaction,
} from '@stellar/freighter-api';
import { Asset, Horizon, Memo, Operation, StrKey, TransactionBuilder } from '@stellar/stellar-sdk';

type NetworkDetails = {
  network: string;
  networkUrl: string;
  networkPassphrase: string;
  sorobanRpcUrl?: string;
};

const TESTNET_NETWORK = 'TESTNET';

type PageKey = 'home' | 'wallet' | 'transactions' | 'about';

const navigationLinks = [
  { label: 'Home', page: 'home' as const },
  { label: 'Wallet', page: 'wallet' as const },
  { label: 'Transactions', page: 'transactions' as const },
  { label: 'About', page: 'about' as const },
  { label: 'GitHub', href: 'https://github.com/', external: true },
];

const featureCards = [
  {
    title: 'Secure Wallet Connection',
    description: 'Connect Freighter without exposing private keys.',
    icon: ShieldCheck,
  },
  {
    title: 'Instant Balance Updates',
    description: 'Fetch live Testnet balance updates in seconds.',
    icon: CircleDollarSign,
  },
  {
    title: 'Fast Testnet Payments',
    description: 'Send XLM and receive instant confirmation.',
    icon: Rocket,
  },
];

const processSteps = [
  {
    step: '01',
    title: 'Connect Wallet',
    description: 'Authorize Freighter.',
    icon: Wallet,
  },
  {
    step: '02',
    title: 'Review Balance',
    description: 'View your available XLM.',
    icon: CircleDollarSign,
  },
  {
    step: '03',
    title: 'Send Payment',
    description: 'Send XLM on Testnet.',
    icon: Send,
  },
];

function formatAmount(value: number) {
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

function formatAddress(value: string) {
  return `${value.slice(0, 4)}...${value.slice(-4)}`;
}

function buildMemo(value: string) {
  const text = value.trim();

  if (!text) {
    return Memo.none();
  }

  return Memo.text(text.slice(0, 28));
}

async function fetchNativeBalance(address: string, network: NetworkDetails) {
  const server = new Horizon.Server(network.networkUrl);
  const account = await server.loadAccount(address);
  const nativeBalance = account.balances.find((entry) => entry.asset_type === 'native');

  if (!nativeBalance) {
    throw new Error('Native XLM balance was not found for this account.');
  }

  return Number(nativeBalance.balance);
}

function AnimatedBalance({ value, refreshKey }: { value: number; refreshKey: number }) {
  const [displayValue, setDisplayValue] = useState(value);
  const frameRef = useRef<number | null>(null);

  useEffect(() => {
    const start = performance.now();
    const from = displayValue;
    const to = value;
    const duration = 260;

    const tick = (time: number) => {
      const progress = Math.min((time - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayValue(from + (to - from) * eased);

      if (progress < 1) {
        frameRef.current = requestAnimationFrame(tick);
      }
    };

    frameRef.current = requestAnimationFrame(tick);

    return () => {
      if (frameRef.current) {
        cancelAnimationFrame(frameRef.current);
      }
    };
  }, [refreshKey, value]);

  return <span>{formatAmount(displayValue)}</span>;
}

function SkeletonLine({ className = '' }: { className?: string }) {
  return <div className={`skeleton ${className}`} aria-hidden="true" />;
}

function SectionHeading({
  eyebrow,
  title,
  description,
  align = 'left',
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  align?: 'left' | 'center';
}) {
  return (
    <div className={`section-heading section-heading--${align}`}>
      {eyebrow ? <div className="section-eyebrow">{eyebrow}</div> : null}
      <h2>{title}</h2>
      {description ? <p>{description}</p> : null}
    </div>
  );
}

function SmallMetric({ label, value }: { label: string; value: string }) {
  return (
    <div className="small-metric">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function HeroPreview({
  connected,
  walletAddress,
  balance,
  walletNetwork,
  balanceStatus,
  message,
}: {
  connected: boolean;
  walletAddress: string | null;
  balance: number | null;
  walletNetwork: NetworkDetails | null;
  balanceStatus: 'idle' | 'loading' | 'ready' | 'error';
  message: string;
}) {
  return (
    <motion.div
      className="hero-preview"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: 'easeOut' }}
    >
      <div className="hero-preview__glow" aria-hidden="true" />
      <div className="hero-preview__card">
        <div className="preview-top">
          <div>
            <div className="preview-label">Wallet</div>
            <div className="preview-title">{connected ? 'Connected' : 'Ready'}</div>
          </div>
          <div className={`status-pill status-pill--${connected ? 'success' : 'neutral'}`}>
            {connected ? 'Live' : 'Idle'}
          </div>
        </div>

        <div className="preview-grid">
          <SmallMetric label="Address" value={walletAddress ? formatAddress(walletAddress) : 'GD3A...QK8L'} />
          <SmallMetric label="Balance" value={connected && balance !== null ? `${formatAmount(balance)} XLM` : '12,500.00 XLM'} />
          <SmallMetric label="Network" value={walletNetwork?.network === TESTNET_NETWORK ? 'Testnet' : 'Testnet'} />
          <div className="preview-transaction">
            <div className="preview-transaction__head">
              <span>Recent</span>
              <ChevronRight size={16} />
            </div>
            <div className="preview-transaction__body">
              <strong>Sent</strong>
              <span>5 XLM · 2m ago</span>
              <div className={`status-pill status-pill--${balanceStatus === 'error' ? 'error' : 'success'}`}>
                {balanceStatus === 'error' ? 'Review' : 'Successful'}
              </div>
            </div>
          </div>
        </div>

        <div className="hero-preview__footer">{walletAddress ? formatAddress(walletAddress) : 'Connect Freighter to begin.'}</div>
      </div>
    </motion.div>
  );
}

export default function App() {
  const [activePage, setActivePage] = useState<PageKey>('home');
  const [walletAddress, setWalletAddress] = useState<string | null>(null);
  const [walletNetwork, setWalletNetwork] = useState<NetworkDetails | null>(null);
  const [walletStatus, setWalletStatus] = useState<'idle' | 'checking' | 'connected' | 'missing' | 'error'>('idle');
  const [walletMessage, setWalletMessage] = useState('Connect Freighter.');
  const [copyState, setCopyState] = useState<'idle' | 'copied'>('idle');
  const [balance, setBalance] = useState<number | null>(null);
  const [balanceStatus, setBalanceStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');
  const [balanceMessage, setBalanceMessage] = useState('Balance loads after connection.');
  const [refreshKey, setRefreshKey] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [amount, setAmount] = useState('');
  const [destination, setDestination] = useState('');
  const [memo, setMemo] = useState('');
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [message, setMessage] = useState('Connect Freighter on Testnet.');
  const [hash, setHash] = useState('');
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const connected = Boolean(walletAddress);
  const isTestnet = walletNetwork?.network === TESTNET_NETWORK;
  const canSubmit = connected && isTestnet && status !== 'loading';

  async function syncWalletData(address: string, network: NetworkDetails) {
    if (network.network !== TESTNET_NETWORK) {
      setBalance(null);
      setBalanceStatus('error');
      setBalanceMessage('Switch Freighter to Testnet.');
      return false;
    }

    setBalanceStatus('loading');
    setBalanceMessage('Loading balance.');

    try {
      const nativeBalance = await fetchNativeBalance(address, network);
      setBalance(nativeBalance);
      setBalanceStatus('ready');
      setBalanceMessage('Live balance loaded.');
      return true;
    } catch {
      setBalance(null);
      setBalanceStatus('error');
      setBalanceMessage('Balance unavailable.');
      return false;
    }
  }

  useEffect(() => {
    let isMounted = true;

    async function detectFreighter() {
      try {
        const result = await isFreighterConnected();

        if (!isMounted) {
          return;
        }

        if (!result.isConnected) {
          setWalletStatus('missing');
          setWalletMessage('Freighter not detected.');
          return;
        }

        const networkDetails = await getNetworkDetails();

        if (!isMounted) {
          return;
        }

        if (networkDetails.error) {
          setWalletStatus('error');
          setWalletMessage(networkDetails.error.message ?? 'Unable to read the network.');
          return;
        }

        setWalletNetwork(networkDetails);

        const addressResult = await getAddress();

        if (!isMounted) {
          return;
        }

        if (addressResult.error || !addressResult.address) {
          setWalletStatus('idle');
          setWalletMessage('Freighter installed. Connect to continue.');
          return;
        }

        setWalletAddress(addressResult.address);
        setWalletStatus('connected');

        if (networkDetails.network !== TESTNET_NETWORK) {
          setWalletAddress(null);
          setWalletStatus('error');
          setWalletMessage('Switch Freighter to Testnet.');
          setBalanceMessage('Switch Freighter to Testnet.');
          setBalance(null);
          setBalanceStatus('error');
          return;
        }

        setWalletAddress(addressResult.address);
        setWalletMessage(`Connected ${formatAddress(addressResult.address)}.`);
        void syncWalletData(addressResult.address, networkDetails);
      } catch {
        if (!isMounted) {
          return;
        }

        setWalletStatus('error');
        setWalletMessage('Unable to check Freighter.');
      }
    }

    void detectFreighter();

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (copyState !== 'copied') {
      return;
    }

    const timer = window.setTimeout(() => setCopyState('idle'), 1800);
    return () => window.clearTimeout(timer);
  }, [copyState]);

  useEffect(() => {
    const updateScrollState = () => {
      setIsScrolled(window.scrollY > 8);
    };

    updateScrollState();
    window.addEventListener('scroll', updateScrollState, { passive: true });

    return () => window.removeEventListener('scroll', updateScrollState);
  }, []);

  const accentState = useMemo(
    () =>
      status === 'success'
        ? { label: 'Confirmed', tone: 'success' }
        : status === 'error'
          ? { label: 'Failed', tone: 'error' }
          : status === 'loading'
            ? { label: 'Processing', tone: 'pending' }
            : { label: 'Idle', tone: 'neutral' },
    [status],
  );

  async function handleCopy() {
    if (!walletAddress) {
      return;
    }

    await navigator.clipboard.writeText(walletAddress);
    setCopyState('copied');
  }

  async function handleConnect() {
    setWalletStatus('checking');
    setWalletMessage('Opening Freighter...');

    try {
      const installedResult = await isFreighterConnected();

      if (!installedResult.isConnected) {
        setWalletAddress(null);
        setWalletStatus('missing');
        setWalletMessage('Freighter not installed.');
        return;
      }

      const accessResult = await requestAccess();

      if (accessResult.error || !accessResult.address) {
        setWalletAddress(null);
        setWalletStatus('error');
        setWalletMessage(accessResult.error?.message ?? 'Connection cancelled.');
        return;
      }

      const networkDetails = await getNetworkDetails();

      if (networkDetails.error) {
        setWalletAddress(null);
        setWalletStatus('error');
        setWalletMessage(networkDetails.error.message ?? 'Unable to read the network.');
        return;
      }

      setWalletNetwork(networkDetails);

      if (networkDetails.network !== TESTNET_NETWORK) {
        setWalletAddress(null);
        setWalletStatus('error');
        setWalletMessage('Switch Freighter to Testnet.');
        setBalance(null);
        setBalanceStatus('error');
        return;
      }

      setWalletAddress(accessResult.address);
      setWalletStatus('connected');
      setWalletMessage(`Connected ${formatAddress(accessResult.address)}.`);
      await syncWalletData(accessResult.address, networkDetails);
    } catch {
      setWalletAddress(null);
      setWalletStatus('error');
      setWalletMessage('Unable to connect.');
    }
  }

  function handleDisconnect() {
    setWalletAddress(null);
    setWalletNetwork(null);
    setWalletStatus('idle');
    setWalletMessage('Freighter disconnected.');
    setBalance(null);
    setBalanceStatus('idle');
    setBalanceMessage('Balance loads after connection.');
    setAmount('');
    setDestination('');
    setMemo('');
    setStatus('idle');
    setMessage('Connect Freighter on Testnet.');
    setHash('');
  }

  function navigateTo(page: PageKey) {
    setActivePage(page);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  const pageTitle =
    activePage === 'home'
      ? 'Modern blockchain payments.'
      : activePage === 'wallet'
        ? 'Wallet, balance, and send.'
        : activePage === 'transactions'
          ? 'Fast transaction workflow.'
          : 'About this app.';

  const pageSummary =
    activePage === 'home'
      ? 'A clean Stellar Testnet payment experience.'
      : activePage === 'wallet'
        ? 'Connect Freighter and view your balance.'
        : activePage === 'transactions'
          ? 'Build, sign, and submit on Testnet.'
          : 'Built for a polished Stellar demo.';

  function handleRefresh() {
    if (!walletAddress || !walletNetwork) {
      return;
    }

    setIsRefreshing(true);
    void syncWalletData(walletAddress, walletNetwork)
      .finally(() => {
        setRefreshKey((current) => current + 1);
        setIsRefreshing(false);
      });
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();

    if (!connected || !walletNetwork) {
      setStatus('error');
      setMessage('Connect a wallet before sending a payment.');
      setHash('');
      return;
    }

    if (!isTestnet) {
      setStatus('error');
      setMessage('Switch Freighter to Stellar Testnet before sending transactions.');
      setHash('');
      return;
    }

    const parsedAmount = Number(amount.trim());
    const trimmedDestination = destination.trim().toUpperCase();
    const isDestinationValid = StrKey.isValidEd25519PublicKey(trimmedDestination);
    const isAmountValid = /^\d+(\.\d{1,7})?$/.test(amount.trim()) && parsedAmount > 0;

    if (!isAmountValid) {
      setStatus('error');
      setMessage('Enter a valid XLM amount with up to 7 decimal places.');
      setHash('');
      return;
    }

    if (!isDestinationValid) {
      setStatus('error');
      setMessage('Destination address does not look like a valid Stellar account.');
      setHash('');
      return;
    }

    if (balance !== null && parsedAmount > balance) {
      setStatus('error');
      setMessage('Insufficient balance for this payment. Refresh or reduce the amount.');
      setHash('');
      return;
    }

    setStatus('loading');
    setMessage('Building, signing, and submitting the transaction on Stellar Testnet...');
    setHash('');

    void (async () => {
      try {
        const server = new Horizon.Server(walletNetwork.networkUrl);
        const sourceAccount = await server.loadAccount(walletAddress);

        const transaction = new TransactionBuilder(sourceAccount, {
          fee: '100',
          networkPassphrase: walletNetwork.networkPassphrase,
        })
          .addOperation(
            Operation.payment({
              destination: trimmedDestination,
              asset: Asset.native(),
              amount: parsedAmount.toFixed(7).replace(/\.0+$/, '').replace(/(\.\d*?)0+$/, '$1'),
            }),
          )
          .addMemo(buildMemo(memo))
          .setTimeout(30)
          .build();

        const signResult = await signTransaction(transaction.toXDR(), {
          networkPassphrase: walletNetwork.networkPassphrase,
          address: walletAddress,
        });

        if (signResult.error || !signResult.signedTxXdr) {
          throw new Error(signResult.error?.message ?? 'Freighter did not sign the transaction.');
        }

        const signedTransaction = TransactionBuilder.fromXDR(signResult.signedTxXdr, walletNetwork.networkPassphrase);
        const response = await server.submitTransaction(signedTransaction);

        setStatus('success');
        setMessage(`Payment of ${formatAmount(parsedAmount)} XLM submitted successfully on Stellar Testnet.`);
        setHash(response.hash);

        await syncWalletData(walletAddress, walletNetwork);
        setRefreshKey((current) => current + 1);
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Transaction failed on Stellar Testnet.';
        setStatus('error');
        setMessage(errorMessage);
        setHash('');
      }
    })();
  }

  return (
    <main className="page-shell">
      <header className={`topbar ${isScrolled ? 'topbar--solid' : ''}`}>
        <div className="topbar__inner">
          <button type="button" className="brand" onClick={() => navigateTo('home')}>
            <span className="brand-mark">S</span>
            <span className="brand-copy">
              <strong>Stellar Payments</strong>
              <span>Testnet dApp</span>
            </span>
          </button>

          <nav className="nav-links" aria-label="Primary">
            {navigationLinks.map((link) =>
              link.external ? (
                <a key={link.label} href={link.href} target="_blank" rel="noreferrer">
                  {link.label}
                </a>
              ) : (
                <button
                  key={link.label}
                  type="button"
                  className={activePage === link.page ? 'is-active' : ''}
                  onClick={() => navigateTo(link.page)}
                >
                  {link.label}
                </button>
              ),
            )}
          </nav>

          <div className="topbar__actions">
            <div className="network-badge">
              <Globe size={14} />
              Stellar Testnet
            </div>
            <motion.button
              type="button"
              className="button-primary button-primary--small"
              whileHover={{ y: -1, scale: 1.01 }}
              whileTap={{ scale: 0.98 }}
              disabled={walletStatus === 'checking'}
              onClick={connected ? handleDisconnect : handleConnect}
            >
              {walletStatus === 'checking' ? 'Connecting' : connected ? 'Disconnect' : 'Connect Wallet'}
            </motion.button>
            <button type="button" className="mobile-toggle" onClick={() => setMobileMenuOpen((current) => !current)}>
              {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </div>

        <AnimatePresence>
          {mobileMenuOpen ? (
            <motion.div
              className="mobile-menu"
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.18, ease: 'easeOut' }}
            >
              {navigationLinks.map((link) =>
                link.external ? (
                  <a key={link.label} href={link.href} target="_blank" rel="noreferrer">
                    {link.label}
                  </a>
                ) : (
                  <button
                    key={link.label}
                    type="button"
                    className={activePage === link.page ? 'is-active' : ''}
                    onClick={() => navigateTo(link.page)}
                  >
                    {link.label}
                  </button>
                ),
              )}
            </motion.div>
          ) : null}
        </AnimatePresence>
      </header>

      {activePage === 'home' ? (
        <>
          <section id="hero" className="hero-section">
            <div className="hero-grid">
              <motion.div
                className="hero-copy"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.28, ease: 'easeOut' }}
              >
                <div className="hero-badge">Stellar Testnet</div>
                <h1>Send XLM. Stay focused.</h1>
                <p>Connect Freighter, check balance, and send on Testnet.</p>

                <div className="hero-actions">
                  <motion.button
                    type="button"
                    className="button-primary"
                    whileHover={{ y: -1, scale: 1.01 }}
                    whileTap={{ scale: 0.98 }}
                    disabled={walletStatus === 'checking'}
                    onClick={connected ? handleDisconnect : handleConnect}
                  >
                    {walletStatus === 'checking' ? (
                      <>
                        <LoaderCircle size={18} className="spin" strokeWidth={1.8} />
                        Connecting
                      </>
                    ) : connected ? (
                      <>
                        Disconnect
                        <XCircle size={18} strokeWidth={1.8} />
                      </>
                    ) : (
                      <>
                        Connect
                        <ArrowRight size={18} strokeWidth={1.8} />
                      </>
                    )}
                  </motion.button>

                  <a className="button-secondary button-link" href="https://docs.freighter.app/" target="_blank" rel="noreferrer">
                    View Documentation
                    <ExternalLink size={18} strokeWidth={1.8} />
                  </a>
                </div>

                <div className="trust-list" aria-label="Trust signals">
                  <span>✓ Stellar</span>
                  <span>✓ Freighter</span>
                  <span>✓ Open Source</span>
                </div>
              </motion.div>

              <HeroPreview
                connected={connected}
                walletAddress={walletAddress}
                balance={balance}
                walletNetwork={walletNetwork}
                balanceStatus={balanceStatus}
                message={walletMessage}
              />
            </div>
          </section>

          <section className="section-block section-block--compact">
            <SectionHeading title="Payments, simplified." description="Stellar Testnet. Freighter. XLM." />

            <div className="feature-grid">
              {featureCards.map((card, index) => {
                const Icon = card.icon;

                return (
                  <motion.article
                    key={card.title}
                    className="feature-card"
                    initial={{ opacity: 0, y: 16 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.35 }}
                    transition={{ duration: 0.24, delay: index * 0.04, ease: 'easeOut' }}
                    whileHover={{ y: -2 }}
                  >
                    <div className="feature-icon">
                      <Icon size={18} strokeWidth={1.8} />
                    </div>
                    <h3>{card.title}</h3>
                    <p>{card.description}</p>
                  </motion.article>
                );
              })}
            </div>
          </section>

          <section className="section-block">
            <SectionHeading title="Simple workflow." description="Connect. Review. Send." />

            <div className="timeline">
              {processSteps.map((step, index) => {
                const Icon = step.icon;

                return (
                  <motion.article
                    key={step.title}
                    className="timeline-step"
                    initial={{ opacity: 0, y: 16 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.35 }}
                    transition={{ duration: 0.24, delay: index * 0.05, ease: 'easeOut' }}
                    whileHover={{ y: -2 }}
                  >
                    <div className="timeline-step__index">{step.step}</div>
                    <div className="timeline-step__icon">
                      <Icon size={18} strokeWidth={1.8} />
                    </div>
                    <div>
                      <h3>{step.title}</h3>
                      <p>{step.description}</p>
                    </div>
                  </motion.article>
                );
              })}
            </div>
          </section>
        </>
      ) : null}

      {activePage === 'wallet' || activePage === 'transactions' ? (
        <section id="wallet" className="section-block section-block--dashboard">
          <SectionHeading title={pageTitle} description={pageSummary} />

          {!connected ? (
            <motion.article
              className="empty-state-card"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.26, ease: 'easeOut' }}
            >
              <div className="empty-state-card__visual">
                <SquareDashed size={56} strokeWidth={1.5} />
              </div>
              <h3>Connect Wallet</h3>
              <p>Use Freighter to continue.</p>
              <motion.button
                type="button"
                className="button-primary"
                whileHover={{ y: -1, scale: 1.01 }}
                whileTap={{ scale: 0.98 }}
                disabled={walletStatus === 'checking'}
                onClick={handleConnect}
              >
                Connect Wallet
              </motion.button>
            </motion.article>
          ) : activePage === 'wallet' ? (
            <div className="dashboard-grid">
              <motion.article
                id="wallet-card"
                className="dashboard-card"
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.24, ease: 'easeOut' }}
              >
                <div className="card-topline">
                  <span>Wallet</span>
                  <Wallet size={16} strokeWidth={1.8} />
                </div>
                <h3>Wallet</h3>
                <div className="wallet-detail">
                  <span>Address</span>
                  <strong>{formatAddress(walletAddress ?? '')}</strong>
                </div>
                <div className="card-actions">
                  <button type="button" className="text-button" onClick={handleCopy}>
                    {copyState === 'copied' ? 'Copied' : 'Copy'}
                  </button>
                  <button type="button" className="text-button" onClick={handleDisconnect}>
                    Disconnect
                  </button>
                </div>
              </motion.article>

              <motion.article
                className="dashboard-card dashboard-card--balance"
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.24, ease: 'easeOut' }}
              >
                <div className="card-topline">
                  <span>Balance</span>
                  <RefreshCw size={16} strokeWidth={1.8} />
                </div>
                <h3>Balance</h3>
                {connected && isTestnet && balance !== null ? (
                  <div className="balance-display">
                    <AnimatedBalance value={balance} refreshKey={refreshKey} />
                    <span>XLM</span>
                  </div>
                ) : (
                  <SkeletonLine className="skeleton-balance" />
                )}
                <p>{balanceMessage}</p>
                <motion.button
                  type="button"
                  className="button-secondary"
                  whileHover={{ y: -1, scale: 1.01 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={handleRefresh}
                  disabled={!connected || !isTestnet || isRefreshing || balanceStatus === 'loading'}
                >
                  {isRefreshing ? <LoaderCircle size={16} className="spin" strokeWidth={1.8} /> : null}
                  Refresh
                </motion.button>
              </motion.article>
            </div>
          ) : (
            <div className="dashboard-grid">
              <motion.article
                id="transactions"
                className="dashboard-card"
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.24, ease: 'easeOut' }}
              >
                <div className="card-topline">
                  <span>Send Payment</span>
                  <Send size={16} strokeWidth={1.8} />
                </div>
                <h3>Send</h3>
                <form className="payment-form" onSubmit={handleSubmit}>
                  <label className="field">
                      <span>Destination</span>
                    <input
                      value={destination}
                      onChange={(event) => setDestination(event.target.value.toUpperCase())}
                      placeholder="G..."
                      spellCheck={false}
                    />
                  </label>
                  <div className="field-row">
                    <label className="field">
                      <span>Amount</span>
                      <input
                        inputMode="decimal"
                        value={amount}
                        onChange={(event) => setAmount(event.target.value)}
                        placeholder="15.00"
                      />
                    </label>
                    <label className="field">
                      <span>Memo</span>
                      <input value={memo} onChange={(event) => setMemo(event.target.value)} placeholder="Note" />
                    </label>
                  </div>
                  <motion.button
                    type="submit"
                    className="button-primary"
                    whileHover={{ y: -1, scale: 1.01 }}
                    whileTap={{ scale: 0.98 }}
                    disabled={!canSubmit}
                  >
                    {status === 'loading' ? <LoaderCircle size={18} className="spin" strokeWidth={1.8} /> : <Send size={18} strokeWidth={1.8} />}
                    Send XLM
                  </motion.button>
                </form>
              </motion.article>

              <motion.article
                className="dashboard-card"
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.24, ease: 'easeOut' }}
              >
                <div className="card-topline">
                  <span>Status</span>
                  <CheckCircle2 size={16} strokeWidth={1.8} />
                </div>
                <h3>Status</h3>
                <AnimatePresence mode="wait">
                  {status === 'loading' ? (
                    <motion.div key="loading" className="status-stack" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                      <SkeletonLine className="skeleton-line-lg" />
                      <SkeletonLine className="skeleton-line-sm" />
                    </motion.div>
                  ) : status === 'success' ? (
                    <motion.div key="success" className="status-state status-state--success" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}>
                      <CheckCircle2 size={22} strokeWidth={1.8} />
                      <strong>{message}</strong>
                      <p>{hash ? `Hash ${hash}` : 'Transaction confirmed.'}</p>
                    </motion.div>
                  ) : status === 'error' ? (
                    <motion.div key="error" className="status-state status-state--error" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}>
                      <XCircle size={22} strokeWidth={1.8} />
                      <strong>{message}</strong>
                      <p>Check the form or Testnet network.</p>
                    </motion.div>
                  ) : (
                    <motion.div key="idle" className="status-state" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}>
                      <Wallet size={22} strokeWidth={1.8} />
                      <strong>{message}</strong>
                      <p>Results will appear here.</p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.article>
            </div>
          )}
        </section>
      ) : null}

      {activePage === 'about' ? (
        <section className="section-block section-block--dashboard">
          <SectionHeading title="About" description="Built for a clean Stellar demo." />
          <div className="feature-grid">
            <motion.article className="feature-card" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.24, ease: 'easeOut' }}>
              <div className="feature-icon"><FileText size={18} strokeWidth={1.8} /></div>
              <h3>Product</h3>
              <p>Freighter wallet, Testnet balance, and XLM payments.</p>
            </motion.article>
            <motion.article className="feature-card" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.24, ease: 'easeOut' }}>
              <div className="feature-icon"><Sparkles size={18} strokeWidth={1.8} /></div>
              <h3>Design</h3>
              <p>Minimal, calm, and typography-led.</p>
            </motion.article>
            <motion.article className="feature-card" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.24, ease: 'easeOut' }}>
              <div className="feature-icon"><ExternalLink size={18} strokeWidth={1.8} /></div>
              <h3>Stack</h3>
              <p>React, TypeScript, Stellar SDK, Freighter.</p>
            </motion.article>
          </div>
        </section>
      ) : null}

      <footer className="footer" aria-label="Footer">
        <div className="footer__brand">
          <strong>Stellar Payments</strong>
          <span>Payments for Stellar.</span>
        </div>

        <div className="footer__tech">
          <span>Built using</span>
          <a href="https://react.dev" target="_blank" rel="noreferrer">React</a>
          <a href="https://www.typescriptlang.org/" target="_blank" rel="noreferrer">TypeScript</a>
          <a href="https://developers.stellar.org/docs/build/guides" target="_blank" rel="noreferrer">Stellar SDK</a>
          <a href="https://docs.freighter.app/" target="_blank" rel="noreferrer">Freighter Wallet</a>
        </div>

        <div className="footer__links">
          <a href="https://github.com/" target="_blank" rel="noreferrer">
            GitHub Link
          </a>
          <span>Built for Stellar developers.</span>
        </div>
      </footer>
    </main>
  );
}