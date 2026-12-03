/**
 * The wallet, with every method retried while the wallet is busy. Only the one call is
 * retried, never the task around it: a binding checks for the wallet before doing anything,
 * so a busy call changed nothing, while re-running a whole task could repeat a step that
 * already happened (a second `sendBegin`). A call that is not refused returns as it would
 * unwrapped, synchronously for a synchronous method; a refused one returns a promise, which
 * is why every call site awaits.
 *
 * @param {Object} wallet - The rgb-lib wallet.
 * @returns {Object} The same wallet behind the retry.
 */
export function retryWhenBusy(wallet: any): any;
/**
 * The wallet as rgb-lib sees it, plus everything a browser needs around it: one command at
 * a time, the snapshot key the network demands, and the reads that go to the indexer rather
 * than to the engine.
 *
 * The accounts are thin wrappers over this. It is not exported from the package: consumers
 * hold an account, not an engine.
 */
export default class Engine {
    /**
     * @param {Object} bindings - The rgb-lib WebAssembly bindings module.
     * @param {Object} config - The resolved wallet configuration.
     */
    constructor(bindings: any, config: any);
    /** @private */
    private _bindings;
    /** @private */
    private _config;
    /** @private Commands one at a time: this module's own queue, or the host's (`config.queue`). */
    private _queue;
    /** @private */
    private _wallet;
    /** @private */
    private _online;
    /** @private */
    private _onlineError;
    /** @private */
    private _evmOnlineError;
    /** @private */
    private _consignmentVersion;
    /** @private */
    private _persisted;
    /** @private */
    private _transferArgument;
    /** @private */
    private _chainReads;
    /** @private The signer for the identity address, when the bitcoin is on another chain. */
    private _identity;
    /** @private The network's address prefix, when the identity key is a Mainnet one. */
    private _identityHrp;
    /**
     * @private When the identity key is the wallet's own: a second wallet on that key that only
     * signs messages. It never goes online, so a signature never waits for a sync to end.
     * Opened with the wallet and not waited for; null when it could not be used.
     */
    private _messageSigner;
    /** @private The message signer's opening, while it is under way or once it is done. */
    private _messageSignerOpening;
    /** @private Calls on the identity wallet or the message signer, one at a time: each is one instance. */
    private _signing;
    /**
     * @private Counts the transactions this engine has signed. A send prepared and not yet
     * signed holds nothing: one signed in between may have spent its inputs.
     */
    private _spends;
    /**
     * @private This engine, among every engine ever opened on the wallet. A send prepared by
     * one that has since closed is refused: the count above starts again at 0 in each.
     */
    private _id;
    /** @private The sends this engine prepared and has not signed anything since: PSBT → what it sends. */
    private _prepared;
    /** @private Lets go of the snapshot lock. */
    private _release;
    /** @returns {boolean} Whether the wallet is open. */
    get isOpen(): boolean;
    /** @returns {Object} The rgb-lib wallet. */
    get wallet(): any;
    /** @returns {string} The derivation path this account reports. */
    get path(): string;
    /** @returns {string} The Bitcoin network. */
    get network(): string;
    /** @returns {boolean} Whether the indexer was reachable when the wallet opened. */
    get online(): boolean;
    /**
     * The indexer handle as rgb-lib wants it, or null when the wallet opened offline.
     *
     * @returns {Object | null} The handle.
     */
    get onlineHandle(): any | null;
    /** @returns {string | null} Why going online failed, when it did. */
    get onlineError(): string | null;
    /**
     * Whether the browser granted persistent storage. Without it the snapshot — and with it
     * the consignments that are the assets — can be evicted under storage pressure, and the
     * recovery phrase alone cannot bring them back.
     *
     * @returns {boolean} True when storage is persistent.
     */
    get persisted(): boolean;
    /**
     * Runs one engine command, alone.
     *
     * @template T
     * @param {() => Promise<T> | T} task - The command.
     * @returns {Promise<T>} What it returned.
     */
    run<T>(task: () => Promise<T> | T): Promise<T>;
    /**
     * Converts BigInt to string, so a result can cross a structured-clone boundary such as a
     * worker or an extension message channel.
     *
     * @param {unknown} value - The value.
     * @returns {unknown} The converted value.
     */
    plain(value: unknown): unknown;
    /**
     * Opens the wallet: initialises the WebAssembly module, restores the keys, builds the
     * rgb-lib wallet on its IndexedDB snapshot and tries to reach the indexer.
     *
     * Going online is allowed to fail. Balances, the asset list and a backup all work from the
     * snapshot, and a wallet that refuses to open because someone else's server is down is
     * worse than one that opens read-only.
     *
     * @param {string} mnemonic - The BIP-39 recovery phrase.
     * @returns {Promise<void>} When the wallet is open.
     */
    open(mnemonic: string): Promise<void>;
    /**
     * Holds the named lock until {@link dispose}, waiting {@link LOCK_WAIT_MS} for an instance
     * that is closing. Where the browser has no Web Locks there is nothing to hold.
     *
     * @private
     * @param {string} name - The lock.
     */
    private _lock;
    /**
     * The rest of {@link open}, once the snapshot is this instance's.
     *
     * @private
     */
    private _openWallets;
    /**
     * Opens the message signer: a wallet on the identity key with a snapshot of its own, which
     * it never writes. It is kept only when it answers the wallet's own address; a wallet whose
     * snapshot pinned another address signs with the wallet, as does one whose signer failed to
     * open. Never fails the wallet.
     *
     * @private
     * @param {Function} WasmWallet - The bindings' wallet class.
     * @param {string} data - The signer's wallet data.
     * @param {string} address - The wallet's own address.
     * @returns {Promise<Object | null>} The signer, or null when the wallet signs.
     */
    private _openMessageSigner;
    /**
     * Reaches the indexer, or tries again after a failure. Every online command needs this to
     * have succeeded once; a wallet opened with `deferOnline` calls it when it is ready to wait.
     * `esploraUrl` names another indexer than the configured one, for a consumer that falls
     * back to a second server; the one that answered is the one the wallet then uses.
     *
     * @param {string} [esploraUrl] - The indexer to reach. Defaults to the configured one.
     * @returns {Promise<boolean>} Whether the indexer answered.
     */
    /** The indexer in use: the one that answered `goOnline`, else the configured one. */
    get esploraUrl(): any;
    goOnline(esploraUrl?: any): Promise<boolean>;
    _esploraUrl: any;
    /**
     * Reads the outgoing consignment container version (`'v0'` or `'v1'`).
     *
     * @returns {Promise<'v0' | 'v1'>} The active outgoing container version.
     */
    getConsignmentVersion(): Promise<"v0" | "v1">;
    /**
     * Sets and persists the outgoing consignment container version (`'v0'` or `'v1'`).
     *
     * @param {'v0' | 'v1'} version - The outgoing container version.
     * @returns {Promise<'v0' | 'v1'>} The updated outgoing container version.
     */
    setConsignmentVersion(version: "v0" | "v1"): Promise<"v0" | "v1">;
    /**
     * The indexer handle, for the calls that need one.
     *
     * @returns {Object} The handle.
     * @throws {Error} If the indexer could not be reached.
     */
    needOnline(): any;
    /**
     * The asset list, with the precision taken from contract metadata where the list itself
     * does not carry it.
     *
     * @returns {Promise<Array<Object>>} The assets.
     */
    listAssets(): Promise<Array<any>>;
    /**
     * The transfers, newest first, with a confirmation count on the ones still waiting.
     *
     * @param {string} [assetId] - Restrict to one asset.
     * @returns {Promise<Array<Object>>} The transfers.
     */
    listTransfers(assetId?: string): Promise<Array<any>>;
    /**
     * Everything the wallet's activity is made of, read from its own records in one turn of the
     * queue and without asking the network: the assets, each asset's transfers (tagged with its
     * id), and the wallet's own Bitcoin transactions. Confirmation counts are not here; see
     * {@link confirmations}, which asks the indexer and does not hold the wallet.
     *
     * @returns {Promise<{ assets: Object, transfers: Array<Object>, transactions: Array<Object> }>} The records.
     */
    activity(): Promise<{
        assets: any;
        transfers: Array<any>;
        transactions: Array<any>;
    }>;
    /**
     * The rows given, with a confirmation count on those still waiting, read from the indexer.
     * Does not hold the wallet.
     *
     * @param {Array<Object>} rows - Transfers or transactions carrying a `txid`.
     * @returns {Promise<Array<Object>>} The same rows.
     */
    confirmations(rows: Array<any>): Promise<Array<any>>;
    /**
     * The wallet's own transactions, newest first: plain Bitcoin sends and receives, slot
     * housekeeping, and the transactions RGB sends anchored. Amounts in sats. Unconfirmed ones
     * carry a `confirmations` count; a confirmed one reports `Settled`, since one confirmation
     * is where this wallet settles.
     *
     * @returns {Promise<Array<Object>>} The transactions.
     */
    listTransactions(): Promise<Array<any>>;
    /**
     * Free allocation slots. Receiving needs at least one.
     *
     * @returns {Promise<number>} How many allocations can still be received.
     */
    freeSlots(): Promise<number>;
    /**
     * What to bid, in sat/vB, from the mempool's own queue and the indexer's estimate.
     *
     * @returns {Promise<bigint>} The rate.
     */
    feeRate(): Promise<bigint>;
    /**
     * {@link feeRate} for a command already holding the wallet: the estimate is asked directly,
     * since queueing it there would wait on the command itself.
     *
     * @private
     * @param {Object} online - The indexer handle.
     * @returns {Promise<bigint>} The rate.
     */
    private _feeRateHeld;
    /**
     * @private
     * @param {() => Promise<number> | number} estimate - The indexer's estimate.
     * @returns {Promise<bigint>} The rate to bid.
     */
    private _bid;
    /**
     * A fee rate the caller gave, checked: a whole number of sat/vB, at least 1 and no more than
     * the most this wallet bids on its network (`fee.max`). Absent (or 0), the wallet estimates.
     *
     * @private
     * @param {number | bigint | string} [feeRate] - The rate.
     * @returns {bigint | null} The rate, or null to estimate.
     */
    private _givenRate;
    /**
     * Creates the empty colored UTXOs that receiving requires.
     *
     * @param {number | bigint} [feeRate] - The fee rate; estimated when omitted.
     * @param {number} [num] - How many to create; by default as many as bring the usable empty slots up to the configured number.
     * @returns {Promise<{ created: number, slots: number }>} What was created.
     */
    createUtxos(feeRate?: number | bigint, num?: number): Promise<{
        created: number;
        slots: number;
    }>;
    /**
     * The endpoints a new invoice names, by what it has to interoperate with.
     *
     * An invoice carrying `pk` is a `1.0` one, and a sender that knows only `0.2` (a `0.11.1`
     * wallet, the default this wallet sends to) cannot pay it. So the default send format `v0`
     * gets the `0.2` endpoints alone: the engine then issues an invoice with no `pk`. `v1` and
     * every `BFA` asset get every endpoint; `BFA` exists only in `1.0`, so its invoice is the
     * `1.0` one whatever the send format says.
     *
     * @private
     * @param {Object} [options] - What the invoice is for.
     * @param {boolean} [options.bfa] - Whether the asset is a bridged (`BFA`) one.
     * @returns {string[]} The endpoints to offer the engine.
     */
    private _receiveUrls;
    /**
     * Creates an invoice to receive an asset into a blinded UTXO.
     *
     * A proxy is required: the invoice has to name where the sender delivers the consignment,
     * and without one the sender has nowhere to put it.
     *
     * @param {Object} [options] - The invoice.
     * @param {string} [options.assetId] - Restrict to one asset; any asset when omitted.
     * @param {number} [options.minutes] - How long the invoice stays valid: a whole number of minutes from 1 to 525,600 (a year).
     * @param {bigint | number | string} [options.amount] - A fixed amount in base units; any amount when omitted.
     * @param {number} [options.minConfirmations] - Confirmations the transfer must reach: a whole number from 0 to 255, never fewer than the configured value.
     * @param {boolean} [options.bfa] - Whether the asset is a bridged (`BFA`) one; such an invoice is `1.0`.
     * @returns {Promise<Object>} The invoice.
     */
    blindReceive({ assetId, minutes, amount, minConfirmations, bfa }?: {
        assetId?: string;
        minutes?: number;
        amount?: bigint | number | string;
        minConfirmations?: number;
        bfa?: boolean;
    }): Promise<any>;
    /**
     * Creates an address to receive an asset through a witness transaction, which needs no
     * free allocation slot: the sender creates the output that carries the asset.
     *
     * The sender pays for that output, so a witness receive costs the sender more than a blind
     * one. It is what a wallet with no slots can still do.
     *
     * @param {Object} [options] - The invoice.
     * @param {string} [options.assetId] - Restrict to one asset; any asset when omitted.
     * @param {number} [options.minutes] - How long the invoice stays valid: a whole number of minutes from 1 to 525,600 (a year).
     * @param {bigint | number | string} [options.amount] - A fixed amount in base units; any amount when omitted.
     * @param {number} [options.minConfirmations] - Confirmations the transfer must reach: a whole number from 0 to 255, never fewer than the configured value.
     * @param {boolean} [options.bfa] - Whether the asset is a bridged (`BFA`) one; such an invoice is `1.0`.
     * @returns {Promise<Object>} The invoice.
     */
    witnessReceive({ assetId, minutes, amount, minConfirmations, bfa }?: {
        assetId?: string;
        minutes?: number;
        amount?: bigint | number | string;
        minConfirmations?: number;
        bfa?: boolean;
    }): Promise<any>;
    /**
     * Whether a 0.2 proxy already holds a consignment for this recipient id, which makes the id
     * unusable: 0.2 keeps one per recipient id and refuses to replace it, whereas 1.0 endpoints
     * (`/v1/`) index operations by a fresh per-invoice `pk` and do not serve `recipient_id` lookups.
     *
     * @private
     * @param {string} recipientId - The recipient id.
     * @returns {Promise<boolean>} True when the id is taken.
     */
    private _proxyHolds;
    /**
     * The proxies an invoice names, in the order a sender tries them: the configured one, then the
     * fallbacks, without repeats and no more than rgb-lib accepts.
     *
     * @private
     * @returns {string[]} The endpoints.
     */
    private _proxyUrls;
    /**
     * Whether one proxy holds a consignment for this recipient id.
     *
     * @private
     * @param {string} proxyUrl - The proxy.
     * @param {string} recipientId - The recipient id.
     * @returns {Promise<boolean>} True when the id is taken there.
     */
    private _proxyHoldsAt;
    /**
     * Issues a new asset. The whole supply is allocated to this wallet, spread over the
     * amounts given, and each amount takes an allocation slot.
     *
     * @param {Object} options - The asset.
     * @param {string} options.ticker - The ticker.
     * @param {string} options.name - The name.
     * @param {number} options.precision - Decimal places.
     * @param {Array<number | bigint | string>} options.amounts - The issued amounts, one per allocation.
     * @param {'Nia' | 'Ifa'} [options.schema] - `Nia` is fixed supply, `Ifa` can be inflated later. Defaults to `Nia`.
     * @param {Array<number | bigint | string>} [options.inflationAmounts] - Inflation allowances, for `Ifa` only.
     * @param {string} [options.rejectListUrl] - Reject list, for `Ifa` only.
     * @returns {Promise<Object>} The issued asset.
     */
    issueAsset(options: {
        ticker: string;
        name: string;
        precision: number;
        amounts: Array<number | bigint | string>;
        schema?: "Nia" | "Ifa";
        inflationAmounts?: Array<number | bigint | string>;
        rejectListUrl?: string;
    }): Promise<any>;
    /**
     * Signs a message with the wallet's own address, as a BIP-322 simple signature.
     *
     * rgb-lib exposes no message signing, so the message is wrapped in the pair of virtual
     * transactions BIP-322 defines and the wallet signs that PSBT. The signature is the
     * resulting witness stack.
     *
     * A wallet with a signer of its own ({@link hasMessageSigner}) signs on it, outside the
     * queue: a signature does not wait for a sync or a send. Otherwise the wallet signs, in the
     * queue like any other use of it.
     *
     * @param {string} message - The message, signed verbatim.
     * @returns {Promise<{ address: string, signature: string }>} The address and the signature.
     */
    signMessage(message: string): Promise<{
        address: string;
        signature: string;
    }>;
    /**
     * Whether messages are signed on a wallet of their own, which no other command uses. Then
     * {@link signMessage} does not wait for the queue, and a host that runs the commands one at
     * a time (`queue`) need not hold the wallet for it either. Waits for the signer to open.
     *
     * @returns {Promise<boolean>} Whether {@link signMessage} signs apart from the wallet.
     */
    hasMessageSigner(): Promise<boolean>;
    /**
     * The identity address, m/86'/coin'/0'/0/0: what {@link signMessage} signs as. It is the
     * wallet's own Bitcoin address unless the bitcoin is kept on another chain.
     *
     * @returns {Promise<string>} The address.
     */
    identityAddress(): Promise<string>;
    /** @private The wallet that signs messages and nothing else, once open; null when the wallet signs them itself. */
    private _ownSigner;
    /** @private The address `signer` signs as, written for the wallet's network. */
    private _signerAddress;
    /**
     * Brings the wallet's view of the chain up to date, without touching RGB state.
     *
     * This is the cheap half of {@link refresh}: balances and UTXOs become current, but nothing
     * fetches or validates a consignment. Reading a balance without it shows the last figures
     * the wallet happened to see.
     *
     * @returns {Promise<void>} When the wallet is in step with the chain.
     */
    sync(): Promise<void>;
    /**
     * Picks up consignments and advances the transfer state machine. The cost grows with the
     * transfer history, because every consignment is validated on the device.
     *
     * @param {string} [assetId] - Restrict to one asset.
     * @returns {Promise<Object>} What changed.
     */
    refresh(assetId?: string): Promise<any>;
    /**
     * Fails the expired invoices and deletes the ones that never received anything, which
     * releases the allocation slots they were holding.
     *
     * The sweep only reaches transfers that are waiting for the counterparty and have expired.
     * A dangling invoice holds its slot until then.
     *
     * @returns {Promise<Object>} What was released.
     */
    cleanup(): Promise<any>;
    /**
     * An encrypted backup of the whole wallet. The recovery phrase alone cannot restore RGB
     * assets: the consignments are held only here.
     *
     * @param {string} password - The password to encrypt with.
     * @returns {Promise<Uint8Array>} The backup.
     */
    backup(password: string): Promise<Uint8Array>;
    /**
     * Restores a backup over this wallet.
     *
     * @param {Uint8Array} bytes - The backup.
     * @param {string} password - The password it was encrypted with.
     * @returns {Promise<void>} When the backup is restored.
     */
    restoreBackup(bytes: Uint8Array, password: string): Promise<void>;
    /**
     * Sends an asset to an invoice.
     *
     * Note: this does not put anything on the chain. RGB posts the consignment to the proxy and
     * waits: the recipient fetches it, validates it and acknowledges, and only then does the
     * sender broadcast. Broadcasting earlier would risk an asset the recipient could not
     * validate. The returned `hash` is therefore the id of a transaction that is not yet on
     * the network, and {@link refresh} is what eventually puts it there. See
     * {@link pendingHandovers}.
     *
     * The invoice's own transport endpoints take precedence over the configured one: the
     * consignment has to land where the recipient looks for it.
     *
     * @param {Object} options - The send.
     * @param {string} options.invoice - The RGB invoice.
     * @param {string} [options.assetId] - The asset; taken from the invoice when omitted.
     * @param {bigint | number | string} [options.amount] - The amount, in the asset's own precision. Not used for a non-fungible asset.
     * @param {number | bigint} [options.feeRate] - The fee rate; estimated when omitted.
     * @param {boolean} [options.nonFungible] - The asset is a unique token (UDA): the whole of it moves, and rgb-lib takes the assignment as non-fungible rather than an amount.
     * @returns {Promise<Object>} The transfer rgb-lib recorded.
     */
    sendAsset(options: {
        invoice: string;
        assetId?: string;
        amount?: bigint | number | string;
        feeRate?: number | bigint;
        nonFungible?: boolean;
    }): Promise<any>;
    /**
     * {@link sendAsset}, with the fee rate it paid.
     *
     * @private
     * @returns {Promise<{ transfer: Object, rate: bigint }>} The transfer and the rate.
     */
    private _sendAsset;
    /**
     * The first half of {@link sendAsset}: the unsigned transaction, for the user to check before
     * anything is signed. Nothing is recorded and nothing is held; {@link finishSendAsset} signs it.
     * A prepared send left unfinished costs nothing.
     *
     * @param {Object} options - As for {@link sendAsset}.
     * @returns {Promise<{ psbt: string, inputs: Array<{ txid: string, vout: number }>, assetId: string, recipientId: string, amount: string, feeRate: bigint, spends: number, engine: string }>} The prepared send: the PSBT, the outputs it spends, what it sends where, and which engine made it at which spend count.
     */
    prepareSendAsset(options: any): Promise<{
        psbt: string;
        inputs: Array<{
            txid: string;
            vout: number;
        }>;
        assetId: string;
        recipientId: string;
        amount: string;
        feeRate: bigint;
        spends: number;
        engine: string;
    }>;
    /**
     * The second half of {@link sendAsset}: signs a send {@link prepareSendAsset} made, and posts
     * its consignment. Refused when the send was prepared by another engine (one closed since,
     * or another instance), when the PSBT or what it sends is not what this engine prepared,
     * when the wallet signed anything since, when the invoice has been paid since, or when an
     * output it spends is no longer the wallet's: rgb-lib would sign it all the same, two
     * transactions would spend one output, and the recipient would wait for a transfer that
     * never confirms. Prepare it again then.
     *
     * @param {Object} prepared - What {@link prepareSendAsset} returned.
     * @param {Object} [options] - The send.
     * @param {number} [options.notAfter] - The last moment (ms since the epoch) the send may start; past it nothing is sent and the call throws.
     * @returns {Promise<Object>} The transfer rgb-lib recorded, as {@link sendAsset} returns it.
     */
    finishSendAsset(prepared: any, { notAfter }?: {
        notAfter?: number;
    }): Promise<any>;
    /**
     * An asset send's request, read and checked: the invoice, the asset, the amount, the endpoints
     * and a fee rate the caller gave (null to estimate, inside the queue). Nothing is asked of the
     * wallet but its network.
     *
     * @private
     */
    private _sendRequest;
    /**
     * Refuses a send to a recipient this wallet has already sent to, in a send that has not
     * failed. An invoice takes one consignment: a second send to it is never accepted, and waits
     * until it expires. Once the earlier send has failed, the invoice can be paid again. Read
     * from the wallet's own records. Runs inside the queue.
     *
     * @private
     * @param {string} recipientId - The recipient id from the invoice.
     */
    private _refusePaidInvoice;
    /**
     * The unsigned transaction of an asset send. Runs inside the queue.
     *
     * @private
     */
    private _sendBegin;
    /**
     * Signs an asset send's transaction and posts its consignment. Runs inside the queue.
     *
     * @private
     */
    private _sendEnd;
    /**
     * Notes a signature. Every send prepared before it is now stale: the transaction just signed
     * may spend its inputs.
     *
     * @private
     */
    private _signed;
    /**
     * The transfers this wallet has sent that are still waiting on their recipient.
     *
     * A transfer is not on the chain when `sendAsset` returns. RGB posts the consignment first
     * and the recipient validates it; only then does the sender broadcast, because a
     * transaction broadcast before the recipient could validate can leave the asset
     * unrecoverable. {@link refresh} is what notices the acknowledgement and broadcasts.
     *
     * So a wallet that sends and never refreshes again has not sent anything. Anything driving
     * this to completion — a timer, an event on opening — asks here whether it still needs to.
     *
     * @returns {Promise<Array<Object>>} The outgoing transfers still waiting.
     */
    pendingHandovers(): Promise<Array<any>>;
    /**
     * Sends plain Bitcoin. Spends the vanilla keychain only, never a UTXO carrying assets.
     *
     * @param {Object} options - The send.
     * @param {string} options.address - The destination address.
     * @param {bigint | number | string} options.amount - The amount in sats.
     * @param {number | bigint} [options.feeRate] - The fee rate; estimated when omitted.
     * @param {number} [options.notAfter] - The last moment (ms since the epoch) the send may start; past it the send is refused unsent.
     * @returns {Promise<{ txid: string, feeRate: bigint }>} The transaction id and the rate it paid.
     */
    sendBtc({ address, amount, feeRate, notAfter }: {
        address: string;
        amount: bigint | number | string;
        feeRate?: number | bigint;
        notAfter?: number;
    }): Promise<{
        txid: string;
        feeRate: bigint;
    }>;
    /** Closes the wallet and lets go of its snapshot. */
    dispose(): void;
    /**
     * rgb-lib changed what this argument is. The published WebAssembly bindings take an asset
     * id; builds from a later commit take an AssetFilter, whose variants are lowercase —
     * "any", "noAsset" or `{ id }`. Both are in circulation, and a consumer may inject either,
     * so the first call settles which one this build wants and the answer is kept.
     *
     * @private
     * @param {string} [assetId] - The asset to restrict to.
     * @returns {Array<Object>} The transfers, as rgb-lib returns them.
     */
    private _listTransfers;
    /**
     * The transfers that belong to no asset: invoices for any asset whose consignment has not
     * arrived. In both argument forms this is the listing with no asset named.
     *
     * @private
     * @returns {Array<Object>} The transfers.
     */
    private _listTransfersNoAsset;
    /**
     * The asset-id form of `listTransfers`, including the case the argument cannot express.
     *
     * Passing no asset id does not mean "every transfer": it returns only the transfers that
     * belong to no asset, which on a wallet holding assets is an empty list. Asking for
     * everything therefore means asking once per asset and adding the assetless ones.
     *
     * @private
     * @param {string} [assetId] - The asset to restrict to.
     * @returns {Array<Object>} The transfers.
     */
    private _listTransfersByAsset;
    /**
     * @private
     * @returns {Promise<boolean>} Whether storage is persistent.
     */
    private _requestPersistence;
    /**
     * @private
     * @returns {Promise<Array<[number, number]>>} The mempool histogram.
     */
    private _mempoolHistogram;
    /**
     * Adds a confirmation count to the transfers still waiting on the chain. rgb-lib's
     * transfer carries no such field, so it comes from the indexer: one tip lookup plus one
     * status lookup per pending txid, shared with every other call in the same
     * {@link CHAIN_READ_MS} window. A lookup that fails leaves the count undefined, which beats
     * failing the whole list because the indexer hiccuped.
     *
     * @private
     * @param {Array<Object>} transfers - The transfers.
     * @returns {Promise<Array<Object>>} The transfers, some with `confirmations`.
     */
    private _withConfirmations;
    /**
     * The indexer reads of the current {@link CHAIN_READ_MS} window. Each read is made at most
     * once per window and its promise shared, a failed one included: a lookup that just timed
     * out would only time out again for the next caller.
     *
     * @private
     * @returns {{ tip: function(): Promise<number>, status: function(string): Promise<Object> }} The reads.
     */
    private _chainReadsNow;
}
