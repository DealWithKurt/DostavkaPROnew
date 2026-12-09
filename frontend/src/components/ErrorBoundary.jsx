import { Component } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error('Ошибка интерфейса', error, info);
  }

  render() {
    if (this.state.error) {
      return (
        <div className="app-error">
          <span className="app-error__icon">
            <AlertTriangle size={30} />
          </span>
          <h1>Что-то пошло не так</h1>
          <p>
            Интерфейс столкнулся с непредвиденной ошибкой. Обновите страницу —
            данные и корзина сохранятся.
          </p>
          <button
            type="button"
            className="button button--primary"
            onClick={() => window.location.reload()}
          >
            <RefreshCw size={17} />
            Обновить страницу
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
