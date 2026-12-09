export const isEmail = (value) =>
  /^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/i.test((value || '').trim());

export const digitsCount = (value) => ((value || '').match(/\d/g) || []).length;

export function validateLogin({ email, password }) {
  const errors = {};

  if (!email.trim()) errors.email = 'Укажите email';
  else if (!isEmail(email)) errors.email = 'Введите корректный email';

  if (!password) errors.password = 'Введите пароль';

  return errors;
}

export function validateRegister({ fullName, email, password, confirmPassword }) {
  const errors = {};

  if (!fullName.trim()) errors.fullName = 'Укажите имя';
  else if (fullName.trim().length < 2) errors.fullName = 'Имя слишком короткое';

  if (!email.trim()) errors.email = 'Укажите email';
  else if (!isEmail(email)) errors.email = 'Введите корректный email';

  if (!password) errors.password = 'Придумайте пароль';
  else if (password.length < 6) errors.password = 'Не менее 6 символов';
  else if (password.length > 72) errors.password = 'Не более 72 символов';

  if (password !== confirmPassword) errors.confirmPassword = 'Пароли не совпадают';

  return errors;
}

export function validateCheckout({ address, phone }) {
  const errors = {};

  if (!address.trim()) errors.address = 'Укажите адрес доставки';
  else if (address.trim().length < 5) errors.address = 'Адрес слишком короткий';

  if (phone.trim()) {
    if (digitsCount(phone) < 10) errors.phone = 'Введите корректный телефон';
  }

  return errors;
}

export function validateProduct(form) {
  const errors = {};

  if (!form.name.trim()) errors.name = 'Укажите название';
  else if (form.name.trim().length < 2) errors.name = 'Название слишком короткое';

  if (!form.categoryId) errors.categoryId = 'Выберите категорию';

  if (!form.price || Number(form.price) <= 0)
    errors.price = 'Цена должна быть больше нуля';

  if (form.stockQuantity === '' || Number(form.stockQuantity) < 0)
    errors.stockQuantity = 'Остаток не может быть отрицательным';

  return errors;
}

export function validateCourier(form) {
  const errors = {};

  if (!form.fullName.trim()) errors.fullName = 'Укажите имя';

  if (!form.email.trim()) errors.email = 'Укажите email';
  else if (!isEmail(form.email)) errors.email = 'Введите корректный email';

  if (form.password && form.password.length < 6)
    errors.password = 'Не менее 6 символов';

  if (!form.id && !form.password) errors.password = 'Задайте пароль для входа';

  if (form.phone.trim() && digitsCount(form.phone) < 10)
    errors.phone = 'Введите корректный телефон';

  return errors;
}
