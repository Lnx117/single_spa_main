/**
 * CentralStore — глобальное реактивное состояние для всех микрофронтов.
 *
 * Почему не общий Pinia: у каждого микрофронта свой createPinia(), сторы не шарятся.
 * Здесь один объект в root, в микрофронты передаётся ссылка на proxy + subscribe/get.
 *
 * Как работает: внутри лежит обычный объект state. Снаружи отдаётся Proxy(state).
 * При записи proxy.user.theme = 'dark' срабатывает ловушка set → notify подписчиков.
 */

class CentralStore {
    private state: Record<string, any>;
    /** Подписчики по dot-пути: 'user', 'user.name', 'ui.theme' */
    private subscribers: Map<string, Set<(value: any) => void>>;
    /** Читать и писать только через proxy — иначе уведомления не пойдут */
    public proxy: Record<string, any>;
  
    constructor(initialState = {}) {
      this.state = { ...initialState };
      this.subscribers = new Map();
      this.proxy = this.createProxy(this.state);
    }
  
    /**
     * Рекурсивно оборачивает объекты в Proxy.
     * path — накопленный путь от корня ('user', 'user.profile', ...).
     */
    private createProxy(obj: Record<string, any>, path: string[] = []): Record<string, any> {
      return new Proxy(obj, {
        get: (target, prop: string) => {
          const value = target[prop];
          if (value && typeof value === 'object' && !Array.isArray(value)) {
            return this.createProxy(value, [...path, prop]);
          }
          return value;
        },
  
        set: (target, prop: string, value) => {
          const oldValue = target[prop];
          if (oldValue === value) return true;
  
          target[prop] = value;
          const pathParts = [...path, prop];
  
          // Уведомляем подписчиков на полный путь и на каждый префикс
          // (например при user.profile.name уведомятся user, user.profile, user.profile.name)
          for (let i = 1; i <= pathParts.length; i++) {
            const partialPath = pathParts.slice(0, i).join('.');
            this.notify(partialPath, this.getNestedValue(this.state, pathParts.slice(0, i)));
          }
  
          return true;
        },
      });
    }
  
    private getNestedValue(obj: any, pathKeys: string[]): any {
      return pathKeys.reduce((current, key) => current?.[key], obj);
    }
  
    private notify(path: string, value: any) {
      if (this.subscribers.has(path)) {
        this.subscribers.get(path)?.forEach((callback) => callback(value));
      }
    }
  
    /**
     * Подписка на изменения по пути.
     * Возвращает функцию отписки (вызывать в onUnmounted).
     */
    public subscribe(path: string, callback: (value: any) => void): () => void {
      if (!this.subscribers.has(path)) {
        this.subscribers.set(path, new Set());
      }
      this.subscribers.get(path)?.add(callback);
      return () => {
        this.subscribers.get(path)?.delete(callback);
      };
    }
  
    /** Текущее значение по пути; без path — весь proxy */
    public get(path?: string): any {
      if (!path) return this.proxy;
      return path.split('.').reduce((obj, key) => obj?.[key], this.proxy);
    }
  }
  
  export const createCentralStore = (initialState = {}) => {
    return new CentralStore(initialState);
  };