// Riwayat undo/redo berbasis snapshot JSON. Murni (tanpa DOM) supaya bisa diuji.
export function createHistory(limit = 60) {
  let past = [];
  let future = [];
  let present = null;
  return {
    init(state) { present = state; past = []; future = []; },
    push(state) {
      if (state === present) return false;
      if (present !== null) past.push(present);
      if (past.length > limit) past = past.slice(past.length - limit);
      present = state;
      future = [];
      return true;
    },
    undo() {
      if (!past.length) return null;
      future.push(present);
      present = past.pop();
      return present;
    },
    redo() {
      if (!future.length) return null;
      past.push(present);
      present = future.pop();
      return present;
    },
    get canUndo() { return past.length > 0; },
    get canRedo() { return future.length > 0; },
    get current() { return present; },
    get size() { return past.length; }
  };
}
