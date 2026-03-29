// Root config single-spa — точка входа, которая регистрирует
// и запускает все микрофронтенды приложения.
import { registerApplication, start } from 'single-spa';

// Импортируем единственный экземпляр EventBus
import { eventBus } from '@/utils/eventBus.js';
// CentralStore создаётся один раз здесь; микрофронты получают ссылку через customProps
import { createCentralStore } from '@/api/store';

// URL-адреса микрофронтендов берутся из переменных окружения Vite
// (файл .env / .env.local), чтобы легко переключать адреса между dev/prod.
const env = (import.meta as any).env;

// Единый экземпляр глобального стора (как в B2B: user, socket; у нас — демо demo.counter)
const centralStore = createCentralStore({
  demo: {
    counter: 0,
  },
});

// customProps — объект, который single-spa передаёт в mount(props)
// каждого микрофронта. Всё, что мы положим сюда, микрофронт
// получит при монтировании. Это единственный способ "прокинуть"
// общие зависимости из root config в микрофронты.
const sharedProps = {
  eventBus,
  // Три поля — как в B2B registerApp: proxy + subscribe + get с правильным this
  centralStore: {
    store: centralStore.proxy,
    storeSubscribe: centralStore.subscribe.bind(centralStore),
    storeGet: centralStore.get.bind(centralStore),
  },
};

// Микрофронтенд «menu» — навигационное меню.
// activeWhen: '/' — монтируется на всех маршрутах (всегда виден).
// @vite-ignore — подавляет предупреждение Vite о динамическом импорте
// с переменной (не строковым литералом).
registerApplication({
  name: 'menu',
  app: () => import(/* @vite-ignore */ env.VITE_MENU),
  activeWhen: '/',
  customProps: { ...sharedProps },
});

// Микрофронтенд «base» — основное содержимое страниц.
// Тоже активен на '/', т.е. отображается параллельно с menu.
registerApplication({
  name: 'base',
  app: () => import(/* @vite-ignore */ env.VITE_BASE),
  activeWhen: '/',
  customProps: { ...sharedProps },
});

// Запуск single-spa: начинает слушать изменения URL
// и монтировать/размонтировать зарегистрированные микрофронтенды.
start();