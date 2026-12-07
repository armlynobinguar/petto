/**
 * The parts of the Solana Actions spec Petto uses, written out so the
 * endpoints need no extra dependency. A Blink is an Action rendered in a
 * post: the client GETs the Action, shows its buttons, POSTs the person's
 * wallet address to the button's href and gets back a transaction to sign.
 *
 * https://solana.com/docs/advanced/actions
 */

/** Spec version these endpoints follow. */
export const ACTION_VERSION = '2.4';

/** CAIP-2 id of Solana devnet, where pet tips and NFTs live for now. */
export const DEVNET_BLOCKCHAIN_ID = 'solana:EtWTRABZaYq6iMfeYKouRu166VU2xqa1';

/** A text or number field a Blink shows next to a button. */
export interface ActionParameter {
  type?: 'text' | 'number';
  name: string;
  label: string;
  required?: boolean;
  min?: number;
  max?: number;
  pattern?: string;
  patternDescription?: string;
}

/** One button. `href` may hold `{name}` placeholders filled from its parameters. */
export interface LinkedAction {
  type: 'transaction';
  href: string;
  label: string;
  parameters?: ActionParameter[];
}

export interface ActionError {
  message: string;
}

/** What GET answers: a card with an icon, a title and buttons. */
export interface ActionGetResponse {
  type: 'action' | 'completed';
  icon: string;
  title: string;
  description: string;
  label: string;
  disabled?: boolean;
  error?: ActionError;
  links?: { actions: LinkedAction[] };
}

/** What a Blink POSTs when a button is pressed. */
export interface ActionPostRequest {
  account: string;
}

/** What POST answers: a base64 transaction for the wallet, and what to show after it lands. */
export interface ActionPostResponse {
  type: 'transaction';
  transaction: string;
  message?: string;
  links?: { next: { type: 'inline'; action: ActionGetResponse } };
}

/** `/actions.json`: which pages of the site have an Action behind them. */
export interface ActionsJson {
  rules: { pathPattern: string; apiPath: string }[];
}
