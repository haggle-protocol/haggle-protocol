import { Router, Request, Response } from "express";
import { ethers, Contract } from "ethers";
import { CHAINS, isEVM, getChainConfig } from "../helpers/chains";
import { HAGGLE_ABI, ERC20_ABI, getEVMContract, getEVMSigner, formatEVMNegotiation } from "../helpers/evm";
import {
  getSolanaConnection,
  getSolanaKeypair,
  getSolanaSDK,
  getSolanaReadOnlySDK,
  formatSolanaNegotiation,
  findConfigPda,
  findNegotiationPda,
  findVaultPda,
  createServiceHash,
  createMetadata,
  BN,
  PublicKey,
  SystemProgram,
  TOKEN_PROGRAM_ID,
  getAssociatedTokenAddress,
} from "../helpers/solana";

const router = Router();

function requireChain(req: Request, res: Response): string | null {
  const chain = (req.query.chain as string) || (req.body?.chain as string);
  if (!chain || !CHAINS[chain]) {
    res.status(400).json({ error: `Invalid or missing chain. Available: ${Object.keys(CHAINS).join(", ")}` });
    return null;
  }
  return chain;
}

// GET /api/v1/chains
router.get("/chains", (_req: Request, res: Response) => {
  res.json(CHAINS);
});

// GET /api/v1/config?chain=xxx
router.get("/config", async (req: Request, res: Response) => {
  const chain = requireChain(req, res);
  if (!chain) return;

  try {
    if (isEVM(chain)) {
      const contract = getEVMContract(chain);
      const raw = await contract.config();
      res.json({
        chain: CHAINS[chain].name,
        chainType: "evm",
        treasury: raw[0],
        defaultProtocolFeeBps: Number(raw[1]),
        minEscrow: raw[2].toString(),
        totalNegotiations: raw[3].toString(),
        totalSettledVolume: raw[4].toString(),
        totalFeesCollected: raw[5].toString(),
        isPaused: raw[6],
      });
    } else {
      const connection = getSolanaConnection(chain);
      const { program } = getSolanaReadOnlySDK(connection);
      const [configPda] = findConfigPda();
      const config = await (program.account as any).protocolConfig.fetch(configPda) as any;
      res.json({
        chain: CHAINS[chain].name,
        chainType: "solana",
        authority: config.authority.toBase58(),
        treasury: config.treasury.toBase58(),
        defaultDecayRateBps: config.defaultDecayRateBps,
        defaultResponseWindow: config.defaultResponseWindow.toString(),
        defaultProtocolFeeBps: config.defaultProtocolFeeBps,
        defaultMaxRounds: config.defaultMaxRounds,
        totalNegotiations: config.totalNegotiations.toString(),
        totalSettledVolume: config.totalSettledVolume.toString(),
        totalFeesCollected: config.totalFeesCollected.toString(),
        isPaused: config.isPaused,
      });
    }
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/v1/negotiations/:id?chain=xxx
router.get("/negotiations/:id", async (req: Request, res: Response) => {
  const chain = requireChain(req, res);
  if (!chain) return;

  try {
    const id = req.params.id;
    const chainInfo = CHAINS[chain];

    if (isEVM(chain)) {
      const contract = getEVMContract(chain);
      const raw = await contract.getNegotiation(id);
      res.json({
        negotiationId: id,
        chain: chainInfo.name,
        chainType: "evm",
        ...formatEVMNegotiation(raw),
      });
    } else {
      const connection = getSolanaConnection(chain);
      const { program } = getSolanaReadOnlySDK(connection);
      const pda = new PublicKey(id);
      const account = await (program.account as any).negotiationState.fetch(pda);
      res.json({
        negotiationId: id,
        chain: chainInfo.name,
        chainType: "solana",
        ...formatSolanaNegotiation(account as any, id),
      });
    }
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/v1/negotiations
router.post("/negotiations", async (req: Request, res: Response) => {
  const chain = requireChain(req, res);
  if (!chain) return;

  try {
    const { seller, escrow_amount, token_address, service_hash, max_rounds = 10, decay_rate_bps = 200, response_window = 300, global_deadline_seconds = 1800, session_id } = req.body;

    if (!seller || !escrow_amount || !token_address) {
      res.status(400).json({ error: "Missing required fields: seller, escrow_amount, token_address" });
      return;
    }

    if (isEVM(chain)) {
      const pk = process.env.HAGGLE_PRIVATE_KEY;
      if (!pk) { res.status(500).json({ error: "HAGGLE_PRIVATE_KEY not set" }); return; }

      const signer = getEVMSigner(pk, chain);
      const contractAddr = CHAINS[chain].contractAddress;

      const token = new Contract(token_address, ERC20_ABI, signer);
      const allowance = await token.allowance(await signer.getAddress(), contractAddr);
      const escrow = BigInt(escrow_amount);
      if (allowance < escrow) {
        const appTx = await token.approve(contractAddr, escrow);
        await appTx.wait();
      }

      const contract = new Contract(contractAddr, HAGGLE_ABI, signer);
      const svcHash = service_hash || ethers.keccak256(ethers.toUtf8Bytes(`haggle-${Date.now()}`));

      const tx = await contract.createNegotiation({
        seller, escrowAmount: escrow, tokenAddress: token_address, serviceHash: svcHash,
        maxRounds: max_rounds, decayRateBps: decay_rate_bps, responseWindow: response_window,
        globalDeadlineSeconds: global_deadline_seconds, minOfferBps: 1000, metadata: "0x",
      });

      const receipt = await tx.wait();
      const iface = new ethers.Interface(HAGGLE_ABI);
      let negotiationId = "";
      for (const log of receipt.logs) {
        try {
          const parsed = iface.parseLog({ topics: [...log.topics], data: log.data });
          if (parsed?.name === "NegotiationCreated") { negotiationId = parsed.args.negotiationId; break; }
        } catch {}
      }

      res.status(201).json({ success: true, negotiationId, txHash: receipt.hash, chain, chainType: "evm" });
    } else {
      const kpJson = process.env.HAGGLE_SOLANA_KEYPAIR;
      if (!kpJson) { res.status(500).json({ error: "HAGGLE_SOLANA_KEYPAIR not set" }); return; }

      const keypair = getSolanaKeypair(kpJson);
      const connection = getSolanaConnection(chain);
      const { program } = getSolanaSDK(connection, keypair);

      const sellerPk = new PublicKey(seller);
      const tokenMint = new PublicKey(token_address);
      const buyer = keypair.publicKey;
      const sid = new BN(session_id || Date.now().toString());
      const [negotiationPda] = findNegotiationPda(buyer, sellerPk, sid);
      const [vaultPda] = findVaultPda(negotiationPda);
      const [configPda] = findConfigPda();
      const buyerATA = await getAssociatedTokenAddress(tokenMint, buyer);
      const svcHash = service_hash ? createServiceHash(service_hash) : createServiceHash(`haggle-${Date.now()}`);

      const tx = await program.methods
        .createNegotiation(sid, {
          escrowAmount: new BN(escrow_amount), serviceHash: svcHash, maxRounds: max_rounds,
          decayRateBps: decay_rate_bps, responseWindow: new BN(response_window),
          globalDeadlineOffset: new BN(global_deadline_seconds), minOfferBps: 1000,
          protocolFeeBps: 250, zopaEnabled: false,
        })
        .accountsStrict({
          buyer, seller: sellerPk, negotiation: negotiationPda, escrowVault: vaultPda,
          buyerTokenAccount: buyerATA, tokenMint, config: configPda,
          tokenProgram: TOKEN_PROGRAM_ID, systemProgram: SystemProgram.programId,
        })
        .rpc();

      res.status(201).json({ success: true, negotiationPda: negotiationPda.toBase58(), sessionId: sid.toString(), txSignature: tx, chain, chainType: "solana" });
    }
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/v1/negotiations/:id/offer
router.post("/negotiations/:id/offer", async (req: Request, res: Response) => {
  const chain = requireChain(req, res);
  if (!chain) return;

  try {
    const { amount } = req.body;
    if (!amount) { res.status(400).json({ error: "Missing required field: amount" }); return; }

    if (isEVM(chain)) {
      const pk = process.env.HAGGLE_PRIVATE_KEY;
      if (!pk) { res.status(500).json({ error: "HAGGLE_PRIVATE_KEY not set" }); return; }
      const signer = getEVMSigner(pk, chain);
      const contract = new Contract(CHAINS[chain].contractAddress, HAGGLE_ABI, signer);
      const tx = await contract.submitOffer(req.params.id, BigInt(amount), "0x");
      const receipt = await tx.wait();
      res.json({ success: true, txHash: receipt.hash, offerAmount: amount });
    } else {
      const kpJson = process.env.HAGGLE_SOLANA_KEYPAIR;
      if (!kpJson) { res.status(500).json({ error: "HAGGLE_SOLANA_KEYPAIR not set" }); return; }
      const keypair = getSolanaKeypair(kpJson);
      const connection = getSolanaConnection(chain);
      const { program } = getSolanaSDK(connection, keypair);
      const pda = new PublicKey(req.params.id);
      const tx = await program.methods
        .submitOffer(new BN(amount), createMetadata(""))
        .accountsStrict({ offerer: keypair.publicKey, negotiation: pda })
        .rpc();
      res.json({ success: true, txSignature: tx, offerAmount: amount });
    }
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/v1/negotiations/:id/accept
router.post("/negotiations/:id/accept", async (req: Request, res: Response) => {
  const chain = requireChain(req, res);
  if (!chain) return;

  try {
    if (isEVM(chain)) {
      const pk = process.env.HAGGLE_PRIVATE_KEY;
      if (!pk) { res.status(500).json({ error: "HAGGLE_PRIVATE_KEY not set" }); return; }
      const signer = getEVMSigner(pk, chain);
      const contract = new Contract(CHAINS[chain].contractAddress, HAGGLE_ABI, signer);
      const tx = await contract.acceptOffer(req.params.id);
      const receipt = await tx.wait();
      res.json({ success: true, txHash: receipt.hash, action: "offer_accepted" });
    } else {
      const kpJson = process.env.HAGGLE_SOLANA_KEYPAIR;
      if (!kpJson) { res.status(500).json({ error: "HAGGLE_SOLANA_KEYPAIR not set" }); return; }
      const keypair = getSolanaKeypair(kpJson);
      const connection = getSolanaConnection(chain);
      const { program } = getSolanaSDK(connection, keypair);
      const pda = new PublicKey(req.params.id);

      const account = await (program.account as any).negotiationState.fetch(pda) as any;
      const sellerATA = await getAssociatedTokenAddress(account.tokenMint, account.seller);
      const buyerATA = await getAssociatedTokenAddress(account.tokenMint, account.buyer);
      const [configPda] = findConfigPda();
      const configAccount = await (program.account as any).protocolConfig.fetch(configPda) as any;
      const treasuryATA = await getAssociatedTokenAddress(account.tokenMint, configAccount.treasury);
      const [vaultPda] = findVaultPda(pda);

      const tx = await program.methods.acceptOffer()
        .accountsStrict({
          acceptor: keypair.publicKey, negotiation: pda, escrowVault: vaultPda,
          sellerTokenAccount: sellerATA, treasuryTokenAccount: treasuryATA,
          buyerTokenAccount: buyerATA, config: configPda, tokenProgram: TOKEN_PROGRAM_ID,
        }).rpc();
      res.json({ success: true, txSignature: tx, action: "offer_accepted" });
    }
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/v1/negotiations/:id/reject
router.post("/negotiations/:id/reject", async (req: Request, res: Response) => {
  const chain = requireChain(req, res);
  if (!chain) return;

  try {
    if (isEVM(chain)) {
      const pk = process.env.HAGGLE_PRIVATE_KEY;
      if (!pk) { res.status(500).json({ error: "HAGGLE_PRIVATE_KEY not set" }); return; }
      const signer = getEVMSigner(pk, chain);
      const contract = new Contract(CHAINS[chain].contractAddress, HAGGLE_ABI, signer);
      const tx = await contract.rejectNegotiation(req.params.id);
      const receipt = await tx.wait();
      res.json({ success: true, txHash: receipt.hash, action: "negotiation_rejected" });
    } else {
      const kpJson = process.env.HAGGLE_SOLANA_KEYPAIR;
      if (!kpJson) { res.status(500).json({ error: "HAGGLE_SOLANA_KEYPAIR not set" }); return; }
      const keypair = getSolanaKeypair(kpJson);
      const connection = getSolanaConnection(chain);
      const { program } = getSolanaSDK(connection, keypair);
      const pda = new PublicKey(req.params.id);

      const account = await (program.account as any).negotiationState.fetch(pda) as any;
      const buyerATA = await getAssociatedTokenAddress(account.tokenMint, account.buyer);
      const [vaultPda] = findVaultPda(pda);

      const tx = await program.methods.rejectNegotiation()
        .accountsStrict({
          rejector: keypair.publicKey, negotiation: pda, escrowVault: vaultPda,
          buyerTokenAccount: buyerATA, tokenProgram: TOKEN_PROGRAM_ID,
        }).rpc();
      res.json({ success: true, txSignature: tx, action: "negotiation_rejected" });
    }
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/v1/negotiations/:id/expire
router.post("/negotiations/:id/expire", async (req: Request, res: Response) => {
  const chain = requireChain(req, res);
  if (!chain) return;

  try {
    if (isEVM(chain)) {
      const pk = process.env.HAGGLE_PRIVATE_KEY;
      if (!pk) { res.status(500).json({ error: "HAGGLE_PRIVATE_KEY not set" }); return; }
      const signer = getEVMSigner(pk, chain);
      const contract = new Contract(CHAINS[chain].contractAddress, HAGGLE_ABI, signer);
      const tx = await contract.expireNegotiation(req.params.id);
      const receipt = await tx.wait();
      res.json({ success: true, txHash: receipt.hash, action: "negotiation_expired" });
    } else {
      const kpJson = process.env.HAGGLE_SOLANA_KEYPAIR;
      if (!kpJson) { res.status(500).json({ error: "HAGGLE_SOLANA_KEYPAIR not set" }); return; }
      const keypair = getSolanaKeypair(kpJson);
      const connection = getSolanaConnection(chain);
      const { program } = getSolanaSDK(connection, keypair);
      const pda = new PublicKey(req.params.id);

      const account = await (program.account as any).negotiationState.fetch(pda) as any;
      const buyerATA = await getAssociatedTokenAddress(account.tokenMint, account.buyer);
      const [vaultPda] = findVaultPda(pda);

      const tx = await program.methods.expireNegotiation()
        .accountsStrict({
          cranker: keypair.publicKey, negotiation: pda, escrowVault: vaultPda,
          buyerTokenAccount: buyerATA, tokenProgram: TOKEN_PROGRAM_ID,
        }).rpc();
      res.json({ success: true, txSignature: tx, action: "negotiation_expired" });
    }
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/v1/negotiations/:id/accept-invitation
router.post("/negotiations/:id/accept-invitation", async (req: Request, res: Response) => {
  const chain = requireChain(req, res);
  if (!chain) return;

  try {
    if (isEVM(chain)) {
      const pk = process.env.HAGGLE_PRIVATE_KEY;
      if (!pk) { res.status(500).json({ error: "HAGGLE_PRIVATE_KEY not set" }); return; }
      const signer = getEVMSigner(pk, chain);
      const contract = new Contract(CHAINS[chain].contractAddress, HAGGLE_ABI, signer);
      const tx = await contract.acceptInvitation(req.params.id);
      const receipt = await tx.wait();
      res.json({ success: true, txHash: receipt.hash, action: "invitation_accepted" });
    } else {
      const kpJson = process.env.HAGGLE_SOLANA_KEYPAIR;
      if (!kpJson) { res.status(500).json({ error: "HAGGLE_SOLANA_KEYPAIR not set" }); return; }
      const keypair = getSolanaKeypair(kpJson);
      const connection = getSolanaConnection(chain);
      const { program } = getSolanaSDK(connection, keypair);
      const pda = new PublicKey(req.params.id);

      const tx = await program.methods.acceptInvitation()
        .accountsStrict({ seller: keypair.publicKey, negotiation: pda })
        .rpc();
      res.json({ success: true, txSignature: tx, action: "invitation_accepted" });
    }
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
