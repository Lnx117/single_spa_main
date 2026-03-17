/**
 * EventBus — самописная шина событий (паттерн pub/sub).
 *
 * Зачем: микрофронты изолированы друг от друга (отдельные Vue-приложения),
 * у них нет общего стора или контекста. EventBus — способ
 * для них общаться: один микрофронт делает emit(), другой слушает через on().
 *
 * Root config создаёт ОДИН экземпляр и передаёт его ВСЕМ микрофронтам
 * через customProps. Так все микрофронты работают с одной и той же шиной.
 */
export class EventBus {
    constructor() {
      // Хранилище подписчиков: { 'eventName': [callback1, callback2, ...] }
      this.events = {};
    }
  
    /**
     * Подписка на событие.
     * eventBus.on('user_connected', (data) => console.log(data))
     */
    on(event, callback) {
      if (!this.events[event]) {
        this.events[event] = [];
      }
      this.events[event].push(callback);
    }
  
    /**
     * Отправка события всем подписчикам.
     * eventBus.emit('user_connected', { name: 'Vlad' })
     */
    emit(event, data) {
      if (this.events[event]) {
        this.events[event].forEach(cb => {
          try {
            cb(data, event);
          } catch (e) {
            console.error(`EventBus error in "${event}" handler:`, e);
          }
        });
      }
    }
  
    /**
     * Отписка от события.
     */
    off(event, callback) {
      if (this.events[event]) {
        this.events[event] = this.events[event].filter(cb => cb !== callback);
      }
    }
}
  
// Единственный экземпляр на всё приложение
export const eventBus = new EventBus();