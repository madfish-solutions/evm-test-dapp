import { MetaMaskSDK } from '@metamask/sdk';
import { reownNetworks } from './components/connections/networks-helpers';
import globalContext, {
  handleNewAccounts,
  handleNewProviderDetail,
  removeProviderDetail,
  setActiveProviderDetail,
  updateFormElements,
  updateSdkConnectionState,
  updateWalletConnectState,
} from '.';

const dappMetadata = {
  name: 'E2e Test Dapp',
  description: 'This is the E2e Test Dapp',
  url: 'https://metamask.github.io/test-dapp/',
  icons: ['https://metamask.github.io/test-dapp/metamask-fox.svg'],
};

// eslint-disable-next-line require-unicode-regexp
const isAndroid = /Android/i.test(navigator.userAgent);

const sdk = new MetaMaskSDK({ dappMetadata });

export const initializeWeb3Modal = () => {
  if (!isAndroid) {
    try {
      // eslint-disable-next-line node/global-require
      const { createAppKit } = require('@reown/appkit');
      // eslint-disable-next-line node/global-require
      const { Ethers5Adapter } = require('@reown/appkit-adapter-ethers5');

      const appKit = createAppKit({
        adapters: [new Ethers5Adapter()],
        networks: reownNetworks,
        metadata: dappMetadata,
        projectId: 'e6360eaee594162688065f1c70c863b7',
      });

      console.log('AppKit initialized successfully');
      return appKit;
    } catch (error) {
      console.error('Error initializing AppKit', error);
    }
  }

  console.log('AppKit is not initialized');
  return null;
};

export const walletConnect = initializeWeb3Modal();

function _setProviderDetail(provider, name, uuid) {
  const providerDetail = {
    info: {
      uuid,
      name,
      icon: `./${name}.svg`,
      rdns: 'io.metamask',
    },
    provider,
  };
  return providerDetail;
}

function getAppKitEip155Provider() {
  if (!walletConnect) {
    return undefined;
  }

  return (
    walletConnect.getProvider('eip155') || walletConnect.getWalletProvider()
  );
}

async function waitForAppKitEip155Provider({
  retries = 20,
  delayMs = 100,
} = {}) {
  for (let attempt = 0; attempt < retries; attempt += 1) {
    const provider = getAppKitEip155Provider();
    if (provider && typeof provider.request === 'function') {
      return provider;
    }
    await new Promise((resolve) => setTimeout(resolve, delayMs));
  }
  return undefined;
}

function getAppKitProviderUuid(provider) {
  if (provider && provider.session && provider.session.topic) {
    return provider.session.topic;
  }
  if (provider && provider.signer && provider.signer.uri) {
    return provider.signer.uri;
  }
  if (provider && provider.session && provider.session.pairingTopic) {
    return provider.session.pairingTopic;
  }
  return `wallet-connect-${Date.now()}`;
}

export async function handleSdkConnect(name, button, isConnected) {
  if (isConnected) {
    handleNewAccounts([]);
    updateFormElements();
    updateSdkConnectionState(false);
    removeProviderDetail(name);
    await sdk.terminate();
    button.innerText = 'Sdk Connect';
    button.classList.add('btn-primary');
    button.classList.remove('btn-danger');
  } else {
    await sdk.connect();
    const provider = sdk.getProvider();
    const uuid = sdk.getChannelId();
    const providerDetail = _setProviderDetail(provider, name, uuid);
    await setActiveProviderDetail(providerDetail);
    handleNewProviderDetail(providerDetail);
    updateSdkConnectionState(true);
    button.innerText = 'Sdk Connect - Disconnect';
    button.classList.remove('btn-primary');
    button.classList.add('btn-danger');

    updateFormElements();

    try {
      const newAccounts = await provider.request({
        method: 'eth_accounts',
      });
      handleNewAccounts(newAccounts);
    } catch (err) {
      console.error('Error on init when getting accounts', err);
    }
  }
}

export async function handleWalletConnect(name, button, isConnected) {
  if (isConnected) {
    handleNewAccounts([]);
    updateFormElements();
    updateWalletConnectState(false);
    removeProviderDetail(name);
    button.innerText = 'Wallet Connect';
    button.classList.add('btn-primary');
    button.classList.remove('btn-danger');
    globalContext.connected = false;

    try {
      if (walletConnect) {
        await walletConnect.disconnect();
      }
    } catch (err) {
      console.error('Error disconnecting AppKit', err);
    }
    return;
  }

  const provider = await waitForAppKitEip155Provider();
  if (!provider) {
    console.error('No AppKit EIP-1193 provider available');
    return;
  }

  const uuid = getAppKitProviderUuid(provider);
  const providerDetail = _setProviderDetail(provider, name, uuid);
  await setActiveProviderDetail(providerDetail);
  handleNewProviderDetail(providerDetail);
  updateWalletConnectState(true);
  button.innerText = 'Wallet Connect - Disconnect';
  button.classList.remove('btn-primary');
  button.classList.add('btn-danger');

  updateFormElements();

  try {
    const newAccounts = await provider.request({
      method: 'eth_accounts',
    });
    handleNewAccounts(newAccounts);
  } catch (err) {
    console.error('Error on init when getting accounts', err);
  }

  globalContext.connected = true;
}
