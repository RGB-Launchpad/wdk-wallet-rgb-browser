// Copyright 2026 RGB Launchpad
//
// Licensed under the Apache License, Version 2.0 (the "License");
// you may not use this file except in compliance with the License.
// You may obtain a copy of the License at
//
//     http://www.apache.org/licenses/LICENSE-2.0
//
// Unless required by applicable law or agreed to in writing, software
// distributed under the License is distributed on an "AS IS" BASIS,
// WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
// See the License for the specific language governing permissions and
// limitations under the License.

'use strict'

import { UnsupportedOperationError } from '@tetherto/wdk-wallet'

import WalletAccountReadOnlyRgb from './wallet-account-read-only-rgb.js'

/**
 * An RGB account, backed by rgb-lib's WebAssembly bindings and the snapshot they keep in
 * IndexedDB.
 *
 * Two things read differently here than on an account-based chain. A recipient is an RGB
 * invoice rather than an address, because the receiver has to say which UTXO the asset lands
 * on. And a transfer is not complete when the transaction confirms: the consignment has to
 * reach the recipient through a proxy and be validated there. `listTransfers` shows that
 * state; `refresh` advances it.
 */
export default class WalletAccountRgb extends WalletAccountReadOnlyRgb {
  /**
   * @param {import('./engine.js').default} engine - The open engine.
   * @param {number} index - The account index.
   */
  constructor (engine, index) {
    super(engine)

    /** @private */
    this._engine = engine

    /** @private */
    this._index = index

    /** @private */
    this._readOnly = new WalletAccountReadOnlyRgb(engine)

    /** @private */
    this._disposed = false
  }

  /** @returns {boolean} True once {@link dispose} has been called. */
  get disposed () {
    return this._disposed
  }

  /** @returns {number} The account index. */
  get index () {
    return this._index
  }

  /** @returns {string} The derivation path. */
  get path () {
    return this._engine.path
  }

  /**
   * Not available. The recovery phrase stays inside the WebAssembly engine, which signs
   * without handing the key back out; there is nothing to return that would not be a copy
   * of the secret in JavaScript memory.
   *
   * @returns {import('@tetherto/wdk-wallet').KeyPair} Never returns.
   * @throws {UnsupportedOperationError} Always.
   */
  get keyPair () {
    throw new UnsupportedOperationError('keyPair is not exposed by the RGB engine.')
  }

  /**
   * Not available in the WDK's sense: an RGB transfer is not a transaction the caller builds
   * and this wallet signs. The PSBT is built and signed inside {@link transfer} and
   * {@link sendTransaction}, because only rgb-lib knows which colored UTXOs go into it.
   *
   * @returns {Promise<unknown>} Never returns.
   * @throws {UnsupportedOperationError} Always.
   */
  async signTransaction () {
    throw new UnsupportedOperationError(
      'signTransaction: RGB signs the PSBT it builds itself, inside transfer.'
    )
  }

  /**
   * Not available: message signing here is BIP-322 over a taproot key, and verifying it needs
   * a Schnorr check that the WebAssembly bindings do not expose. The base class would throw
   * the same error with a less specific reason.
   *
   * @returns {Promise<boolean>} Never returns.
   * @throws {UnsupportedOperationError} Always.
   */
  async verify () {
    throw new UnsupportedOperationError(
      'verify: the engine signs BIP-322 but exposes no Schnorr verification to check one.'
    )
  }

  /** @returns {Promise<string>} The wallet's Bitcoin address. */
  async getAddress () {
    return this._readOnly.getAddress()
  }

  /**
   * The identity address, m/86'/coin'/0'/0/0, that messages are signed as. The same as
   * {@link getAddress} unless the wallet keeps its bitcoin on another chain (`vanillaKeychain`).
   *
   * @returns {Promise<string>} The address.
   */
  async getIdentityAddress () {
    return this._engine.identityAddress()
  }

  /** @returns {Promise<bigint>} The spendable Bitcoin balance, in sats. */
  async getBalance () {
    return this._readOnly.getBalance()
  }

  /** @returns {Promise<Object>} The full Bitcoin balance, vanilla and colored. */
  async getBtcBalance () {
    return this._readOnly.getBtcBalance()
  }

  /**
   * @param {string} tokenAddress - The RGB asset id.
   * @returns {Promise<bigint>} The settled balance.
   */
  async getTokenBalance (tokenAddress) {
    return this._readOnly.getTokenBalance(tokenAddress)
  }

  /**
   * @param {string} assetId - The RGB asset id.
   * @returns {Promise<Object>} The balance, settled, future and spendable.
   */
  async getAssetBalance (assetId) {
    return this._readOnly.getAssetBalance(assetId)
  }

  /** @returns {Promise<Array<Object>>} The RGB assets this wallet holds. */
  async listAssets () {
    return this._readOnly.listAssets()
  }

  /**
   * @param {string} [assetId] - Restrict to one asset.
   * @returns {Promise<Array<Object>>} The transfers, newest first.
   */
  async listTransfers (assetId) {
    return this._readOnly.listTransfers(assetId)
  }

  /**
   * The wallet's activity from its own records, in one read that does not ask the network:
   * assets, each asset's transfers tagged with its id, and the Bitcoin transactions.
   *
   * @returns {Promise<{ assets: Object, transfers: Array<Object>, transactions: Array<Object> }>} The records.
   */
  async activity () {
    return this._engine.activity()
  }

  /**
   * Confirmation counts for rows still waiting, from the indexer; does not hold the wallet.
   *
   * @param {Array<Object>} rows - Transfers or transactions carrying a `txid`.
   * @returns {Promise<Array<Object>>} The same rows.
   */
  async confirmations (rows) {
    return this._engine.confirmations(rows)
  }

  /**
   * The wallet's own transactions, newest first: plain Bitcoin sends and receives included.
   *
   * @returns {Promise<Array<Object>>} The transactions.
   */
  async listTransactions () {
    return this._readOnly.listTransactions()
  }

  /**
   * @param {string} hash - The txid.
   * @returns {Promise<Object | null>} The transfer that transaction produced.
   */
  async getTransactionReceipt (hash) {
    return this._readOnly.getTransactionReceipt(hash)
  }

  /** @returns {Promise<{ fee: bigint }>} The rate a Bitcoin send would bid, in sat/vB. */
  async quoteSendTransaction () {
    return this._readOnly.quoteSendTransaction()
  }

  /** @returns {Promise<{ fee: bigint }>} The rate an asset transfer would bid, in sat/vB. */
  async quoteTransfer () {
    return this._readOnly.quoteTransfer()
  }

  /** @returns {Promise<number>} Free allocation slots. */
  async getFreeSlots () {
    return this._readOnly.getFreeSlots()
  }

  /**
   * @returns {Promise<{ network: string, online: boolean, onlineError: string | null, persisted: boolean }>} What the wallet knows about its own situation.
   */
  async getStatus () {
    return this._readOnly.getStatus()
  }

  /** @returns {Promise<boolean | null>} Whether a backup is due. */
  async isBackupNeeded () {
    return this._readOnly.isBackupNeeded()
  }

  /** @returns {Promise<'v0' | 'v1'>} The active outgoing consignment container format. */
  async getConsignmentVersion () {
    return this._readOnly.getConsignmentVersion()
  }

  /**
   * Sets and persists the outgoing consignment container format (`'v0'` or `'v1'`).
   *
   * @param {'v0' | 'v1'} version - The outgoing container format.
   * @returns {Promise<'v0' | 'v1'>} The updated outgoing container format.
   */
  async setConsignmentVersion (version) {
    return this._engine.setConsignmentVersion(version)
  }

  /**
   * Sends plain Bitcoin. Spends the vanilla keychain only, never a UTXO carrying an asset.
   *
   * @param {Object} tx - The transaction.
   * @param {string} tx.to - The destination address.
   * @param {number | bigint | string} tx.value - The amount in sats.
   * @param {number | bigint} [tx.feeRate] - The fee rate in sat/vB; estimated when omitted.
   * @param {number} [tx.notAfter] - The last moment (ms since the epoch) the send may start while other operations hold the wallet; past it nothing is sent and the call throws.
   * @returns {Promise<{ hash: string, fee: bigint }>} The transaction id and the rate it paid.
   */
  async sendTransaction (tx) {
    // The rate, when estimated, is worked out in the send's own turn, inside `notAfter`.
    const { txid, feeRate } = await this._engine.sendBtc({
      address: tx.to,
      amount: tx.value,
      feeRate: tx.feeRate,
      notAfter: tx.notAfter
    })

    return { hash: txid, fee: feeRate }
  }

  /**
   * Transfers an RGB asset.
   *
   * Note: nothing goes on the chain here. The consignment is posted for the recipient, who
   * validates it and acknowledges; the transaction is broadcast by a later {@link refresh},
   * once that acknowledgement has arrived. `hash` names a transaction that is not yet on the
   * network, and a wallet that sends and never refreshes again has not sent anything. See
   * {@link pendingHandovers}.
   *
   * `recipient` is an RGB invoice, not an address: the receiver decides which UTXO the asset
   * lands on, and the invoice is how they say so. It also names where the consignment is to
   * be delivered, and that endpoint takes precedence over the configured proxy.
   *
   * @param {Object} options - The transfer.
   * @param {string} options.token - The RGB asset id.
   * @param {string} options.recipient - The recipient's RGB invoice.
   * @param {number | bigint | string} [options.amount] - The amount, in the asset's base units. Not used for a non-fungible asset.
   * @param {number | bigint} [options.feeRate] - The fee rate in sat/vB; estimated when omitted.
   * @param {boolean} [options.nonFungible] - The asset is a unique token (UDA), sent whole.
   * @param {number} [options.notAfter] - The last moment (ms since the epoch) the send may start while other operations hold the wallet; past it nothing is sent and the call throws.
   * @returns {Promise<{ hash: string, fee: bigint, transfer: Object }>} The result.
   */
  async transfer (options) {
    const { transfer, rate } = await this._engine._sendAsset({
      invoice: options.recipient,
      assetId: options.token,
      amount: options.amount,
      feeRate: options.feeRate,
      nonFungible: !!options.nonFungible,
      notAfter: options.notAfter
    })

    return { hash: transfer.txid, fee: rate, transfer }
  }

  /**
   * The first half of {@link transfer}, for a host that shows the user what will be signed
   * before signing it: the unsigned transaction and the outputs it spends. Nothing is recorded
   * and nothing is held; {@link finishTransfer} signs it, and a prepared transfer left
   * unfinished costs nothing.
   *
   * @param {Object} options - As for {@link transfer}.
   * @returns {Promise<{ psbt: string, inputs: Array<{ txid: string, vout: number }>, assetId: string, recipientId: string, amount: string, feeRate: bigint, spends: number, engine: string }>} The prepared transfer.
   */
  async prepareTransfer (options) {
    return this._engine.prepareSendAsset({
      invoice: options.recipient,
      assetId: options.token,
      amount: options.amount,
      feeRate: options.feeRate,
      nonFungible: !!options.nonFungible,
      notAfter: options.notAfter
    })
  }

  /**
   * The second half of {@link transfer}: signs what {@link prepareTransfer} returned and posts
   * the consignment. Refused, with nothing signed, when the wallet has been reopened or has
   * signed anything since, when `prepared` is not what this wallet prepared, when the invoice
   * has been paid since, or when an output the transfer spends is no longer the wallet's;
   * prepare it again then.
   *
   * @param {Object} prepared - What {@link prepareTransfer} returned.
   * @param {Object} [options] - The send.
   * @param {number} [options.notAfter] - The last moment (ms since the epoch) the send may start; past it nothing is sent and the call throws.
   * @returns {Promise<{ hash: string, fee: bigint, transfer: Object }>} The result, as {@link transfer} gives it.
   */
  async finishTransfer (prepared, options = {}) {
    const transfer = await this._engine.finishSendAsset(prepared, { notAfter: options.notAfter })

    return { hash: transfer.txid, fee: prepared.feeRate, transfer }
  }

  /**
   * The transfers this wallet has sent that are still waiting on their recipient.
   *
   * See {@link transfer}: a send is not on the chain until the recipient has acknowledged
   * the consignment and this wallet has refreshed. A consumer that wants sends to complete
   * without the user thinking about it refreshes while this is not empty.
   *
   * @returns {Promise<Array<Object>>} The outgoing transfers still waiting.
   */
  async pendingHandovers () {
    return this._engine.pendingHandovers()
  }

  /**
   * Creates an invoice to receive an asset into a blinded UTXO, which tells the sender
   * nothing about this wallet beyond the identifier itself.
   *
   * @param {Object} [options] - The invoice.
   * @param {string} [options.assetId] - Restrict the invoice to one asset; any asset when omitted.
   * @param {number} [options.minutes] - How long the invoice stays valid: a whole number of minutes from 1 to 525,600 (a year).
   * @param {bigint | number | string} [options.amount] - A fixed amount in base units; any amount when omitted.
   * @param {number} [options.minConfirmations] - Confirmations the transfer must reach: a whole number from 0 to 255, never fewer than the configured value.
   * @returns {Promise<Object>} The invoice, its recipient id and its expiry.
   */
  async receiveAsset (options = {}) {
    return this._engine.blindReceive(options)
  }

  /**
   * Creates an address to receive an asset through a witness transaction, which needs no
   * free allocation slot: the sender creates the output the asset lands on, and pays for it.
   *
   * @param {Object} [options] - The invoice.
   * @param {string} [options.assetId] - Restrict the invoice to one asset; any asset when omitted.
   * @param {number} [options.minutes] - How long the invoice stays valid: a whole number of minutes from 1 to 525,600 (a year).
   * @param {bigint | number | string} [options.amount] - A fixed amount in base units; any amount when omitted.
   * @param {number} [options.minConfirmations] - Confirmations the transfer must reach: a whole number from 0 to 255, never fewer than the configured value.
   * @returns {Promise<Object>} The invoice.
   */
  async receiveAssetToWitness (options = {}) {
    return this._engine.witnessReceive(options)
  }

  /**
   * Issues a new asset, with the whole supply allocated to this wallet.
   *
   * @param {Object} options - The asset. See the engine's `issueAsset` for the fields.
   * @returns {Promise<Object>} The issued asset.
   */
  async issueAsset (options) {
    return this._engine.issueAsset(options)
  }

  /**
   * Signs a message as a BIP-322 simple signature, with the wallet's own address.
   *
   * @param {string} message - The message, signed verbatim.
   * @returns {Promise<string>} The signature, base64 encoded.
   */
  async sign (message) {
    const { signature } = await this._engine.signMessage(message)

    return signature
  }

  /**
   * The address a signature from {@link sign} is checked against, and the signature itself.
   *
   * @param {string} message - The message.
   * @returns {Promise<{ address: string, signature: string }>} Both halves.
   */
  async signMessage (message) {
    return this._engine.signMessage(message)
  }

  /**
   * Whether {@link sign} and {@link signMessage} sign on a wallet of their own, which no other
   * command uses: a signature then does not wait for a sync or a send, and a host that runs the
   * commands one at a time (`queue`) need not hold the wallet for one.
   *
   * @returns {Promise<boolean>} Whether messages are signed apart from the wallet.
   */
  async hasMessageSigner () {
    return this._engine.hasMessageSigner()
  }

  /**
   * Creates the empty colored UTXOs that receiving requires. Receiving with no free slot
   * fails, and slots take a confirmed on-chain transaction to make.
   *
   * @param {number | bigint} [feeRate] - The fee rate in sat/vB; estimated when omitted.
   * @param {number} [num] - How many to create; by default enough to bring the usable empty slots up to the configured number.
   * @returns {Promise<{ created: number, slots: number }>} What was created.
   */
  async createUtxos (feeRate, num) {
    return this._engine.createUtxos(feeRate, num)
  }

  /**
   * Brings the wallet's view of the chain up to date without touching RGB state. Cheap, and
   * what a balance reads after if it is to be current.
   *
   * @returns {Promise<void>} When the wallet is in step with the chain.
   */
  async sync () {
    return this._engine.sync()
  }

  /**
   * Reaches the indexer, for a wallet opened with `deferOnline`, or again after the indexer
   * could not be reached. Not queued: nothing else runs before the wallet is online.
   *
   * @returns {Promise<boolean>} Whether the indexer answered.
   */
  async goOnline (esploraUrl) {
    return this._engine.goOnline(esploraUrl)
  }

  /**
   * Picks up consignments and advances the transfers waiting on them. This is the step that
   * turns a transfer someone sent into an asset this wallet holds.
   *
   * @returns {Promise<Object>} What changed.
   */
  async refresh (assetId) {
    return this._engine.refresh(assetId)
  }

  /**
   * Fails the expired invoices and deletes the ones that never received anything, which
   * releases the allocation slots they were holding.
   *
   * @returns {Promise<Object>} What was released.
   */
  async cleanup () {
    return this._engine.cleanup()
  }

  /**
   * An encrypted backup of the whole wallet, including the consignments. The recovery phrase
   * alone cannot restore RGB assets.
   *
   * @param {string} password - The password to encrypt with.
   * @returns {Promise<Uint8Array>} The backup.
   */
  async createBackup (password) {
    return this._engine.backup(password)
  }

  /**
   * Restores a backup over this wallet. The recovery phrase must be the same one.
   *
   * @param {Uint8Array} bytes - The backup.
   * @param {string} password - The password it was encrypted with.
   * @returns {Promise<void>} When the backup is restored.
   */
  async restoreBackup (bytes, password) {
    return this._engine.restoreBackup(bytes, password)
  }

  /**
   * Runs a task against the rgb-lib wallet directly, in the same queue everything else uses.
   *
   * This is the escape hatch for capabilities this module does not wrap: a consumer that
   * ships its own build of the bindings, with methods upstream does not have, reaches them
   * here. The queue is the part that matters — every binding takes a mutable borrow for the
   * whole call, so a task that runs outside it can panic the engine mid-sync and leave it
   * unusable.
   *
   * The `online` handle is null when the wallet opened with no indexer; a task that needs
   * the chain must say so itself.
   *
   * @template T
   * @param {(wallet: Object, online: Object | null) => Promise<T> | T} task - The task.
   * @returns {Promise<T>} What it returned.
   */
  async runExclusive (task) {
    return this._engine.run(() => task(this._engine.wallet, this._engine.onlineHandle))
  }

  /**
   * The rgb-lib wallet this account is built on.
   *
   * Prefer {@link runExclusive}: a call made on this object directly does not go through the
   * queue, and two of those at once panic the engine.
   *
   * @returns {Object} The wallet.
   */
  getRgbWallet () {
    return this._engine.wallet
  }

  /** @returns {Promise<WalletAccountReadOnlyRgb>} A read-only view of this account. */
  async toReadOnlyAccount () {
    return this._readOnly
  }

  /** Closes the wallet and drops the engine's handle on the recovery phrase. */
  dispose () {
    this._disposed = true
    this._engine.dispose()
  }
}
