/**
 * Object Pool genérico: reutiliza instancias en lugar de crearlas/destruirlas
 * cada frame, evitando picos del recolector de basura y re-subidas a la GPU.
 */
export class ObjectPool {
  constructor(factory, initialSize = 0) {
    this.factory = factory;
    this.free = [];
    for (let i = 0; i < initialSize; i++) this.free.push(factory());
  }

  acquire() {
    return this.free.length > 0 ? this.free.pop() : this.factory();
  }

  release(item) {
    this.free.push(item);
  }
}
