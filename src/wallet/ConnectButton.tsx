import { useWallet } from '@solana/wallet-adapter-react';
import { useWalletModal } from '@solana/wallet-adapter-react-ui';
import { Button } from '../components/ui';
import { shortAddr } from '../pet/engine';

export function ConnectButton({ size = 'md', variant = 'light' }: { size?: 'sm' | 'md' | 'lg'; variant?: 'primary' | 'light' | 'dark' }) {
  const { publicKey, disconnect, connecting } = useWallet();
  const { setVisible } = useWalletModal();

  if (publicKey) {
    return (
      <Button size={size} onClick={() => disconnect()} title="Disconnect wallet" style={{ background: 'var(--yellow)' }}>
        <span aria-hidden style={{ width: 10, height: 10, borderRadius: '50%', background: 'var(--mint)', border: '2px solid var(--ink)' }} />
        {shortAddr(publicKey.toBase58())}
      </Button>
    );
  }
  return (
    <Button size={size} variant={variant} onClick={() => setVisible(true)} disabled={connecting}>
      {connecting ? 'Connecting…' : 'Connect wallet'}
    </Button>
  );
}
