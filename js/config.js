/* Wallet and token settings for the optional $NEET features. */
(function (global) {
  // Verified on 30 Dec 2026 against the official site https://neet.me/resources
  // and https://neet.me/buy, which publish this mint as the canonical contract.
  // The same mint is listed on DexScreener as NotInEmploymentEducationTraining
  // (neet) with website neetcoin.xyz and X account @neet_sol, and on Solscan as
  // token Ce2gx9KGXJ6C9Mp5b5x1sn9Mg87JwEbrQby4Zqo3pump. Solana mainnet RPC
  // confirmed it is an initialised SPL mint with 6 decimals.
  const NEET_MINT = "Ce2gx9KGXJ6C9Mp5b5x1sn9Mg87JwEbrQby4Zqo3pump";

  // Dev wallet supplied by the owner for tips and cosmetic payments.
  // Checked as a valid base58 Solana public address, 32 bytes.
  const TIP_WALLET = "8ax2v23nfGXV4X6KF6fAWHCHkkVG57AQGd725DCgMJqs";

  const NEET_DECIMALS = 6;
  const RPC_URL = "https://api.mainnet-beta.solana.com";

  global.NeetConfig = {
    NEET_MINT,
    TIP_WALLET,
    NEET_DECIMALS,
    RPC_URL,
    HOLDER_TIERS: [
      { id: "legend", min: 1000000, label: "Legend holder" },
      { id: "deep", min: 100000, label: "Deep holder" },
      { id: "holder", min: 0.000001, label: "Verified NEET Holder" },
    ],
  };
})(window);
