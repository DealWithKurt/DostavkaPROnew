import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from 'react';

const AddressContext = createContext(null);
const STORAGE_KEY = 'dp_address';

export function AddressProvider({ children }) {
  const [address, setAddressState] = useState(
    () => localStorage.getItem(STORAGE_KEY) || '',
  );
  const [isModalOpen, setModalOpen] = useState(false);

  const setAddress = useCallback((value) => {
    const next = (value || '').trim();
    setAddressState(next);

    if (next) localStorage.setItem(STORAGE_KEY, next);
    else localStorage.removeItem(STORAGE_KEY);
  }, []);

  const openAddressModal = useCallback(() => setModalOpen(true), []);
  const closeAddressModal = useCallback(() => setModalOpen(false), []);

  const value = useMemo(
    () => ({
      address,
      setAddress,
      isModalOpen,
      openAddressModal,
      closeAddressModal,
    }),
    [address, setAddress, isModalOpen, openAddressModal, closeAddressModal],
  );

  return (
    <AddressContext.Provider value={value}>{children}</AddressContext.Provider>
  );
}

export function useAddress() {
  const context = useContext(AddressContext);
  if (!context) {
    throw new Error('useAddress должен использоваться внутри AddressProvider');
  }
  return context;
}
