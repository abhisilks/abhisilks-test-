// server/utils/socketEmitter.js
// Centralised socket event emitter — import this instead of io directly.
// Call init(io) once at startup from sockets/index.js.
'use strict';

let _io = null;

function init(io) {
  _io = io;
}

function emitToOwner(event, data) {
  if (_io) _io.to('owner-room').emit(event, data);
}

function emitToParents(event, data) {
  if (_io) _io.to('parent-room').emit(event, data);
}

function emitToUser(userId, event, data) {
  if (_io) _io.to(`user-${userId}`).emit(event, data);
}

function emitToAll(event, data) {
  if (_io) _io.emit(event, data);
}

module.exports = { init, emitToOwner, emitToParents, emitToUser, emitToAll };
