import { useEffect, useState } from 'react';
import { ChevronRight, MapPin } from 'lucide-react';
import Modal from './Modal';
import Field from './Field';
import { useAddress } from '../context/AddressContext';
import { useToast } from '../context/ToastContext';

const QUICK_ADDRESSES = [
  'Москва, ул. Тверская, 12, кв. 5',
  'Москва, Ленинский пр-т, 42, кв. 118',
  'Москва, ул. Арбат, 24, кв. 7',
];

export default function AddressModal() {
  const { address, setAddress, isModalOpen, closeAddressModal } = useAddress();
  const { toast } = useToast();
  const [value, setValue] = useState(address);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isModalOpen) {
      setValue(address);
      setError('');
    }
  }, [isModalOpen, address]);

  const save = (event) => {
    event.preventDefault();
    const next = value.trim();

    if (next.length < 5) {
      setError('Укажите улицу, дом и квартиру');
      return;
    }

    setAddress(next);
    toast('Адрес доставки сохранён');
    closeAddressModal();
  };

  return (
    <Modal
      open={isModalOpen}
      onClose={closeAddressModal}
      title="Куда доставить заказ?"
      subtitle="Адрес сохранится в этом браузере и подставится при оформлении."
      size="sm"
    >
      <form onSubmit={save} className="address-form">
        <Field label="Адрес доставки" htmlFor="address-input" error={error}>
          <div className="input-with-icon">
            <MapPin size={18} />
            <input
              id="address-input"
              className="input"
              value={value}
              onChange={(event) => {
                setValue(event.target.value);
                setError('');
              }}
              placeholder="Город, улица, дом, квартира"
              autoFocus
            />
          </div>
        </Field>

        <div className="quick-addresses">
          <span className="quick-addresses__label">Быстрый выбор</span>
          {QUICK_ADDRESSES.map((item) => (
            <button
              key={item}
              type="button"
              className={`quick-address ${value === item ? 'is-selected' : ''}`}
              onClick={() => setValue(item)}
            >
              <span className="quick-address__icon">
                <MapPin size={16} />
              </span>
              <span className="quick-address__text">{item}</span>
              <ChevronRight className="quick-address__arrow" size={16} />
            </button>
          ))}
        </div>

        <div className="form-actions">
          <button type="button" className="button button--ghost" onClick={closeAddressModal}>
            Отмена
          </button>
          <button type="submit" className="button button--primary">
            Сохранить адрес
          </button>
        </div>
      </form>
    </Modal>
  );
}
