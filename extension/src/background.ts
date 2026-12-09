/**
 * Petto's service worker. It makes every network request for the content
 * scripts and the popup, through one shared, cached client.
 */
import { ORIGIN } from './config';
import { handle } from './messages';
import { PetClient } from './pet/client';

const client = new PetClient({ origin: ORIGIN });

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  handle(client, message).then(sendResponse, () => sendResponse(null));
  // Keeps the channel open for the async answer.
  return true;
});
