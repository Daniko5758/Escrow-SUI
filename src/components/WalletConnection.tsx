"use client";

import {
  useCurrentAccount,
  useConnectWallet,
  useDisconnectWallet,
  useWallets,
  useSuiClientQuery,
} from "@mysten/dapp-kit";
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";

interface WalletInfoProps {
  account: any;
  balance: string;
  onDisconnect: () => void;
}

const WalletInfo = ({ account, balance, onDisconnect }: WalletInfoProps) => {
  const formatAddress = (address: string) =>
    `${address.slice(0, 6)}...${address.slice(-4)}`;

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="badge mono text-xs">
        <span className="badge-dot" />
        {balance} SUI
      </div>

      <div className="badge mono text-xs">
        <span className="badge-dot" />
        {formatAddress(account.address)}
      </div>

      <button
        onClick={onDisconnect}
        className="btn btn-ghost btn-sm"
        title="Disconnect Wallet"
      >
        Disconnect
      </button>
    </div>
  );
};

interface WalletSelectorProps {
  wallets: any[];
  onConnect: (walletName: string) => void;
  isConnecting: boolean;
}

const WalletSelector = ({
  wallets,
  onConnect,
  isConnecting,
}: WalletSelectorProps) => {
  return (
    <div className="wallet-panel-inner">
      <div className="text-center">
        <h3 className="wallet-title text-lg font-semibold">Connect Wallet</h3>
        <p className="wallet-subtitle text-sm mt-1">Choose a wallet to continue</p>
      </div>

      <div className="wallet-divider" />

      <div className="space-y-3">
        {wallets.map((wallet) => (
          <button
            key={wallet.name}
            onClick={() => onConnect(wallet.name)}
            disabled={isConnecting}
            className="wallet-item"
          >
            <div className="wallet-icon">
              {wallet.icon ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={wallet.icon} alt={wallet.name} />
              ) : (
                <span className="text-white text-sm font-semibold">
                  {wallet.name.slice(0, 1).toUpperCase()}
                </span>
              )}
            </div>

            <div className="wallet-meta">
              <div className="wallet-name truncate">{wallet.name}</div>
              {wallet.version && (
                <div className="wallet-version">v{wallet.version}</div>
              )}
            </div>

            {isConnecting && <div className="loading-spinner" />}
          </button>
        ))}
      </div>
    </div>
  );
};

type AnchorRect = {
  top: number;
  bottom: number;
  left: number;
  right: number;
  width: number;
};

type PopoverPos = {
  top: number;
  left: number;
  width: number;
  align: "left" | "right";
};

const WalletConnection = () => {
  const currentAccount = useCurrentAccount();
  const { mutate: connect } = useConnectWallet();
  const { mutate: disconnect } = useDisconnectWallet();
  const wallets = useWallets();

  const { data: balance } = useSuiClientQuery(
    "getBalance",
    { owner: currentAccount?.address || "" },
    { enabled: !!currentAccount?.address }
  );

  const [isConnecting, setIsConnecting] = useState(false);
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  const btnRef = useRef<HTMLButtonElement | null>(null);

  const formatBalance = (b: any): string => {
    if (!b) return "0.0000";
    const total = b.totalBalance || "0";
    return (Number(total) / 1_000_000_000).toFixed(4);
  };

  const sortedWallets = useMemo(() => {
    const priority = ["Sui Wallet", "Stashed", "Suiet", "Ethos"];
    return [...wallets].sort((a, b) => {
      const ai = priority.indexOf(a.name);
      const bi = priority.indexOf(b.name);
      if (ai === -1 && bi === -1) return a.name.localeCompare(b.name);
      if (ai === -1) return 1;
      if (bi === -1) return -1;
      return ai - bi;
    });
  }, [wallets]);

  useEffect(() => setMounted(true), []);

  const getAnchorRect = (): AnchorRect | null => {
    const el = btnRef.current;
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return {
      top: r.top,
      bottom: r.bottom,
      left: r.left,
      right: r.right,
      width: r.width,
    };
  };

  const DROPDOWN_MAX = 360; // sedikit lebih lega
  const DROPDOWN_MIN = 260;
  const VIEWPORT_PAD = 12;
  const GAP_Y = 10;

  const computePopover = (): PopoverPos | null => {
    const rect = getAnchorRect();
    if (!rect) return null;

    const vw = window.innerWidth;

    const width = Math.max(
      DROPDOWN_MIN,
      Math.min(DROPDOWN_MAX, Math.floor(vw - VIEWPORT_PAD * 2))
    );

    const spaceRight = vw - rect.right - VIEWPORT_PAD;
    const spaceLeft = rect.left - VIEWPORT_PAD;

    const align: "left" | "right" =
      spaceRight >= width ? "left" : spaceLeft >= width ? "right" : "right";

    let left =
      align === "left"
        ? rect.left
        : rect.right - width;

    left = Math.max(VIEWPORT_PAD, Math.min(left, vw - width - VIEWPORT_PAD));

    return {
      top: rect.bottom + GAP_Y,
      left,
      width,
      align,
    };
  };

  const [pos, setPos] = useState<PopoverPos | null>(null);

  const openDropdown = () => {
    const p = computePopover();
    setPos(p);
    setOpen(true);
  };

  const closeDropdown = () => setOpen(false);

  useEffect(() => {
    if (!open) return;

    const onReposition = () => {
      const p = computePopover();
      setPos(p);
    };

    window.addEventListener("resize", onReposition);
    window.addEventListener("scroll", onReposition, true);
    return () => {
      window.removeEventListener("resize", onReposition);
      window.removeEventListener("scroll", onReposition, true);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeDropdown();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const handleConnect = async (walletName: string) => {
    try {
      setIsConnecting(true);

      const selectedWallet = sortedWallets.find((w) => w.name === walletName);
      if (!selectedWallet) {
        setIsConnecting(false);
        (window as any).showToast?.("Wallet not found", "error");
        return;
      }

      connect(
        { wallet: selectedWallet },
        {
          onSuccess: () => {
            setIsConnecting(false);
            closeDropdown();
            (window as any).showToast?.("Wallet connected", "success");
          },
          onError: (err) => {
            setIsConnecting(false);
            (window as any).showToast?.(
              err instanceof Error ? err.message : "Failed to connect",
              "error"
            );
          },
        }
      );
    } catch {
      setIsConnecting(false);
      (window as any).showToast?.("Failed to connect", "error");
    }
  };

  const handleDisconnect = () => {
    disconnect();
    closeDropdown();
    (window as any).showToast?.("Disconnected", "info");
  };

  if (currentAccount) {
    return (
      <WalletInfo
        account={currentAccount}
        balance={formatBalance(balance)}
        onDisconnect={handleDisconnect}
      />
    );
  }

  return (
    <>
      <button
        ref={btnRef}
        onClick={() => (open ? closeDropdown() : openDropdown())}
        className="btn btn-primary flex items-center gap-2"
        disabled={isConnecting}
      >
        {isConnecting ? (
          <>
            <div className="loading-spinner" />
            Connecting…
          </>
        ) : (
          "Connect Wallet"
        )}
      </button>

      {mounted &&
        open &&
        pos &&
        createPortal(
          <div className="wallet-overlay">
            {/* Backdrop */}
            <div className="wallet-backdrop" onClick={closeDropdown} />

            {/* Dropdown */}
            <div
              className="wallet-popover"
              style={{
                top: pos.top,
                left: pos.left,
                width: pos.width,
                maxWidth: `calc(100vw - ${VIEWPORT_PAD * 2}px)`,
              }}
            >
              <div className="wallet-panel">
                <WalletSelector
                  wallets={sortedWallets}
                  onConnect={handleConnect}
                  isConnecting={isConnecting}
                />
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
};

export default WalletConnection;
