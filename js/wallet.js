/* Optional Solana wallet helpers. Read balance without a signature.
   Payments are SPL transfers that the player approves in their own wallet.
   This file never asks for a seed phrase or a private key. */
(function (global) {
  const cfg = global.NeetConfig;
  const TOKEN_PROGRAM = "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA";
  const ATA_PROGRAM = "ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL";

  const Wallet = {
    provider: null,
    providerName: "",
    pubkey: "",
    balance: 0,
    status: "idle",
    error: "",
  };

  function web3() {
    return global.solanaWeb3;
  }

  function paymentsReady() {
    return !!(cfg.TIP_WALLET && isPubkey(cfg.TIP_WALLET) && isPubkey(cfg.NEET_MINT));
  }

  function isPubkey(value) {
    try {
      if (!web3() || !value) return false;
      const key = new (web3().PublicKey)(value);
      return key.toBytes().length === 32;
    } catch (err) {
      return false;
    }
  }

  function detectProvider() {
    const phantom = global.phantom && global.phantom.solana;
    if (phantom && (phantom.isPhantom || phantom.connect)) return { provider: phantom, name: "Phantom" };
    if (global.solana && (global.solana.isPhantom || global.solana.connect)) return { provider: global.solana, name: "Phantom" };
    if (global.solflare && global.solflare.connect) return { provider: global.solflare, name: "Solflare" };
    if (global.backpack && global.backpack.connect) return { provider: global.backpack, name: "Backpack" };
    return null;
  }

  async function rpc(method, params) {
    const res = await fetch(cfg.RPC_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: method, params: params }),
    });
    const data = await res.json();
    if (data.error) throw new Error(data.error.message || "RPC error");
    return data.result;
  }

  function tierFor(balance) {
    if (balance >= 1000000) return cfg.HOLDER_TIERS[0];
    if (balance >= 100000) return cfg.HOLDER_TIERS[1];
    if (balance > 0) return cfg.HOLDER_TIERS[2];
    return null;
  }

  async function readBalance(owner) {
    const result = await rpc("getTokenAccountsByOwner", [
      owner,
      { mint: cfg.NEET_MINT },
      { encoding: "jsonParsed" },
    ]);
    const accounts = (result && result.value) || [];
    let total = 0;
    accounts.forEach(function (row) {
      const info = row.account && row.account.data && row.account.data.parsed && row.account.data.parsed.info;
      const amount = info && info.tokenAmount;
      if (amount && info.mint === cfg.NEET_MINT) total += Number(amount.uiAmount || 0);
    });
    return total;
  }

  async function ata(owner, mint) {
    const sol = web3();
    const found = await sol.PublicKey.findProgramAddress(
      [owner.toBuffer(), new sol.PublicKey(TOKEN_PROGRAM).toBuffer(), mint.toBuffer()],
      new sol.PublicKey(ATA_PROGRAM)
    );
    return found[0];
  }

  function createAtaIx(payer, owner, mint, ataKey) {
    const sol = web3();
    return new sol.TransactionInstruction({
      programId: new sol.PublicKey(ATA_PROGRAM),
      keys: [
        { pubkey: payer, isSigner: true, isWritable: true },
        { pubkey: ataKey, isSigner: false, isWritable: true },
        { pubkey: owner, isSigner: false, isWritable: false },
        { pubkey: mint, isSigner: false, isWritable: false },
        { pubkey: new sol.PublicKey("11111111111111111111111111111111"), isSigner: false, isWritable: false },
        { pubkey: new sol.PublicKey(TOKEN_PROGRAM), isSigner: false, isWritable: false },
      ],
      data: new Uint8Array(0),
    });
  }

  function transferIx(source, dest, owner, rawAmount) {
    const sol = web3();
    const data = new Uint8Array(9);
    data[0] = 3;
    let n = BigInt(rawAmount);
    for (let i = 0; i < 8; i++) {
      data[1 + i] = Number(n & 0xffn);
      n >>= 8n;
    }
    return new sol.TransactionInstruction({
      programId: new sol.PublicKey(TOKEN_PROGRAM),
      keys: [
        { pubkey: source, isSigner: false, isWritable: true },
        { pubkey: dest, isSigner: false, isWritable: true },
        { pubkey: owner, isSigner: true, isWritable: false },
      ],
      data: data,
    });
  }

  function rawAmount(ui) {
    return BigInt(Math.round(ui * Math.pow(10, cfg.NEET_DECIMALS)));
  }

  async function accountExists(key) {
    const info = await rpc("getAccountInfo", [key.toString(), { encoding: "base64" }]);
    return !!(info && info.value);
  }

  async function confirmSignature(sig) {
    for (let i = 0; i < 30; i++) {
      const result = await rpc("getSignatureStatuses", [[sig], { searchTransactionHistory: true }]);
      const st = result && result.value && result.value[0];
      if (st && st.err) throw new Error("The transfer failed on chain");
      if (st && (st.confirmationStatus === "confirmed" || st.confirmationStatus === "finalized")) return st;
      await new Promise(function (r) { setTimeout(r, 800); });
    }
    throw new Error("The transfer was not confirmed yet");
  }

  function tokenDelta(tx, owner, mint) {
    const pre = (tx.meta && tx.meta.preTokenBalances) || [];
    const post = (tx.meta && tx.meta.postTokenBalances) || [];
    function sum(list) {
      return list.reduce(function (acc, row) {
        if (row.mint === mint && row.owner === owner) return acc + Number(row.uiTokenAmount.uiAmount || 0);
        return acc;
      }, 0);
    }
    return sum(post) - sum(pre);
  }

  async function verifyTransfer(sig, from, amount) {
    await confirmSignature(sig);
    const tx = await rpc("getTransaction", [sig, { encoding: "jsonParsed", maxSupportedTransactionVersion: 0 }]);
    if (!tx || !tx.meta || tx.meta.err) throw new Error("Could not confirm the transfer");
    const received = tokenDelta(tx, cfg.TIP_WALLET, cfg.NEET_MINT);
    const sent = -tokenDelta(tx, from, cfg.NEET_MINT);
    if (received + 1e-6 < amount || sent + 1e-6 < amount) {
      throw new Error("The confirmed transfer did not match this purchase");
    }
    return true;
  }

  Wallet.paymentsReady = paymentsReady;
  Wallet.tier = function () { return tierFor(Wallet.balance); };
  Wallet.short = function () {
    if (!Wallet.pubkey) return "";
    return Wallet.pubkey.slice(0, 4) + "…" + Wallet.pubkey.slice(-4);
  };

  Wallet.connect = async function () {
    Wallet.error = "";
    const found = detectProvider();
    if (!found) {
      Wallet.status = "missing";
      Wallet.error = "Open this game in Phantom, Solflare or Backpack";
      return false;
    }
    if (!web3()) {
      Wallet.error = "Wallet tools failed to load";
      return false;
    }
    Wallet.status = "connecting";
    try {
      const res = await found.provider.connect();
      const key = (res && res.publicKey) || found.provider.publicKey;
      Wallet.provider = found.provider;
      Wallet.providerName = found.name;
      Wallet.pubkey = key.toString();
      Wallet.balance = await readBalance(Wallet.pubkey);
      Wallet.status = "connected";
      return true;
    } catch (err) {
      Wallet.status = "idle";
      Wallet.error = "Wallet connection was cancelled";
      return false;
    }
  };

  Wallet.refresh = async function () {
    if (!Wallet.pubkey) return 0;
    Wallet.balance = await readBalance(Wallet.pubkey);
    return Wallet.balance;
  };

  Wallet.disconnect = async function () {
    try {
      if (Wallet.provider && Wallet.provider.disconnect) await Wallet.provider.disconnect();
    } catch (err) {}
    Wallet.provider = null;
    Wallet.providerName = "";
    Wallet.pubkey = "";
    Wallet.balance = 0;
    Wallet.status = "idle";
  };

  Wallet.pay = async function (amount) {
    if (!paymentsReady()) throw new Error("Payments are not available yet");
    if (!Wallet.provider || !Wallet.pubkey) throw new Error("Connect a wallet first");
    if (!(amount > 0)) throw new Error("Choose an amount");
    const sol = web3();
    const owner = new sol.PublicKey(Wallet.pubkey);
    const mint = new sol.PublicKey(cfg.NEET_MINT);
    const tip = new sol.PublicKey(cfg.TIP_WALLET);
    const source = await ata(owner, mint);
    const dest = await ata(tip, mint);
    if (!(await accountExists(source))) throw new Error("This wallet has no $NEET token account");
    const tx = new sol.Transaction();
    if (!(await accountExists(dest))) tx.add(createAtaIx(owner, tip, mint, dest));
    tx.add(transferIx(source, dest, owner, rawAmount(amount)));
    tx.feePayer = owner;
    const latest = await rpc("getLatestBlockhash", [{ commitment: "confirmed" }]);
    tx.recentBlockhash = latest.value.blockhash;
    let sig = "";
    if (Wallet.provider.signAndSendTransaction) {
      const sent = await Wallet.provider.signAndSendTransaction(tx);
      sig = sent.signature || sent;
    } else if (Wallet.provider.signTransaction) {
      const signed = await Wallet.provider.signTransaction(tx);
      const raw = signed.serialize();
      sig = await rpc("sendTransaction", [btoa(String.fromCharCode.apply(null, raw)), { encoding: "base64" }]);
    } else {
      throw new Error("This wallet cannot send the transfer");
    }
    await verifyTransfer(sig, Wallet.pubkey, amount);
    await Wallet.refresh();
    return sig;
  };

  Wallet.isPubkey = isPubkey;
  global.NeetWallet = Wallet;
})(window);
